using HumanitarianApp.Core.Entities;
using HumanitarianApp.Infrastructure.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace HumanitarianApp.API.Endpoints;

public static class StreakEndpoints
{
    public static IEndpointRouteBuilder MapStreakEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/streak").WithTags("Streak").RequireAuthorization();

        // ── GET /api/streak ────────────────────────────────────────────────
        // Retourne le streak actuel de l'utilisateur.
        // Si aucun streak n'existe encore, retourne des valeurs à zéro.
        group.MapGet("/", async (HttpContext ctx, AppDbContext db) =>
        {
            var userId = GetUserId(ctx);
            if (userId is null) return Results.Unauthorized();

            var streak = await db.Streaks.FirstOrDefaultAsync(s => s.UserId == userId);

            if (streak is null)
                return Results.Ok(new StreakDto(0, 0, null, false));

            // Indique si l'utilisateur a déjà fait son check-in aujourd'hui
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var checkedInToday = streak.LastCheckIn == today;

            return Results.Ok(new StreakDto(
                streak.CurrentStreak,
                streak.LongestStreak,
                streak.LastCheckIn,
                checkedInToday
            ));
        });

        // ── POST /api/streak/checkin ───────────────────────────────────────
        // Enregistre le check-in quotidien de l'utilisateur.
        //
        // Règles du streak :
        //   - Check-in aujourd'hui pour la 1ère fois → streak +1
        //   - Check-in hier → streak continue (pas de rupture)
        //   - Dernier check-in avant hier → streak remis à 1
        //   - Check-in déjà fait aujourd'hui → idempotent (pas d'erreur, pas de doublon)
        //
        // Paliers notables : 7, 30, 100 jours (gérés côté mobile pour les animations)
        group.MapPost("/checkin", async (HttpContext ctx, AppDbContext db) =>
        {
            var userId = GetUserId(ctx);
            if (userId is null) return Results.Unauthorized();

            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var yesterday = today.AddDays(-1);

            var streak = await db.Streaks.FirstOrDefaultAsync(s => s.UserId == userId);

            // Premier check-in de l'utilisateur → crée le streak
            if (streak is null)
            {
                streak = new Streak
                {
                    UserId = userId,
                    CurrentStreak = 1,
                    LongestStreak = 1,
                    LastCheckIn = today,
                };
                db.Streaks.Add(streak);
                await db.SaveChangesAsync();

                return Results.Ok(new CheckInResponse(streak.CurrentStreak, streak.LongestStreak, IsNewRecord: true));
            }

            // Déjà check-in aujourd'hui → réponse idempotente
            if (streak.LastCheckIn == today)
                return Results.Ok(new CheckInResponse(streak.CurrentStreak, streak.LongestStreak, IsNewRecord: false));

            // Check-in hier → le streak continue
            if (streak.LastCheckIn == yesterday)
            {
                streak.CurrentStreak++;
            }
            else
            {
                // Rupture de streak (plus de 1 jour d'écart)
                streak.CurrentStreak = 1;
            }

            streak.LastCheckIn = today;

            // Met à jour le record personnel si dépassé
            var isNewRecord = streak.CurrentStreak > streak.LongestStreak;
            if (isNewRecord)
                streak.LongestStreak = streak.CurrentStreak;

            await db.SaveChangesAsync();

            return Results.Ok(new CheckInResponse(streak.CurrentStreak, streak.LongestStreak, isNewRecord));
        });

        return app;
    }

    private static string? GetUserId(HttpContext ctx) =>
        ctx.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
        ?? ctx.User.FindFirst("sub")?.Value;
}

// ── Request / Response DTOs ───────────────────────────────────────────────────

record StreakDto(int CurrentStreak, int LongestStreak, DateOnly? LastCheckIn, bool CheckedInToday);

// IsNewRecord = true si l'utilisateur vient de battre son record personnel
record CheckInResponse(int CurrentStreak, int LongestStreak, bool IsNewRecord);
