using System.Text;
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
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")!;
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
    options.Password.RequiredLength = 6;
    options.User.RequireUniqueEmail = true;
})
.AddEntityFrameworkStores<AppDbContext>()
.AddDefaultTokenProviders();

// ─────────────────────────────────────────────
// JWT AUTHENTICATION
// Le token est vérifié à chaque requête avec [Authorize] ou RequireAuthorization()
// ─────────────────────────────────────────────
var jwtSecret = builder.Configuration["Jwt:Secret"]!;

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
    });

builder.Services.AddAuthorization();

// ─────────────────────────────────────────────
// SERVICES APPLICATIFS
// ─────────────────────────────────────────────
builder.Services.AddScoped<JwtService>();

// ─────────────────────────────────────────────
// CORS — Autoriser le site web React (dev + prod)
// ─────────────────────────────────────────────
builder.Services.AddCors(options =>
{
    options.AddPolicy("WebApp", policy =>
    {
        policy
            .WithOrigins(
                "http://localhost:3000",        // `npx serve` (preview HTML statique)
                "http://localhost:5173",        // Dev Vite local
                "http://localhost:5500",        // Live Server (VS Code)
                "http://localhost:8082",        // Dev Expo Web preview
                "http://127.0.0.1:3000",        // Variantes 127.0.0.1 — certains setups
                "http://127.0.0.1:5500",        //   utilisent l'IP au lieu du hostname
                "https://human-aids.org"        // Prod (à adapter quand le domaine sera réservé)
            )
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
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

app.UseCors("WebApp");
app.UseAuthentication();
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
