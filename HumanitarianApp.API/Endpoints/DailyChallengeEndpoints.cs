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

    public static IEndpointRouteBuilder MapDailyChallengeEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/daily-challenges").WithTags("Daily Challenges").RequireAuthorization();

        // ── GET /api/daily-challenges ──────────────────────────────────────
        // Retourne les 3 défis du jour et leur statut de complétion.
        // Crée la ligne UserDailyProgress du jour si elle n'existe pas encore.
        group.MapGet("/", async (HttpContext ctx, AppDbContext db) =>
        {
            var userId = GetUserId(ctx);
            if (userId is null) return Results.Unauthorized();

            var today = DateOnly.FromDateTime(DateTime.UtcNow);

            // Récupère ou crée la progression du jour
            var progress = await db.UserDailyProgresses
                .FirstOrDefaultAsync(p => p.UserId == userId && p.Date == today);

            if (progress is null)
            {
                progress = new UserDailyProgress { UserId = userId, Date = today };
                db.UserDailyProgresses.Add(progress);
                await db.SaveChangesAsync();
            }

            // Rotation : index = (jour de l'année) % (nombre de mots en base)
            // Tous les utilisateurs ont le même contenu le même jour
            var wordCount = await db.DailyWords.CountAsync();
            DailyWord? dailyWord = null;
            if (wordCount > 0)
            {
                var dayIndex = today.DayOfYear % wordCount;
                dailyWord = await db.DailyWords.OrderBy(w => w.Id).Skip(dayIndex).FirstOrDefaultAsync();
            }

            var setCount = await db.MemoryCardSets.CountAsync();
            MemoryCardSet? memorySet = null;
            if (setCount > 0)
            {
                var setIndex = today.DayOfYear % setCount;
                memorySet = await db.MemoryCardSets.OrderBy(s => s.Id).Skip(setIndex).FirstOrDefaultAsync();
            }

            return Results.Ok(new DailyChallengesResponse(
                today,
                new QuizChallengeDto(progress.QuizCompleted),
                dailyWord is null ? null : new WordleChallengeDto(dailyWord.Word.Length, progress.WordleCompleted),
                memorySet is null ? null : new MemoryChallengeDto(memorySet.Id, memorySet.Name, memorySet.Cards.Count, progress.MemoryCompleted)
            ));
        });

        // ── GET /api/daily-challenges/wordle ───────────────────────────────
        // Retourne la longueur du mot du jour (pas le mot — anti-triche).
        // Les cartes sont mélangées côté front.
        group.MapGet("/wordle", async (AppDbContext db) =>
        {
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var wordCount = await db.DailyWords.CountAsync();

            if (wordCount == 0)
                return Results.NotFound(new { message = "No words available yet." });

            var word = await db.DailyWords
                .OrderBy(w => w.Id)
                .Skip(today.DayOfYear % wordCount)
                .FirstOrDefaultAsync();

            if (word is null) return Results.NotFound();

            // On ne retourne PAS le mot — seulement sa longueur + l'indice optionnel
            return Results.Ok(new { WordLength = word.Word.Length, word.Hint });
        });

        // ── POST /api/daily-challenges/wordle/guess ────────────────────────
        // Valide une tentative de mot.
        // Retourne un feedback lettre par lettre (correct / présent / absent).
        group.MapPost("/wordle/guess", async (
            WordleGuessRequest req,
            HttpContext ctx,
            AppDbContext db) =>
        {
            var userId = GetUserId(ctx);
            if (userId is null) return Results.Unauthorized();

            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var wordCount = await db.DailyWords.CountAsync();

            if (wordCount == 0)
                return Results.NotFound(new { message = "No words available yet." });

            var word = await db.DailyWords
                .OrderBy(w => w.Id)
                .Skip(today.DayOfYear % wordCount)
                .FirstOrDefaultAsync();

            if (word is null) return Results.NotFound();

            var target = word.Word.ToUpper();
            var guess = req.Guess.ToUpper().Trim();

            if (guess.Length != target.Length)
                return Results.BadRequest(new { message = $"Word must be {target.Length} letters." });

            // Calcule le feedback lettre par lettre (même algo que Wordle officiel)
            // "correct"  = bonne lettre, bonne position (vert)
            // "present"  = bonne lettre, mauvaise position (jaune)
            // "absent"   = lettre absente (gris)
            var feedback = BuildWordleFeedback(guess, target);
            var isCorrect = guess == target;

            return Results.Ok(new WordleGuessResponse(guess, feedback, isCorrect, isCorrect ? target : null));
        });

        // ── GET /api/daily-challenges/wordle/solution ─────────────────────
        // Révèle le mot du jour (utilisé par le front après 6 tentatives ratées).
        // Pas de protection "anti-triche" forte : comme la contribution est
        // identique en cas de victoire ou défaite (l'utilisateur a vu les pubs),
        // il n'y a aucun incitatif à cheater.
        group.MapGet("/wordle/solution", async (AppDbContext db) =>
        {
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var wordCount = await db.DailyWords.CountAsync();

            if (wordCount == 0)
                return Results.NotFound(new { message = "No words available yet." });

            var word = await db.DailyWords
                .OrderBy(w => w.Id)
                .Skip(today.DayOfYear % wordCount)
                .FirstOrDefaultAsync();

            if (word is null) return Results.NotFound();

            return Results.Ok(new { Solution = word.Word.ToUpper() });
        });

        // ── GET /api/daily-challenges/memory ──────────────────────────────
        // Retourne les cartes du Memory du jour, mélangées.
        group.MapGet("/memory", async (AppDbContext db) =>
        {
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var setCount = await db.MemoryCardSets.CountAsync();

            if (setCount == 0)
                return Results.NotFound(new { message = "No memory card sets available yet." });

            var set = await db.MemoryCardSets
                .OrderBy(s => s.Id)
                .Skip(today.DayOfYear % setCount)
                .FirstOrDefaultAsync();

            if (set is null) return Results.NotFound();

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
        // Appelé par le front APRÈS que l'utilisateur a regardé la pub AdMob.
        // type = "quiz" | "wordle" | "memory"
        group.MapPost("/{type}/complete", async (
            string type,
            CompleteChallengeRequest req,
            HttpContext ctx,
            AppDbContext db) =>
        {
            var userId = GetUserId(ctx);
            if (userId is null) return Results.Unauthorized();

            if (type is not ("quiz" or "wordle" or "memory"))
                return Results.BadRequest(new { message = "Invalid type. Use: quiz, wordle, memory." });

            var today = DateOnly.FromDateTime(DateTime.UtcNow);

            var progress = await db.UserDailyProgresses
                .FirstOrDefaultAsync(p => p.UserId == userId && p.Date == today);

            if (progress is null)
                return Results.BadRequest(new { message = "Start your daily challenges first." });

            // Le défi est coché la 1re fois de la journée. Les replays suivants génèrent
            // toujours une contribution (l'utilisateur a vu/regardé une pub), mais ne
            // re-cochent pas le défi. Donc pas de 409 : on laisse passer.
            var alreadyCompleted = type switch
            {
                "quiz"   => progress.QuizCompleted,
                "wordle" => progress.WordleCompleted,
                "memory" => progress.MemoryCompleted,
                _        => false
            };

            if (!alreadyCompleted)
            {
                switch (type)
                {
                    case "quiz":   progress.QuizCompleted   = true; break;
                    case "wordle": progress.WordleCompleted = true; break;
                    case "memory": progress.MemoryCompleted = true; break;
                }
            }

            // Impact basé sur le type de pub regardée
            var impactMillicents = req.AdType == "rewarded_video"
                ? RewardedVideoMillicents
                : BannerMillicents;

            progress.ImpactMillicents += impactMillicents;

            // Récupère la cause de l'utilisateur pour enregistrer la contribution
            // (+ ONG parente pour la métaphore d'impact)
            var preference = await db.UserPreferences
                .Include(p => p.Cause)
                    .ThenInclude(c => c!.Ong)
                .FirstOrDefaultAsync(p => p.UserId == userId);

            if (preference?.Cause is not null)
            {
                db.Contributions.Add(new Contribution
                {
                    UserId = userId,
                    OngId = preference.Cause.OngId,
                    AdType = req.AdType ?? "banner",
                    AmountMillicents = impactMillicents,
                    Date = today,
                });
            }

            await db.SaveChangesAsync();

            // Calcule les unités de métaphore pour l'affichage immédiat
            double units = 0;
            string metaphorLabel = "";
            if (preference?.Cause?.Ong is not null)
            {
                var ong = preference.Cause.Ong;
                units = impactMillicents * ong.UnitsPerMillicent;
                metaphorLabel = units <= 1
                    ? ong.MetaphorLabelSingular
                    : ong.MetaphorLabelPlural;
            }

            return Results.Ok(new CompleteChallengeResponse(
                type,
                impactMillicents,
                Math.Round(units),
                metaphorLabel,
                AllCompleted: progress.QuizCompleted && progress.WordleCompleted && progress.MemoryCompleted
            ));
        });

        return app;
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

    private static string? GetUserId(HttpContext ctx) =>
        ctx.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
        ?? ctx.User.FindFirst("sub")?.Value;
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

record WordleGuessRequest(string Guess);

// Feedback = tableau de "correct" | "present" | "absent" pour chaque lettre
// Solution = retournée uniquement si IsCorrect = true (révèle le mot en cas de victoire)
record WordleGuessResponse(string Guess, string[] Feedback, bool IsCorrect, string? Solution);

record CompleteChallengeRequest(string? AdType);

record CompleteChallengeResponse(
    string ChallengeType,
    int ImpactMillicents,
    double MetaphorUnits,
    string MetaphorLabel,
    bool AllCompleted
);
