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
        group.MapGet("/{id}/contributions", async (int id, AppDbContext db) =>
        {
            var ong = await db.Ongs.FindAsync(id);
            if (ong is null) return Results.NotFound();

            // Agrège les contributions par mois pour afficher un historique
            var monthlySummary = await db.Contributions
                .Where(c => c.OngId == id)
                .GroupBy(c => new { c.Date.Year, c.Date.Month })
                .Select(g => new MonthlyContributionDto(
                    g.Key.Year,
                    g.Key.Month,
                    g.Sum(c => c.AmountMillicents),
                    g.Count(c => c.AdType == "banner"),
                    g.Count(c => c.AdType == "rewarded_video")
                ))
                .OrderByDescending(m => m.Year).ThenByDescending(m => m.Month)
                .ToListAsync();

            var totalCents = monthlySummary.Sum(m => m.TotalAmountCents);

            return Results.Ok(new OngContributionsDto(id, ong.Name, totalCents, monthlySummary));
        });

        return app;
    }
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
    int TotalAmountCents,   // En centimes pour éviter les erreurs d'arrondi flottants
    int BannerCount,
    int RewardedVideoCount
);

record OngContributionsDto(int OngId, string OngName, int TotalAmountCents, List<MonthlyContributionDto> History);
