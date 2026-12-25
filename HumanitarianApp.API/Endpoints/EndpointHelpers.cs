using System.Security.Claims;
using HumanitarianApp.Core.Entities;
using HumanitarianApp.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HumanitarianApp.API.Endpoints;

public static class EndpointHelpers
{
    /// <summary>ID de l'utilisateur authentifié (claim "sub" du JWT), ou null.</summary>
    public static string? GetUserId(this HttpContext ctx) =>
        ctx.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? ctx.User.FindFirstValue("sub");

    /// <summary>
    /// Retourne la progression du jour en la créant si besoin, et verrouille la ligne jusqu'à
    /// la fin de la transaction. Deux requêtes simultanées sont ainsi traitées l'une après
    /// l'autre : pas d'erreur de doublon, pas de double crédit.
    /// </summary>
    public static async Task<UserDailyProgress> LockDailyProgressAsync(this AppDbContext db, string userId, DateOnly date)
    {
        if (db.Database.CurrentTransaction is null)
            throw new InvalidOperationException("LockDailyProgressAsync doit être appelé dans une transaction.");

        await db.Database.ExecuteSqlAsync($"""
            INSERT INTO "UserDailyProgresses"
                ("UserId", "Date", "QuizCompleted", "WordleCompleted", "MemoryCompleted",
                 "ImpactMillicents", "WordleGuesses", "CreditsCount")
            VALUES ({userId}, {date}, false, false, false, 0, ARRAY[]::text[], 0)
            ON CONFLICT ("UserId", "Date") DO NOTHING
            """);

        var rows = await db.UserDailyProgresses
            .FromSql($"""SELECT * FROM "UserDailyProgresses" WHERE "UserId" = {userId} AND "Date" = {date} FOR UPDATE""")
            .ToListAsync();
        return rows.Single();
    }
}
