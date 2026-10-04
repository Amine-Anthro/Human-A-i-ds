using HumanitarianApp.API.Services;
using HumanitarianApp.Core.Entities;
using Microsoft.AspNetCore.Identity;

namespace HumanitarianApp.API.Endpoints;

public static class AuthEndpoints
{
    public static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/auth").WithTags("Auth");

        // ── POST /api/auth/register ────────────────────────────────────────
        // Crée un compte complet avec un username choisi par l'utilisateur,
        // un email et un mot de passe. Retourne un JWT + infos de base.
        group.MapPost("/register", async (
            RegisterRequest req,
            UserManager<AppUser> userManager,
            JwtService jwtService) =>
        {
            if (await userManager.FindByEmailAsync(req.Email) is not null)
                return Results.Conflict(new { message = "Email already in use." });

            if (await userManager.FindByNameAsync(req.Username) is not null)
                return Results.Conflict(new { message = "Username already taken." });

            var user = new AppUser
            {
                UserName = req.Username,
                Email = req.Email,
                IsGuest = false,
            };

            // Hash le mot de passe + valide les règles + INSERT en base
            var result = await userManager.CreateAsync(user, req.Password);

            if (!result.Succeeded)
                return Results.BadRequest(new { errors = result.Errors.Select(e => e.Description) });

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
            var user = await userManager.FindByEmailAsync(req.Email);

            // Même message d'erreur pour email inconnu OU mauvais mot de passe —
            // évite de révéler quels emails sont enregistrés (sécurité)
            if (user is null || !await userManager.CheckPasswordAsync(user, req.Password))
                return Results.Unauthorized();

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

            var user = new AppUser
            {
                // Username généré automatiquement, non visible par l'utilisateur
                UserName = $"guest_{guestToken:N}",
                // Email synthétique : Identity exige un email non-vide (RequireUniqueEmail=true).
                // Le domaine .invalid est réservé par la RFC 2606 → jamais délivrable.
                // Sera remplacé par le vrai email lors de la migration guest → compte complet.
                Email = $"guest_{guestToken:N}@guest.invalid",
                IsGuest = true,
                GuestToken = guestToken,
            };

            // Pas de mot de passe → PasswordHash = null → connexion par mot de passe impossible
            var result = await userManager.CreateAsync(user);

            if (!result.Succeeded)
                return Results.BadRequest(new { errors = result.Errors.Select(e => e.Description) });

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
            UserManager<AppUser> userManager,
            JwtService jwtService) =>
        {
            // Récupère l'ID utilisateur depuis le claim "sub" du JWT
            var userId = ctx.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
                      ?? ctx.User.FindFirst("sub")?.Value;

            if (userId is null) return Results.Unauthorized();

            var user = await userManager.FindByIdAsync(userId);

            if (user is null || !user.IsGuest)
                return Results.BadRequest(new { message = "Account is not a guest or does not exist." });

            // Vérifie que le guestToken correspond bien à l'utilisateur authentifié (anti-usurpation)
            if (user.GuestToken != req.GuestToken)
                return Results.Forbid();

            if (await userManager.FindByEmailAsync(req.Email) is not null)
                return Results.Conflict(new { message = "Email already in use." });

            if (await userManager.FindByNameAsync(req.Username) is not null)
                return Results.Conflict(new { message = "Username already taken." });

            // Migration invité → compte complet
            user.UserName = req.Username;
            user.Email = req.Email;
            user.IsGuest = false;
            user.GuestToken = null; // Le guestToken n'est plus nécessaire

            var updateResult = await userManager.UpdateAsync(user);
            if (!updateResult.Succeeded)
                return Results.BadRequest(new { errors = updateResult.Errors.Select(e => e.Description) });

            var addPasswordResult = await userManager.AddPasswordAsync(user, req.Password);
            if (!addPasswordResult.Succeeded)
                return Results.BadRequest(new { errors = addPasswordResult.Errors.Select(e => e.Description) });

            var token = jwtService.GenerateToken(user);
            return Results.Ok(new AuthResponse(user.Id, user.UserName!, user.Email!, token, IsGuest: false));
        }).RequireAuthorization(); // Doit être authentifié en tant que guest

        return app;
    }
}

// ── Request / Response DTOs ───────────────────────────────────────────────────

record RegisterRequest(string Username, string Email, string Password);
record LoginRequest(string Email, string Password);
record MigrateRequest(Guid GuestToken, string Username, string Email, string Password);

record AuthResponse(string UserId, string Username, string Email, string Token, bool IsGuest);
record GuestAuthResponse(string UserId, string Token, Guid GuestToken);
