using HumanitarianApp.API.Services;
using HumanitarianApp.Core.Entities;
using HumanitarianApp.Infrastructure.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace HumanitarianApp.API.Endpoints;

public static class AuthEndpoints
{
    private const string BadCredentialsMessage =
        "Email ou mot de passe incorrect. Après plusieurs échecs, patiente 5 minutes avant de réessayer.";

    public static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/auth").WithTags("Auth").RequireRateLimiting("auth");

        // ── POST /api/auth/register ────────────────────────────────────────
        // Crée un compte complet avec un username choisi par l'utilisateur,
        // un email et un mot de passe. Retourne un JWT + infos de base.
        group.MapPost("/register", async (
            RegisterRequest req,
            UserManager<AppUser> userManager,
            JwtService jwtService) =>
        {
            var username = req.Username?.Trim() ?? string.Empty;
            var email = req.Email?.Trim() ?? string.Empty;
            if (ValidateCredentials(username, email, req.Password) is { } error)
                return BadRequest(error);

            var user = new AppUser { UserName = username, Email = email, IsGuest = false };

            // Hash le mot de passe + valide les règles et l'unicité + INSERT en base
            try
            {
                var result = await userManager.CreateAsync(user, req.Password!);
                if (!result.Succeeded) return IdentityError(result);
            }
            catch (DbUpdateException)
            {
                // Deux inscriptions simultanées avec le même email ou username
                return Results.Conflict(new { message = "Cet email ou ce nom d'utilisateur est déjà utilisé." });
            }

            var token = jwtService.GenerateToken(user);
            return Results.Ok(new AuthResponse(user.Id, user.UserName!, user.Email!, token, IsGuest: false));
        });

        // ── POST /api/auth/login ───────────────────────────────────────────
        // Authentification par email + mot de passe.
        group.MapPost("/login", async (
            LoginRequest req,
            UserManager<AppUser> userManager,
            JwtService jwtService) =>
        {
            var email = req.Email?.Trim() ?? string.Empty;
            var password = req.Password ?? string.Empty;
            var user = email.Length == 0 ? null : await userManager.FindByEmailAsync(email);

            // Même message ET même durée de traitement pour email inconnu, mauvais mot de passe
            // ou compte bloqué — évite de révéler quels emails sont enregistrés
            if (user is null || await userManager.IsLockedOutAsync(user))
            {
                userManager.PasswordHasher.HashPassword(new AppUser(), password);
                return BadCredentials();
            }

            if (!await userManager.CheckPasswordAsync(user, password))
            {
                await userManager.AccessFailedAsync(user);
                return BadCredentials();
            }

            await userManager.ResetAccessFailedCountAsync(user);

            var token = jwtService.GenerateToken(user);
            return Results.Ok(new AuthResponse(user.Id, user.UserName!, user.Email!, token, user.IsGuest));
        });

        // ── POST /api/auth/guest ───────────────────────────────────────────
        // Crée un compte invité anonyme (sans email ni mot de passe).
        // L'utilisateur peut utiliser l'app immédiatement et migrer son compte plus tard.
        // Le GuestToken sert d'identifiant secret pour la migration.
        group.MapPost("/guest", async (
            UserManager<AppUser> userManager,
            JwtService jwtService) =>
        {
            var guestToken = Guid.NewGuid();

            // Username et email générés avec un identifiant distinct du GuestToken : celui-ci
            // est un secret, il ne doit pas se retrouver dans l'email inclus dans le JWT.
            var publicId = Guid.NewGuid();

            var user = new AppUser
            {
                // Username généré automatiquement, non visible par l'utilisateur
                UserName = $"guest_{publicId:N}",
                // Email synthétique : Identity exige un email non-vide (RequireUniqueEmail=true).
                // Le domaine .invalid est réservé par la RFC 2606 → jamais délivrable.
                // Sera remplacé par le vrai email lors de la migration guest → compte complet.
                Email = $"guest_{publicId:N}@guest.invalid",
                IsGuest = true,
                GuestToken = guestToken,
            };

            // Pas de mot de passe → PasswordHash = null → connexion par mot de passe impossible
            var result = await userManager.CreateAsync(user);
            if (!result.Succeeded) return IdentityError(result);

            var token = jwtService.GenerateToken(user);
            return Results.Ok(new GuestAuthResponse(user.Id, token, guestToken));
        });

        // ── POST /api/auth/migrate ─────────────────────────────────────────
        // Convertit un compte invité en compte complet (username + email + mot de passe).
        // Conserve toutes les données existantes : quiz, streak, contributions.
        // Le guestToken dans le body doit correspondre au compte invité authentifié.
        group.MapPost("/migrate", async (
            MigrateRequest req,
            HttpContext ctx,
            AppDbContext db,
            UserManager<AppUser> userManager,
            JwtService jwtService) =>
        {
            var userId = ctx.GetUserId();
            if (userId is null) return Results.Unauthorized();

            var username = req.Username?.Trim() ?? string.Empty;
            var email = req.Email?.Trim() ?? string.Empty;
            if (ValidateCredentials(username, email, req.Password) is { } error)
                return BadRequest(error);

            var user = await userManager.FindByIdAsync(userId);

            if (user is null || !user.IsGuest)
                return BadRequest("Ce compte n'est pas un compte invité.");

            // Vérifie que le guestToken correspond bien à l'utilisateur authentifié (anti-usurpation)
            if (user.GuestToken != req.GuestToken)
                return Results.Forbid();

            // Tout ou rien : si le mot de passe est refusé, le compte reste invité. Sans transaction,
            // il devenait un compte complet SANS mot de passe, donc définitivement inaccessible.
            await using var transaction = await db.Database.BeginTransactionAsync();
            try
            {
                user.UserName = username;
                user.Email = email;
                user.IsGuest = false;
                user.GuestToken = null; // Le guestToken n'est plus nécessaire

                var result = await userManager.UpdateAsync(user);
                if (result.Succeeded)
                    result = await userManager.AddPasswordAsync(user, req.Password!);
                if (!result.Succeeded) return IdentityError(result);

                await transaction.CommitAsync();
            }
            catch (DbUpdateException)
            {
                return Results.Conflict(new { message = "Cet email ou ce nom d'utilisateur est déjà utilisé." });
            }

            var token = jwtService.GenerateToken(user);
            return Results.Ok(new AuthResponse(user.Id, user.UserName!, user.Email!, token, IsGuest: false));
        }).RequireAuthorization(); // Doit être authentifié en tant que guest

        // ── POST /api/auth/delete-account ──────────────────────────────────
        // Supprime définitivement le compte et toutes ses données personnelles.
        // Les contributions restent attribuées à leur ONG, sans lien avec la personne.
        // Le mot de passe est redemandé pour un compte complet (téléphone emprunté, token volé).
        group.MapPost("/delete-account", async (
            DeleteAccountRequest req,
            HttpContext ctx,
            UserManager<AppUser> userManager) =>
        {
            var userId = ctx.GetUserId();
            var user = userId is null ? null : await userManager.FindByIdAsync(userId);
            if (user is null) return Results.Unauthorized();

            if (await userManager.HasPasswordAsync(user))
            {
                if (await userManager.IsLockedOutAsync(user))
                    return BadRequest("Trop de tentatives. Réessaie dans 5 minutes.");

                if (!await userManager.CheckPasswordAsync(user, req.Password ?? string.Empty))
                {
                    await userManager.AccessFailedAsync(user);
                    return BadRequest("Mot de passe incorrect.");
                }
            }

            var result = await userManager.DeleteAsync(user);
            return result.Succeeded ? Results.NoContent() : IdentityError(result);
        }).RequireAuthorization();

        return app;
    }

    // Contrôles de forme avant Identity, qui lève une exception sur les valeurs null
    // et laisse passer des valeurs plus longues que les colonnes en base.
    private static string? ValidateCredentials(string username, string email, string? password)
    {
        if (username.Length is < 3 or > 30)
            return "Le nom d'utilisateur doit contenir entre 3 et 30 caractères.";
        if (email.Length is 0 or > 254)
            return "Cette adresse email n'est pas valide.";
        if (string.IsNullOrEmpty(password))
            return "Merci de choisir un mot de passe.";
        if (password.Length > 128)
            return "Le mot de passe ne peut pas dépasser 128 caractères.";
        return null;
    }

    private static IResult BadRequest(string message) => Results.BadRequest(new { message });

    private static IResult BadCredentials() =>
        Results.Json(new { message = BadCredentialsMessage }, statusCode: StatusCodes.Status401Unauthorized);

    private static IResult IdentityError(IdentityResult result) =>
        BadRequest(string.Join(" ", result.Errors.Select(e => e.Description)));
}

// ── Request / Response DTOs ───────────────────────────────────────────────────
// Les champs texte sont nullables : un client peut toujours les omettre.

record RegisterRequest(string? Username, string? Email, string? Password);
record LoginRequest(string? Email, string? Password);
record MigrateRequest(Guid GuestToken, string? Username, string? Email, string? Password);
record DeleteAccountRequest(string? Password);

record AuthResponse(string UserId, string Username, string Email, string Token, bool IsGuest);
record GuestAuthResponse(string UserId, string Token, Guid GuestToken);
