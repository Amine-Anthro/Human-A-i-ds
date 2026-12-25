using System.Security.Claims;
using System.Text;
using System.Threading.RateLimiting;
using HumanitarianApp.API.Endpoints;
using HumanitarianApp.API.Services;
using HumanitarianApp.Core.Entities;
using HumanitarianApp.Infrastructure.Data;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Npgsql;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

// ─────────────────────────────────────────────
// BASE DE DONNÉES — PostgreSQL via EF Core
// EnableDynamicJson permet à Npgsql de désérialiser les POCOs (Question.Answers,
// MemoryCardSet.Cards) stockés en jsonb sans configuration par colonne.
// ─────────────────────────────────────────────
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
if (string.IsNullOrWhiteSpace(connectionString))
    throw new InvalidOperationException(
        "ConnectionStrings:DefaultConnection manquante. En local, copier appsettings.Development.example.json " +
        "en appsettings.Development.json ; en production, définir ConnectionStrings__DefaultConnection.");

var dataSourceBuilder = new NpgsqlDataSourceBuilder(connectionString);
dataSourceBuilder.EnableDynamicJson();
var dataSource = dataSourceBuilder.Build();

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(dataSource));

// ─────────────────────────────────────────────
// IDENTITY — Gestion des utilisateurs + hash passwords
// AppUser étend IdentityUser (Id, Email, PasswordHash, etc.)
// ─────────────────────────────────────────────
builder.Services.AddIdentityCore<AppUser>(options =>
{
    // Règles mot de passe assouplies pour l'UX mobile
    options.Password.RequireNonAlphanumeric = false;
    options.Password.RequireUppercase = false;
    options.Password.RequiredLength = 8;
    options.User.RequireUniqueEmail = true;

    // Anti force brute : le compte se bloque 5 minutes après 10 échecs
    options.Lockout.MaxFailedAccessAttempts = 10;
    options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(5);
})
.AddEntityFrameworkStores<AppDbContext>()
.AddErrorDescriber<FrenchIdentityErrorDescriber>()
.AddDefaultTokenProviders();

// ─────────────────────────────────────────────
// JWT AUTHENTICATION
// Le token est vérifié à chaque requête avec [Authorize] ou RequireAuthorization()
// ─────────────────────────────────────────────
var jwtSecret = builder.Configuration["Jwt:Secret"] ?? string.Empty;

// Ces valeurs sont (ou ont été) publiées dans le dépôt : n'importe qui pourrait s'en
// servir pour fabriquer un token au nom d'un autre utilisateur.
string[] publicSecrets =
[
    "CHANGE_ME_IN_PRODUCTION_USE_ENV_VAR_MIN_32_CHARS!!",
    "dev_secret_key_only_local_min_32_chars!!",
];
if (Encoding.UTF8.GetByteCount(jwtSecret) < 32)
    throw new InvalidOperationException("Jwt:Secret absent ou trop court (32 caractères minimum). En production, définir Jwt__Secret.");
if (!builder.Environment.IsDevelopment() && publicSecrets.Contains(jwtSecret))
    throw new InvalidOperationException("Jwt:Secret est une valeur d'exemple publique. Générer un secret propre à la production.");

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
            ValidateIssuer = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidateAudience = true,
            ValidAudience = builder.Configuration["Jwt:Audience"],
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero, // Pas de tolérance sur l'expiration
        };

        // Un JWT reste valide 30 jours : on vérifie que le compte existe toujours et que
        // le mot de passe n'a pas changé depuis l'émission du token.
        options.Events = new JwtBearerEvents
        {
            OnTokenValidated = async context =>
            {
                var userId = context.Principal?.FindFirstValue(ClaimTypes.NameIdentifier)
                          ?? context.Principal?.FindFirstValue("sub");
                var db = context.HttpContext.RequestServices.GetRequiredService<AppDbContext>();
                var account = await db.Users
                    .Where(u => u.Id == userId)
                    .Select(u => new { u.SecurityStamp })
                    .FirstOrDefaultAsync(context.HttpContext.RequestAborted);

                // Les tokens émis avant l'ajout de l'empreinte n'ont pas ce claim : on les accepte
                // jusqu'à leur expiration, sinon les invités perdraient leur progression.
                var stamp = context.Principal?.FindFirstValue(JwtService.SecurityStampClaim);
                if (account is null || (stamp is not null && stamp != account.SecurityStamp))
                    context.Fail("Compte supprimé ou token révoqué.");
            },
        };
    });

builder.Services.AddAuthorization();

// ─────────────────────────────────────────────
// SERVICES APPLICATIFS
// ─────────────────────────────────────────────
builder.Services.AddScoped<JwtService>();

// ─────────────────────────────────────────────
// CORS — Origines locales en Development uniquement, sinon section "Cors:Origins"
// ─────────────────────────────────────────────
string[] corsOrigins = builder.Environment.IsDevelopment()
    ?
    [
        "http://localhost:3000",        // `npx serve` (preview HTML statique)
        "http://localhost:5173",        // Dev Vite local
        "http://localhost:5500",        // Live Server (VS Code)
        "http://localhost:8081",        // Expo Web (port par défaut)
        "http://localhost:8082",        // Expo Web (port alternatif)
        "http://127.0.0.1:3000",        // Variantes 127.0.0.1 — certains setups
        "http://127.0.0.1:5500",        //   utilisent l'IP au lieu du hostname
    ]
    : builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? [];

builder.Services.AddCors(options =>
{
    options.AddPolicy("WebApp", policy =>
        policy.WithOrigins(corsOrigins).AllowAnyHeader().AllowAnyMethod());
});

// ─────────────────────────────────────────────
// LIMITATION DE DÉBIT — force brute, création de comptes en masse, scripts
// ─────────────────────────────────────────────
var authPerMinute = builder.Configuration.GetValue("RateLimiting:AuthPerMinute", 20);
var globalPerMinute = builder.Configuration.GetValue("RateLimiting:GlobalPerMinute", 240);

builder.Services.AddRateLimiter(options =>
{
    static string ClientIp(HttpContext ctx) => ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown";
    static FixedWindowRateLimiterOptions PerMinute(int permits) =>
        new() { PermitLimit = permits, Window = TimeSpan.FromMinutes(1) };

    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(ctx =>
        RateLimitPartition.GetFixedWindowLimiter(
            ctx.GetUserId() is { } userId ? $"user:{userId}" : $"ip:{ClientIp(ctx)}",
            _ => PerMinute(globalPerMinute)));
    options.AddPolicy("auth", ctx =>
        RateLimitPartition.GetFixedWindowLimiter(ClientIp(ctx), _ => PerMinute(authPerMinute)));
    options.OnRejected = async (context, ct) =>
        await context.HttpContext.Response.WriteAsJsonAsync(
            new { message = "Trop de requêtes. Réessaie dans une minute." }, ct);
});

// ─────────────────────────────────────────────
// OPENAPI — Documentation interactive via Scalar
// Accessible en dev sur : /scalar/v1
// ─────────────────────────────────────────────
builder.Services.AddOpenApi();

var app = builder.Build();

// ─────────────────────────────────────────────
// PIPELINE HTTP
// ─────────────────────────────────────────────
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference(); // Interface Swagger-like sur /scalar/v1
}
else
{
    // Aucun détail technique renvoyé au client en production
    app.UseExceptionHandler(handler => handler.Run(ctx =>
        ctx.Response.WriteAsJsonAsync(new { message = "Une erreur est survenue. Réessaie plus tard." })));
    app.UseHsts();
}

app.UseCors("WebApp");
app.UseAuthentication();
app.UseRateLimiter(); // Après l'authentification, pour limiter par utilisateur
app.UseAuthorization();

// ─────────────────────────────────────────────
// ENDPOINTS — Organisés par domaine fonctionnel
// Chaque méthode Map* est définie dans son fichier Endpoints/
// ─────────────────────────────────────────────
app.MapAuthEndpoints();
app.MapPreferenceEndpoints();
app.MapQuizEndpoints();
app.MapStreakEndpoints();
app.MapOngEndpoints();
app.MapDailyChallengeEndpoints();
app.MapImpactEndpoints();
app.MapPublicStatsEndpoints();

app.Run();
