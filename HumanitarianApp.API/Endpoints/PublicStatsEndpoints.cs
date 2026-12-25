using HumanitarianApp.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HumanitarianApp.API.Endpoints;

// Endpoints publics (sans auth) consommés par le site web pour afficher
// les chiffres communautaires : total reversé, breakdown par ONG, etc.
//
// Pas de RequireAuthorization() — ces données sont anonymes et agrégées.
// Si un sponsor (ONG, presse) consomme l'API, ces endpoints sont leur entrée.
public static class PublicStatsEndpoints
{
    public static IEndpointRouteBuilder MapPublicStatsEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/public").WithTags("Public stats");

        // ── GET /api/public/community-stats ────────────────────────────────
        // Agrégat communautaire :
        //   - total reversé toutes ONG confondues (euros + millicents)
        //   - reversé aujourd'hui uniquement
        //   - nombre de contributeurs uniques (= comptes ayant généré ≥1 ad)
        //   - breakdown par ONG : nom, total euros, métaphore, unités convertibles
        //
        // Tant qu'il n'y a aucune contribution, tout retourne 0 — c'est attendu.
        // Le front affiche ces 0 tels quels au lieu de chiffres truqués.
        group.MapGet("/community-stats", async (AppDbContext db, IConfiguration config) =>
        {
            // Seules les pubs confirmées par la régie comptent comme de l'argent reversé
            var includeSimulated = config.GetValue<bool>("PublicStats:IncludeSimulated");
            var contributions = db.Contributions.Where(c => includeSimulated || !c.IsSimulated);

            var today = DateOnly.FromDateTime(DateTime.UtcNow);

            // On agrège côté SQL pour éviter de tirer
            // toutes les contributions en mémoire si la table grossit.
            var totalMillicents = await contributions.SumAsync(c => (long)c.AmountMillicents);
            var todayMillicents = await contributions
                .Where(c => c.Date == today)
                .SumAsync(c => (long)c.AmountMillicents);

            // Nombre de contributeurs uniques (= UserId distincts ayant ≥1 contribution)
            var contributorsCount = await contributions
                .Where(c => c.UserId != null) // comptes supprimés : anonymisés
                .Select(c => c.UserId)
                .Distinct()
                .CountAsync();

            // Breakdown par ONG. On part de toutes les ONGs (même celles avec 0 €),
            // pour que le front puisse afficher la liste complète quoi qu'il arrive.
            var perOngTotals = await contributions
                .GroupBy(c => c.OngId)
                .Select(g => new { OngId = g.Key, TotalMillicents = g.Sum(c => (long)c.AmountMillicents) })
                .ToListAsync();

            var ongs = await db.Ongs
                .OrderBy(o => o.Name)
                .Select(o => new
                {
                    o.Id,
                    o.ShortName,
                    o.Name,
                    o.MetaphorType,
                    o.MetaphorLabelSingular,
                    o.MetaphorLabelPlural,
                    o.UnitsPerMillicent,
                })
                .ToListAsync();

            var ongBreakdown = ongs.Select(o =>
            {
                var totalForThisOng = perOngTotals.FirstOrDefault(t => t.OngId == o.Id)?.TotalMillicents ?? 0L;
                var units = Math.Round(totalForThisOng * o.UnitsPerMillicent, 1);
                var metaphorLabel = units < 2 ? o.MetaphorLabelSingular : o.MetaphorLabelPlural;
                return new OngStatsDto(
                    o.Id,
                    o.ShortName,
                    o.Name,
                    o.MetaphorType,
                    metaphorLabel,
                    Math.Round(totalForThisOng / 100_000.0, 4),
                    units
                );
            }).ToList();

            return Results.Ok(new CommunityStatsDto(
                TotalEuros: Math.Round(totalMillicents / 100_000.0, 4),
                TodayEuros: Math.Round(todayMillicents / 100_000.0, 4),
                ContributorsCount: contributorsCount,
                Ongs: ongBreakdown,
                GeneratedAt: DateTime.UtcNow
            ));
        });

        return app;
    }
}

// ── DTOs ──────────────────────────────────────────────────────────────────────

record OngStatsDto(
    int Id,
    string ShortName,
    string Name,
    string MetaphorType,
    string MetaphorLabel,
    double TotalEuros,
    double TotalMetaphorUnits
);

record CommunityStatsDto(
    double TotalEuros,
    double TodayEuros,
    int ContributorsCount,
    List<OngStatsDto> Ongs,
    DateTime GeneratedAt
);
