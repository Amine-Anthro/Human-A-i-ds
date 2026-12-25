using HumanitarianApp.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HumanitarianApp.API.Endpoints;

public static class OngEndpoints
{
    public static IEndpointRouteBuilder MapOngEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/ongs").WithTags("ONG");
        // Pas de RequireAuthorization() ici — ces données sont publiques
        // (utilisées aussi sur la page de transparence du site web)

        // ── GET /api/ongs ──────────────────────────────────────────────────
        // Retourne toutes les ONGs avec leurs crises actives.
        // Utilisé sur l'écran d'onboarding et la page de transparence.
        group.MapGet("/", async (AppDbContext db) =>
        {
            var ongs = await db.Ongs
                .Include(o => o.Causes.Where(c => c.IsActive))
                .OrderBy(o => o.Name)
                .Select(o => new OngDto(
                    o.Id,
                    o.Name,
                    o.ShortName,
                    o.LogoUrl,
                    o.Description,
                    o.Website,
                    o.DonationUrl,
                    o.MetaphorType,
                    o.MetaphorLabelSingular,
                    o.MetaphorLabelPlural,
                    o.Causes.Where(c => c.IsActive).Select(c => new CauseDto(
                        c.Id,
                        c.Name,
                        c.Description
                    )).ToList()
                ))
                .ToListAsync();

            return Results.Ok(ongs);
        });

        // ── GET /api/ongs/{id}/contributions ───────────────────────────────
        // Retourne le total des contributions reversées à une ONG.
        // Utilisé sur la page de transparence publique du site web.
        group.MapGet("/{id:int}/contributions", async (int id, AppDbContext db, IConfiguration config) =>
        {
            var ong = await db.Ongs.FindAsync(id);
            if (ong is null) return Results.NotFound();

            var includeSimulated = config.GetValue<bool>("PublicStats:IncludeSimulated");

            // Agrège les contributions par mois pour afficher un historique
            var months = await db.Contributions
                .Where(c => c.OngId == id && (includeSimulated || !c.IsSimulated))
                .GroupBy(c => new { c.Date.Year, c.Date.Month })
                .Select(g => new
                {
                    g.Key.Year,
                    g.Key.Month,
                    TotalMillicents = g.Sum(c => (long)c.AmountMillicents),
                    BannerCount = g.Count(c => c.AdType == "banner"),
                    RewardedVideoCount = g.Count(c => c.AdType == "rewarded_video"),
                })
                .OrderByDescending(m => m.Year).ThenByDescending(m => m.Month)
                .ToListAsync();

            var history = months
                .Select(m => new MonthlyContributionDto(
                    m.Year, m.Month, ToEuros(m.TotalMillicents), m.BannerCount, m.RewardedVideoCount))
                .ToList();

            return Results.Ok(new OngContributionsDto(
                id, ong.Name, ToEuros(months.Sum(m => m.TotalMillicents)), history));
        });

        return app;
    }

    // 1 euro = 100 centimes = 100 000 millicents
    private static double ToEuros(long millicents) => Math.Round(millicents / 100_000.0, 4);
}

// ── Request / Response DTOs ───────────────────────────────────────────────────

record CauseDto(int Id, string Name, string? Description);
record OngDto(
    int Id,
    string Name,
    string ShortName,
    string? LogoUrl,
    string? Description,
    string? Website,
    string? DonationUrl,
    string MetaphorType,
    string MetaphorLabelSingular,
    string MetaphorLabelPlural,
    List<CauseDto> ActiveCauses);

record MonthlyContributionDto(
    int Year,
    int Month,
    double TotalEuros,
    int BannerCount,
    int RewardedVideoCount
);

record OngContributionsDto(int OngId, string OngName, double TotalEuros, List<MonthlyContributionDto> History);
