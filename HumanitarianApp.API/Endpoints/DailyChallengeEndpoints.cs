using System.Globalization;
using System.Text;
using HumanitarianApp.Core.Entities;
using HumanitarianApp.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HumanitarianApp.API.Endpoints;

public static class DailyChallengeEndpoints
{
    // Revenus AdMob estimés par type de pub (en millicents = 1/1000 de centime)
    // Ces valeurs sont des estimations conservatives pour l'Europe.
    // En production, les vrais montants viendront de l'API AdMob.
    private const int BannerMillicents = 50;         // ≈ 0,05 centime par affichage
    private const int RewardedVideoMillicents = 500; // ≈ 0,5 centime par visionnage

    // Un script qui jouerait en boucle ne peut pas gonfler les dons au-delà de ce plafond
    private const int MaxCreditsPerDay = 10;

    private const int WordleMaxAttempts = 6;

    // Durée minimale plausible d'un Memory : l'app affiche chaque paire 0,9 s
    private const double MemorySecondsPerPair = 0.8;

    public static IEndpointRouteBuilder MapDailyChallengeEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/daily-challenges").WithTags("Daily Challenges").RequireAuthorization();

        // ── GET /api/daily-challenges ──────────────────────────────────────
        // Retourne les 3 défis du jour et leur statut de complétion.
        // Crée la ligne UserDailyProgress du jour si elle n'existe pas encore.
        group.MapGet("/", async (HttpContext ctx, AppDbContext db) =>
        {
            var userId = ctx.GetUserId();
            if (userId is null) return Results.Unauthorized();

            var today = DateOnly.FromDateTime(DateTime.UtcNow);

            await using var transaction = await db.Database.BeginTransactionAsync();
            var progress = await db.LockDailyProgressAsync(userId, today);
            await transaction.CommitAsync();

            // Tous les utilisateurs ont le même contenu le même jour
            var dailyWord = await GetDailyWordAsync(db, today);
            var memorySet = await GetDailyMemorySetAsync(db, today);

            return Results.Ok(new DailyChallengesResponse(
                today,
                new QuizChallengeDto(progress.QuizCompleted),
                dailyWord is null ? null : new WordleChallengeDto(dailyWord.Word.Length, progress.WordleCompleted),
                memorySet is null ? null : new MemoryChallengeDto(memorySet.Id, memorySet.Name, memorySet.Cards.Count, progress.MemoryCompleted)
            ));
        });

        // ── GET /api/daily-challenges/wordle ───────────────────────────────
        // Retourne l'état de la partie du jour : longueur du mot, indice et tentatives
        // déjà jouées (pour reprendre une partie quittée). Jamais le mot avant la fin.
        group.MapGet("/wordle", async (HttpContext ctx, AppDbContext db) =>
        {
            var userId = ctx.GetUserId();
            if (userId is null) return Results.Unauthorized();

            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var word = await GetDailyWordAsync(db, today);
            if (word is null) return Results.NotFound(new { message = "Aucun mot disponible pour le moment." });

            var progress = await db.UserDailyProgresses
                .FirstOrDefaultAsync(p => p.UserId == userId && p.Date == today);

            var target = NormalizeWord(word.Word);
            var guesses = progress?.WordleGuesses ?? [];
            var isOver = IsWordleOver(guesses, target);

            return Results.Ok(new WordleStateResponse(
                today,
                target.Length,
                WordleMaxAttempts,
                word.Hint,
                guesses.Select(g => new WordleGuessDto(g, BuildWordleFeedback(g, target))).ToList(),
                isOver,
                IsSolved: guesses.Contains(target),
                Solution: isOver ? target : null,
                Completed: progress?.WordleCompleted ?? false
            ));
        });

        // ── POST /api/daily-challenges/wordle/guess ────────────────────────
        // Valide une tentative de mot.
        // Retourne un feedback lettre par lettre (correct / présent / absent).
        // Le serveur compte les tentatives : 6 maximum par jour.
        group.MapPost("/wordle/guess", async (
            WordleGuessRequest req,
            HttpContext ctx,
            AppDbContext db) =>
        {
            var userId = ctx.GetUserId();
            if (userId is null) return Results.Unauthorized();

            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            if (req.Date is { } date && date != today)
                return Results.Conflict(new { message = "Un nouveau mot est disponible : rouvre le Wordle pour y jouer." });

            var word = await GetDailyWordAsync(db, today);
            if (word is null) return Results.NotFound(new { message = "Aucun mot disponible pour le moment." });

            var target = NormalizeWord(word.Word);
            var guess = NormalizeWord(req.Guess ?? string.Empty);

            if (guess.Length != target.Length || !guess.All(char.IsAsciiLetterUpper))
                return Results.BadRequest(new { message = $"Le mot doit faire {target.Length} lettres." });

            await using var transaction = await db.Database.BeginTransactionAsync();
            var progress = await db.LockDailyProgressAsync(userId, today);

            if (IsWordleOver(progress.WordleGuesses, target))
                return Results.Conflict(new { message = "La partie du jour est déjà terminée." });

            progress.WordleGuesses = [.. progress.WordleGuesses, guess];
            await db.SaveChangesAsync();
            await transaction.CommitAsync();

            // Calcule le feedback lettre par lettre (même algo que Wordle officiel)
            // "correct"  = bonne lettre, bonne position (vert)
            // "present"  = bonne lettre, mauvaise position (jaune)
            // "absent"   = lettre absente (gris)
            var isOver = IsWordleOver(progress.WordleGuesses, target);
            return Results.Ok(new WordleGuessResponse(
                guess,
                BuildWordleFeedback(guess, target),
                IsCorrect: guess == target,
                isOver,
                Solution: isOver ? target : null));
        });

        // ── GET /api/daily-challenges/memory ──────────────────────────────
        // Retourne les cartes du Memory du jour, mélangées, et note l'heure de départ.
        group.MapGet("/memory", async (HttpContext ctx, AppDbContext db) =>
        {
            var userId = ctx.GetUserId();
            if (userId is null) return Results.Unauthorized();

            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var set = await GetDailyMemorySetAsync(db, today);
            if (set is null) return Results.NotFound(new { message = "Aucun jeu de cartes disponible pour le moment." });

            await using var transaction = await db.Database.BeginTransactionAsync();
            var progress = await db.LockDailyProgressAsync(userId, today);
            progress.MemoryStartedAt = DateTime.UtcNow;
            await db.SaveChangesAsync();
            await transaction.CommitAsync();

            // Duplique chaque paire → 16 cartes pour une grille 4×4, mélangées
            var cards = set.Cards
                .SelectMany(c => new[] { c, c })
                .OrderBy(_ => Random.Shared.Next())
                .Select((c, i) => new { Index = i, c.Label, c.Emoji })
                .ToList();

            return Results.Ok(new { set.Id, set.Name, Cards = cards });
        });

        // ── POST /api/daily-challenges/{type}/complete ─────────────────────
        // Marque un défi comme complété + enregistre l'impact généré par la pub.
        // Appelé par le front APRÈS que l'utilisateur a regardé la pub.
        // type = "quiz" | "wordle" | "memory"
        //
        // Le serveur exige une partie réellement terminée, et chaque partie ne rapporte
        // qu'une fois. Rejouer un quiz ou un memory reste possible, jusqu'au plafond du jour.
        //
        // ATTENTION : le type de pub est déclaré par le client, donc invérifiable. Tant que
        // le callback AdMob SSV n'existe pas, la contribution est marquée "simulée".
        group.MapPost("/{type}/complete", async (
            string type,
            CompleteChallengeRequest req,
            HttpContext ctx,
            AppDbContext db) =>
        {
            var userId = ctx.GetUserId();
            if (userId is null) return Results.Unauthorized();

            if (type is not ("quiz" or "wordle" or "memory"))
                return Results.BadRequest(new { message = "Type invalide. Valeurs possibles : quiz, wordle, memory." });

            var adType = req.AdType ?? "banner";
            if (adType is not ("banner" or "rewarded_video"))
                return Results.BadRequest(new { message = "Type de pub invalide." });

            var now = DateTime.UtcNow;
            var today = DateOnly.FromDateTime(now);

            await using var transaction = await db.Database.BeginTransactionAsync();
            var progress = await db.LockDailyProgressAsync(userId, today);

            if (progress.CreditsCount >= MaxCreditsPerDay)
                return Results.Conflict(new { message = "Tu as atteint le maximum de dons pour aujourd'hui. Reviens demain !" });

            var played = type switch
            {
                "quiz"   => await ConsumeQuizAsync(db, userId, now),
                "wordle" => !progress.WordleCompleted
                            && await GetDailyWordAsync(db, today) is { } word
                            && IsWordleOver(progress.WordleGuesses, NormalizeWord(word.Word)),
                _        => await GetDailyMemorySetAsync(db, today) is { } set
                            && progress.MemoryStartedAt is { } startedAt
                            && (now - startedAt).TotalSeconds >= set.Cards.Count * MemorySecondsPerPair,
            };

            if (!played)
                return Results.Conflict(new { message = "Aucune partie terminée à valider pour ce défi." });

            switch (type)
            {
                case "quiz":   progress.QuizCompleted   = true; break;
                case "wordle": progress.WordleCompleted = true; break;
                case "memory": progress.MemoryCompleted = true; progress.MemoryStartedAt = null; break;
            }

            // Récupère l'ONG de l'utilisateur pour enregistrer la contribution
            var ong = await db.UserPreferences
                .Where(p => p.UserId == userId && p.Cause != null)
                .Select(p => p.Cause!.Ong)
                .FirstOrDefaultAsync();

            // Sans ONG choisie, le défi est validé mais aucun don ne peut être attribué
            var impactMillicents = ong is null ? 0
                : adType == "rewarded_video" ? RewardedVideoMillicents
                : BannerMillicents;

            if (ong is not null)
            {
                progress.ImpactMillicents += impactMillicents;
                progress.CreditsCount++;
                db.Contributions.Add(new Contribution
                {
                    UserId = userId,
                    OngId = ong.Id,
                    AdType = adType,
                    AmountMillicents = impactMillicents,
                    Date = today,
                    IsSimulated = true,
                });
            }

            await db.SaveChangesAsync();
            await transaction.CommitAsync();

            var units = Math.Round(impactMillicents * (ong?.UnitsPerMillicent ?? 0), 2);

            return Results.Ok(new CompleteChallengeResponse(
                type,
                impactMillicents,
                impactMillicents / 100_000.0,
                units,
                ong is null ? "" : units < 2 ? ong.MetaphorLabelSingular : ong.MetaphorLabelPlural,
                ong?.MetaphorType,
                ong?.ShortName,
                AllCompleted: progress.QuizCompleted && progress.WordleCompleted && progress.MemoryCompleted
            ));
        });

        return app;
    }

    // ── Contenu du jour ───────────────────────────────────────────────────────
    // Rotation continue : index = (numéro absolu du jour) % (nombre d'éléments en base)

    private static async Task<DailyWord?> GetDailyWordAsync(AppDbContext db, DateOnly date)
    {
        var count = await db.DailyWords.CountAsync();
        return count == 0
            ? null
            : await db.DailyWords.OrderBy(w => w.Id).Skip(date.DayNumber % count).FirstOrDefaultAsync();
    }

    private static async Task<MemoryCardSet?> GetDailyMemorySetAsync(AppDbContext db, DateOnly date)
    {
        var count = await db.MemoryCardSets.CountAsync();
        return count == 0
            ? null
            : await db.MemoryCardSets.OrderBy(s => s.Id).Skip(date.DayNumber % count).FirstOrDefaultAsync();
    }

    // ── Preuves de jeu ────────────────────────────────────────────────────────

    // Consomme la dernière session de quiz terminée et pas encore créditée (24 h max,
    // pour ne pas pénaliser une partie finie juste avant minuit UTC)
    private static async Task<bool> ConsumeQuizAsync(AppDbContext db, string userId, DateTime now)
    {
        var since = now.AddHours(-24);
        var session = await db.QuizSessions
            .Where(s => s.UserId == userId && s.IsCompleted && !s.IsCredited && s.CompletedAt >= since)
            .OrderByDescending(s => s.CompletedAt)
            .FirstOrDefaultAsync();
        if (session is null) return false;

        session.IsCredited = true;
        return true;
    }

    private static bool IsWordleOver(string[] guesses, string target) =>
        guesses.Length >= WordleMaxAttempts || guesses.Contains(target);

    // Majuscules sans accents : "Écrou" et "ECROU" sont le même mot
    private static string NormalizeWord(string word)
    {
        var letters = word.Trim().Normalize(NormalizationForm.FormD)
            .Where(c => CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark);
        return string.Concat(letters).ToUpperInvariant();
    }

    // ── Algorithme feedback Wordle ─────────────────────────────────────────────
    // Gère les doublons : si "RADAR" et guess "ARBRE", le 2ème 'R' ne compte pas
    // comme "present" si le 1er 'R' est déjà "correct"
    private static string[] BuildWordleFeedback(string guess, string target)
    {
        var feedback = new string[guess.Length];
        var targetChars = target.ToCharArray();

        // 1er passage : marque les "correct" (position exacte)
        for (int i = 0; i < guess.Length; i++)
        {
            if (guess[i] == target[i])
            {
                feedback[i] = "correct";
                targetChars[i] = '\0'; // consommé
            }
        }

        // 2ème passage : marque les "present" et "absent"
        for (int i = 0; i < guess.Length; i++)
        {
            if (feedback[i] is not null) continue; // déjà traité

            var idx = Array.IndexOf(targetChars, guess[i]);
            if (idx >= 0)
            {
                feedback[i] = "present";
                targetChars[idx] = '\0'; // consommé
            }
            else
            {
                feedback[i] = "absent";
            }
        }

        return feedback;
    }
}

// ── Request / Response DTOs ───────────────────────────────────────────────────

record QuizChallengeDto(bool Completed);
record WordleChallengeDto(int WordLength, bool Completed);
record MemoryChallengeDto(int SetId, string SetName, int PairsCount, bool Completed);

record DailyChallengesResponse(
    DateOnly Date,
    QuizChallengeDto Quiz,
    WordleChallengeDto? Wordle,
    MemoryChallengeDto? Memory
);

// Date = jour de la partie affichée, pour ne pas juger une tentative sur le mot du lendemain
record WordleGuessRequest(string? Guess, DateOnly? Date);

record WordleGuessDto(string Guess, string[] Feedback);

record WordleStateResponse(
    DateOnly Date,
    int WordLength,
    int MaxAttempts,
    string? Hint,
    List<WordleGuessDto> Guesses,
    bool IsOver,
    bool IsSolved,
    string? Solution,
    bool Completed
);

// Feedback = tableau de "correct" | "present" | "absent" pour chaque lettre
// Solution = retournée uniquement quand la partie est finie (victoire ou 6 échecs)
record WordleGuessResponse(string Guess, string[] Feedback, bool IsCorrect, bool IsOver, string? Solution);

record CompleteChallengeRequest(string? AdType);

record CompleteChallengeResponse(
    string ChallengeType,
    int ImpactMillicents,
    double ImpactEuros,
    double MetaphorUnits,
    string MetaphorLabel,
    string? MetaphorType,
    string? OngShortName,   // null si aucune ONG choisie → aucun don attribué
    bool AllCompleted
);
