using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using HumanitarianApp.Core.Entities;
using Microsoft.IdentityModel.Tokens;

namespace HumanitarianApp.API.Services;

/// <summary>
/// Génère les tokens JWT pour l'authentification.
/// La durée de vie et la clé secrète viennent de appsettings.json (section "Jwt").
/// </summary>
public class JwtService
{
    private readonly IConfiguration _config;

    public JwtService(IConfiguration config)
    {
        _config = config;
    }

    public string GenerateToken(AppUser user)
    {
        // Clé symétrique HMAC-SHA256 à partir du secret en config
        var secret = _config["Jwt:Secret"]!;
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        // Claims embarqués dans le token (lisibles côté mobile sans appel API)
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id),           // ID de l'utilisateur
            new(JwtRegisteredClaimNames.Email, user.Email ?? string.Empty),
            new("isGuest", user.IsGuest.ToString().ToLower()),   // true si compte invité
        };

        // Le guestToken permet la migration invité → compte complet
        if (user.GuestToken.HasValue)
            claims.Add(new Claim("guestToken", user.GuestToken.Value.ToString()));

        var expiresDays = int.Parse(_config["Jwt:ExpiresInDays"] ?? "30");

        var token = new JwtSecurityToken(
            issuer: _config["Jwt:Issuer"],
            audience: _config["Jwt:Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddDays(expiresDays),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
