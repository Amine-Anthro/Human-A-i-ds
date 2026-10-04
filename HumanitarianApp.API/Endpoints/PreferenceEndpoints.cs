using HumanitarianApp.Core.Entities;
using HumanitarianApp.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HumanitarianApp.API.Endpoints;

public static class PreferenceEndpoints
{
    public static IEndpointRouteBuilder MapPreferenceEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/preferences").WithTags("Preferences").RequireAuthorization();

        // ── GET /api/preferences ───────────────────────────────────────────
        // Retourne les préférences actuelles de l'utilisateur (thèmes + cause).
        group.MapGet("/", async (HttpContext ctx, AppDbContext db) =>
        {
            var userId = GetUserId(ctx);
            if (userId is null) return Results.Unauthorized();

            var pref = await db.UserPreferences
                .Include(p => p.Cause)
                    .ThenInclude(c => c!.Ong)
                .FirstOrDefaultAsync(p => p.UserId == userId);

            if (pref is null)
                return Results.Ok(new PreferenceDto([], null));

            return Results.Ok(new PreferenceDto(
                pref.ThemeIds,
                pref.Cause is null ? null : new CauseSummaryDto(
                    pref.Cause.Id,
                    pref.Cause.Name,
                    pref.Cause.OngId,
                    pref.Cause.Ong.Name
                )
            ));
        });

        // ── POST /api/preferences ──────────────────────────────────────────
        // Crée ou met à jour les préférences de l'utilisateur.
        // Appelé lors de l'onboarding (sélection des thèmes + cause humanitaire)
        // et depuis l'écran Paramètres.
        // Upsert : crée si inexistant, met à jour si déjà présent.
        group.MapPost("/", async (
            SetPreferenceRequest req,
            HttpContext ctx,
            AppDbContext db) =>
        {
            var userId = GetUserId(ctx);
            if (userId is null) return Results.Unauthorized();

            // Vérifie que les thèmes envoyés existent bien en base
            if (req.ThemeIds.Length > 0)
            {
                var validThemeIds = await db.QuizThemes
                    .Where(t => req.ThemeIds.Contains(t.Id))
                    .Select(t => t.Id)
                    .ToListAsync();

                var invalidIds = req.ThemeIds.Except(validThemeIds).ToArray();
                if (invalidIds.Length > 0)
                    return Results.BadRequest(new { message = $"Invalid theme IDs: {string.Join(", ", invalidIds)}" });
            }

            // Vérifie que la cause existe et est active (si fournie)
            if (req.CauseId.HasValue)
            {
                var causeExists = await db.Causes
                    .AnyAsync(c => c.Id == req.CauseId && c.IsActive);

                if (!causeExists)
                    return Results.BadRequest(new { message = "Cause not found or inactive." });
            }

            // Upsert : met à jour si déjà existant, crée sinon
            var pref = await db.UserPreferences.FirstOrDefaultAsync(p => p.UserId == userId);

            if (pref is null)
            {
                pref = new UserPreference { UserId = userId };
                db.UserPreferences.Add(pref);
            }

            pref.ThemeIds = req.ThemeIds;
            pref.CauseId = req.CauseId;

            await db.SaveChangesAsync();

            return Results.Ok(new { message = "Preferences saved." });
        });

        return app;
    }

    private static string? GetUserId(HttpContext ctx) =>
        ctx.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
        ?? ctx.User.FindFirst("sub")?.Value;
}

// ── Request / Response DTOs ───────────────────────────────────────────────────

record SetPreferenceRequest(int[] ThemeIds, int? CauseId);

record CauseSummaryDto(int Id, string Name, int OngId, string OngName);
record PreferenceDto(int[] ThemeIds, CauseSummaryDto? Cause);
