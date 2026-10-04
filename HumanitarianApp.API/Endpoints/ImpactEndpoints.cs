using HumanitarianApp.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HumanitarianApp.API.Endpoints;

public static class ImpactEndpoints
{
    public static IEndpointRouteBuilder MapImpactEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/user").WithTags("Impact").RequireAuthorization();

        // ── GET /api/user/impact ───────────────────────────────────────────
        // Retourne l'impact cumulé de l'utilisateur :
        //   - Total en millicents (pour les calculs internes)
        //   - Total en euros (pour la transparence)
        //   - Unités de métaphore cumulées (grains de riz, lentilles, etc.)
        //   - Breakdown par défi pour le dashboard
        group.MapGet("/impact", async (HttpContext ctx, AppDbContext db) =>
        {
            var userId = GetUserId(ctx);
            if (userId is null) return Results.Unauthorized();

            // Impact total cumulé sur tous les jours
            var totalMillicents = await db.UserDailyProgresses
                .Where(p => p.UserId == userId)
                .SumAsync(p => p.ImpactMillicents);

            // Impact du jour uniquement (pour afficher la progression journalière)
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var todayMillicents = await db.UserDailyProgresses
                .Where(p => p.UserId == userId && p.Date == today)
                .Select(p => p.ImpactMillicents)
                .FirstOrDefaultAsync();

            // Récupère la cause de l'utilisateur pour calculer la métaphore
            var preference = await db.UserPreferences
                .Include(p => p.Cause)
                    .ThenInclude(c => c!.Ong)
                .FirstOrDefaultAsync(p => p.UserId == userId);

            // Calcule les unités de métaphore totales
            double totalUnits = 0;
            double todayUnits = 0;
            string metaphorType = "rice";
            string metaphorLabel = "grains de riz";

            if (preference?.Cause?.Ong is not null)
            {
                var ong = preference.Cause.Ong;
                totalUnits = Math.Round(totalMillicents * ong.UnitsPerMillicent);
                todayUnits = Math.Round(todayMillicents * ong.UnitsPerMillicent);
                metaphorType = ong.MetaphorType;
                metaphorLabel = totalUnits <= 1
                    ? ong.MetaphorLabelSingular
                    : ong.MetaphorLabelPlural;
            }

            // Nombre de défis complétés (toutes périodes)
            var completedCounts = await db.UserDailyProgresses
                .Where(p => p.UserId == userId)
                .Select(p => new
                {
                    p.QuizCompleted,
                    p.WordleCompleted,
                    p.MemoryCompleted
                })
                .ToListAsync();

            return Results.Ok(new ImpactResponse(
                // Métaphore
                TotalMetaphorUnits: totalUnits,
                TodayMetaphorUnits: todayUnits,
                MetaphorType: metaphorType,
                MetaphorLabel: metaphorLabel,

                // Euros (1 centime = 10 millicents, 1 euro = 100 centimes = 100 000 millicents)
                TotalEuros: Math.Round(totalMillicents / 100_000.0, 4),
                TodayEuros: Math.Round(todayMillicents / 100_000.0, 4),

                // Cause choisie
                CauseName: preference?.Cause?.Name,
                OngName: preference?.Cause?.Ong?.Name,

                // Stats
                TotalQuizCompleted: completedCounts.Count(c => c.QuizCompleted),
                TotalWordleCompleted: completedCounts.Count(c => c.WordleCompleted),
                TotalMemoryCompleted: completedCounts.Count(c => c.MemoryCompleted)
            ));
        });

        // ── GET /api/user/impact/history ───────────────────────────────────
        // Retourne l'historique des 30 derniers jours d'impact.
        // Utilisé pour le graphique d'évolution dans le profil.
        group.MapGet("/impact/history", async (HttpContext ctx, AppDbContext db) =>
        {
            var userId = GetUserId(ctx);
            if (userId is null) return Results.Unauthorized();

            var thirtyDaysAgo = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-30));

            var history = await db.UserDailyProgresses
                .Where(p => p.UserId == userId && p.Date >= thirtyDaysAgo)
                .OrderByDescending(p => p.Date)
                .Select(p => new DailyImpactDto(
                    p.Date,
                    p.ImpactMillicents,
                    Math.Round(p.ImpactMillicents / 100_000.0, 4),
                    p.QuizCompleted,
                    p.WordleCompleted,
                    p.MemoryCompleted
                ))
                .ToListAsync();

            return Results.Ok(history);
        });

        return app;
    }

    private static string? GetUserId(HttpContext ctx) =>
        ctx.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
        ?? ctx.User.FindFirst("sub")?.Value;
}

// ── Response DTOs ─────────────────────────────────────────────────────────────

record ImpactResponse(
    double TotalMetaphorUnits,
    double TodayMetaphorUnits,
    string MetaphorType,
    string MetaphorLabel,
    double TotalEuros,
    double TodayEuros,
    string? CauseName,
    string? OngName,
    int TotalQuizCompleted,
    int TotalWordleCompleted,
    int TotalMemoryCompleted
);

record DailyImpactDto(
    DateOnly Date,
    int ImpactMillicents,
    double ImpactEuros,
    bool QuizCompleted,
    bool WordleCompleted,
    bool MemoryCompleted
);
