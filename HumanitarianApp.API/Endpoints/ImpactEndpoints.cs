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
            var userId = ctx.GetUserId();
            if (userId is null) return Results.Unauthorized();

            // Impact total cumulé sur tous les jours
            var totalMillicents = await db.UserDailyProgresses
                .Where(p => p.UserId == userId)
                .SumAsync(p => (long)p.ImpactMillicents);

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

            // Unités de métaphore de l'ONG actuelle, calculées sur les seules contributions qui lui
            // ont été attribuées : changer d'ONG ne transforme pas les anciens dons.
            double ongEuros = 0;
            double totalUnits = 0;
            double todayUnits = 0;
            string metaphorType = "rice";
            string metaphorLabel = "grains de riz";

            if (preference?.Cause?.Ong is not null)
            {
                var ong = preference.Cause.Ong;
                var ongMillicents = await db.Contributions
                    .Where(c => c.UserId == userId && c.OngId == ong.Id)
                    .GroupBy(c => c.Date == today)
                    .Select(g => new { IsToday = g.Key, Total = g.Sum(c => (long)c.AmountMillicents) })
                    .ToListAsync();
                var ongTotal = ongMillicents.Sum(g => g.Total);
                var ongToday = ongMillicents.Where(g => g.IsToday).Sum(g => g.Total);

                ongEuros = Math.Round(ongTotal / 100_000.0, 4);
                totalUnits = Math.Round(ongTotal * ong.UnitsPerMillicent, 1);
                todayUnits = Math.Round(ongToday * ong.UnitsPerMillicent, 1);
                metaphorType = ong.MetaphorType;
                metaphorLabel = totalUnits < 2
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

                // Euros (1 centime = 1 000 millicents, 1 euro = 100 centimes = 100 000 millicents)
                TotalEuros: Math.Round(totalMillicents / 100_000.0, 4),
                TodayEuros: Math.Round(todayMillicents / 100_000.0, 4),
                OngEuros: ongEuros,

                // Cause choisie
                CauseName: preference?.Cause?.Name,
                OngName: preference?.Cause?.Ong?.Name,
                OngShortName: preference?.Cause?.Ong?.ShortName,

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
            var userId = ctx.GetUserId();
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
}

// ── Response DTOs ─────────────────────────────────────────────────────────────

record ImpactResponse(
    double TotalMetaphorUnits,
    double TodayMetaphorUnits,
    string MetaphorType,
    string MetaphorLabel,
    double TotalEuros,
    double TodayEuros,
    double OngEuros,          // part attribuée à l'ONG actuelle
    string? CauseName,
    string? OngName,
    string? OngShortName,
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
