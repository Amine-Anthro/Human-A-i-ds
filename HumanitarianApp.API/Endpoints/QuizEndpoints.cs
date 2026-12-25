using HumanitarianApp.Core.Entities;
using HumanitarianApp.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HumanitarianApp.API.Endpoints;

public static class QuizEndpoints
{
    public static IEndpointRouteBuilder MapQuizEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/quiz").WithTags("Quiz").RequireAuthorization();

        // ── GET /api/quiz/themes ───────────────────────────────────────────
        // Retourne tous les thèmes disponibles (pour l'écran d'onboarding
        // style Spotify et les préférences utilisateur).
        group.MapGet("/themes", async (AppDbContext db) =>
        {
            var themes = await db.QuizThemes
                .OrderBy(t => t.Name)
                .Select(t => new ThemeDto(t.Id, t.Name, t.Icon))
                .ToListAsync();

            return Results.Ok(themes);
        });

        // ── POST /api/quiz/session/start ───────────────────────────────────
        // Démarre une nouvelle session de quiz (10 questions).
        //
        // Logique de sélection des questions :
        //   1. Filtre par thèmes favoris de l'utilisateur (si définis)
        //   2. Tire 10 questions au hasard, en priorité parmi celles qui n'ont pas été
        //      posées lors des 3 dernières sessions
        //   3. Complète avec des questions récentes s'il n'y en a pas assez
        group.MapPost("/session/start", async (
            HttpContext ctx,
            AppDbContext db) =>
        {
            var userId = ctx.GetUserId();
            if (userId is null) return Results.Unauthorized();

            // Récupère les préférences de thèmes de l'utilisateur
            var preference = await db.UserPreferences
                .FirstOrDefaultAsync(p => p.UserId == userId);

            // Pool de base : toutes les questions ou filtré par thèmes favoris
            var query = db.Questions.Include(q => q.Theme).AsQueryable();

            if (preference is not null && preference.ThemeIds.Length > 0)
                query = query.Where(q => preference.ThemeIds.Contains(q.ThemeId));

            // Récupère les IDs des questions posées lors des 3 dernières sessions
            var recentQuestionIds = await db.QuizSessions
                .Where(s => s.UserId == userId && s.IsCompleted)
                .OrderByDescending(s => s.CompletedAt)
                .Take(3)
                .SelectMany(s => s.QuestionIds)
                .Distinct()
                .ToListAsync();

            var availableQuestions = await query.ToListAsync();

            if (availableQuestions.Count == 0)
                return Results.NotFound(new { message = "Aucune question disponible pour tes thèmes." });

            // Questions non récentes d'abord, puis ordre aléatoire (10, ou moins si pas assez)
            var selected = availableQuestions
                .OrderBy(q => recentQuestionIds.Contains(q.Id))
                .ThenBy(_ => Random.Shared.Next())
                .Take(10)
                .OrderBy(_ => Random.Shared.Next())
                .ToList();

            // Une seule partie en cours à la fois : les quiz abandonnés ne s'accumulent pas en base
            await db.QuizSessions
                .Where(s => s.UserId == userId && !s.IsCompleted)
                .ExecuteDeleteAsync();

            // Crée la session en base (IsCompleted = false jusqu'à l'appel /complete)
            var session = new QuizSession
            {
                UserId = userId,
                TotalQuestions = selected.Count,
                Date = DateOnly.FromDateTime(DateTime.UtcNow),
                QuestionIds = selected.Select(q => q.Id).ToArray(),
                IsCompleted = false,
            };

            db.QuizSessions.Add(session);
            await db.SaveChangesAsync();

            // Retourne les questions SANS les réponses correctes (révélées à /complete)
            var questionDtos = selected.Select(q => new QuestionDto(
                q.Id,
                q.Text,
                q.ThemeId,
                q.Theme.Name,
                q.Difficulty,
                // Mélange les réponses pour éviter que la bonne soit toujours à la même position
                q.Answers.OrderBy(_ => Random.Shared.Next()).Select(a => a.Text).ToList()
            )).ToList();

            return Results.Ok(new StartSessionResponse(session.Id, questionDtos));
        });

        // ── POST /api/quiz/session/{id}/complete ───────────────────────────
        // Termine une session de quiz.
        // L'utilisateur envoie ses réponses (index de la réponse choisie pour chaque question).
        // Le serveur valide, calcule le score et retourne les corrections + explications.
        group.MapPost("/session/{id}/complete", async (
            int id,
            CompleteSessionRequest req,
            HttpContext ctx,
            AppDbContext db) =>
        {
            var userId = ctx.GetUserId();
            if (userId is null) return Results.Unauthorized();

            // Vérifie que la session appartient bien à l'utilisateur et n'est pas déjà terminée
            var session = await db.QuizSessions
                .FirstOrDefaultAsync(s => s.Id == id && s.UserId == userId);

            if (session is null)
                return Results.NotFound(new { message = "Quiz introuvable. Relance une partie." });

            if (session.IsCompleted)
                return Results.Conflict(new { message = "Ce quiz est déjà terminé." });

            // Charge les questions de cette session
            var questions = await db.Questions
                .Where(q => session.QuestionIds.Contains(q.Id))
                .ToListAsync();

            // Une seule réponse par question : envoyer plusieurs fois la même question
            // (ou toutes les réponses possibles) gonflait le score.
            var answers = (req.Answers ?? [])
                .GroupBy(a => a.QuestionId)
                .ToDictionary(g => g.Key, g => g.Last().SelectedAnswerText);

            if (questions.Any(q => !answers.ContainsKey(q.Id)))
                return Results.BadRequest(new { message = "Réponds à toutes les questions avant de terminer." });

            // Calcule le score en comparant les réponses de l'utilisateur aux bonnes réponses,
            // dans l'ordre original de la session. ATTENTION : les réponses ont été mélangées au
            // moment du start, on ne peut donc pas se baser sur l'index mais sur le texte choisi.
            var results = questions
                .OrderBy(q => Array.IndexOf(session.QuestionIds, q.Id))
                .Select(q =>
                {
                    var selected = answers[q.Id];
                    var correct = q.Answers.FirstOrDefault(a => a.IsCorrect)?.Text ?? string.Empty;
                    return new QuestionResultDto(
                        q.Id, selected ?? string.Empty, IsCorrect: selected == correct, correct, q.Explanation);
                })
                .ToList();
            var score = results.Count(r => r.IsCorrect);

            // Met à jour la session en base. La condition !IsCompleted garantit qu'un double
            // envoi simultané ne termine la session qu'une fois.
            var updated = await db.QuizSessions
                .Where(s => s.Id == id && !s.IsCompleted)
                .ExecuteUpdateAsync(u => u
                    .SetProperty(s => s.Score, score)
                    .SetProperty(s => s.IsCompleted, true)
                    .SetProperty(s => s.CompletedAt, DateTime.UtcNow));

            if (updated == 0)
                return Results.Conflict(new { message = "Ce quiz est déjà terminé." });

            return Results.Ok(new CompleteSessionResponse(session.Id, score, session.TotalQuestions, results));
        });

        return app;
    }
}

// ── Request / Response DTOs ───────────────────────────────────────────────────

record ThemeDto(int Id, string Name, string? Icon);

record QuestionDto(
    int Id,
    string Text,
    int ThemeId,
    string ThemeName,
    int Difficulty,
    List<string> Answers // Textes des réponses seulement, sans IsCorrect
);

record StartSessionResponse(int SessionId, List<QuestionDto> Questions);

// L'utilisateur envoie le texte de la réponse choisie (pas l'index)
// car les réponses ont été mélangées côté client
record UserAnswerDto(int QuestionId, string? SelectedAnswerText);

record CompleteSessionRequest(List<UserAnswerDto>? Answers);

record QuestionResultDto(
    int QuestionId,
    string SelectedAnswer,
    bool IsCorrect,
    string CorrectAnswer,
    string Explanation
);

record CompleteSessionResponse(int SessionId, int Score, int TotalQuestions, List<QuestionResultDto> Results);
