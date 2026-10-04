using HumanitarianApp.Core.Entities;
using HumanitarianApp.Infrastructure.Data;
using Microsoft.AspNetCore.Identity;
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
        //   2. Exclut les questions posées lors des 3 dernières sessions
        //      (pour éviter les répétitions récentes)
        //   3. Tire 10 questions aléatoirement parmi le pool restant
        //   4. Si pas assez de questions après exclusion → on relâche l'exclusion
        group.MapPost("/session/start", async (
            HttpContext ctx,
            AppDbContext db,
            UserManager<AppUser> userManager) =>
        {
            var userId = GetUserId(ctx);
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
                .OrderByDescending(s => s.Date)
                .Take(3)
                .SelectMany(s => s.QuestionIds)
                .Distinct()
                .ToListAsync();

            // Tente d'exclure les questions récentes
            var availableQuestions = await query
                .Where(q => !recentQuestionIds.Contains(q.Id))
                .ToListAsync();

            // Si moins de 10 questions disponibles après exclusion, on ignore l'exclusion
            if (availableQuestions.Count < 10)
                availableQuestions = await query.ToListAsync();

            if (availableQuestions.Count == 0)
                return Results.NotFound(new { message = "No questions available for your selected themes." });

            // Sélectionne 10 questions au hasard (ou moins si pas assez)
            var selected = availableQuestions
                .OrderBy(_ => Random.Shared.Next())
                .Take(10)
                .ToList();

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
            var userId = GetUserId(ctx);
            if (userId is null) return Results.Unauthorized();

            // Vérifie que la session appartient bien à l'utilisateur et n'est pas déjà terminée
            var session = await db.QuizSessions
                .FirstOrDefaultAsync(s => s.Id == id && s.UserId == userId);

            if (session is null)
                return Results.NotFound(new { message = "Session not found." });

            if (session.IsCompleted)
                return Results.Conflict(new { message = "Session already completed." });

            // Charge les questions de cette session (dans l'ordre d'origine)
            var questions = await db.Questions
                .Where(q => session.QuestionIds.Contains(q.Id))
                .ToListAsync();

            // Remet dans l'ordre original de la session
            var orderedQuestions = session.QuestionIds
                .Select(qId => questions.First(q => q.Id == qId))
                .ToList();

            // Calcule le score en comparant les réponses de l'utilisateur aux bonnes réponses
            var results = new List<QuestionResultDto>();
            int score = 0;

            foreach (var answer in req.Answers)
            {
                var question = orderedQuestions.FirstOrDefault(q => q.Id == answer.QuestionId);
                if (question is null) continue;

                // ATTENTION : les réponses ont été mélangées côté client au moment du start.
                // On ne peut pas se baser sur l'index. Le client doit envoyer le texte choisi.
                var selectedAnswer = question.Answers
                    .FirstOrDefault(a => a.Text == answer.SelectedAnswerText);

                var isCorrect = selectedAnswer?.IsCorrect ?? false;
                if (isCorrect) score++;

                var correctAnswer = question.Answers.First(a => a.IsCorrect);

                results.Add(new QuestionResultDto(
                    question.Id,
                    answer.SelectedAnswerText,
                    isCorrect,
                    correctAnswer.Text,
                    question.Explanation
                ));
            }

            // Met à jour la session en base
            session.Score = score;
            session.IsCompleted = true;
            session.CompletedAt = DateTime.UtcNow;

            await db.SaveChangesAsync();

            return Results.Ok(new CompleteSessionResponse(session.Id, score, session.TotalQuestions, results));
        });

        return app;
    }

    // Extrait l'ID utilisateur depuis les claims du JWT
    private static string? GetUserId(HttpContext ctx) =>
        ctx.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
        ?? ctx.User.FindFirst("sub")?.Value;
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
record UserAnswerDto(int QuestionId, string SelectedAnswerText);

record CompleteSessionRequest(List<UserAnswerDto> Answers);

record QuestionResultDto(
    int QuestionId,
    string SelectedAnswer,
    bool IsCorrect,
    string CorrectAnswer,
    string Explanation
);

record CompleteSessionResponse(int SessionId, int Score, int TotalQuestions, List<QuestionResultDto> Results);
