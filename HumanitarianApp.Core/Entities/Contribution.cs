namespace HumanitarianApp.Core.Entities;

public class Contribution
{
    public int Id { get; set; }

    // Null quand le compte a été supprimé : la contribution reste attribuée à l'ONG,
    // mais n'est plus reliée à une personne (droit à l'effacement).
    public string? UserId { get; set; }
    public int OngId { get; set; }

    // Type de pub qui a généré cette contribution
    // "banner" | "rewarded_video"
    public string AdType { get; set; } = string.Empty;

    // Montant en millicents (1/1000 de centime) pour gérer les fractions AdMob
    // Ex: bannière ≈ 50 millicents = 0,05 centimes
    //     rewarded video ≈ 500 millicents = 0,5 centimes
    public int AmountMillicents { get; set; }

    public DateOnly Date { get; set; }

    // true tant que la pub n'a pas été confirmée par la régie (AdMob n'est pas encore branché).
    // Ces lignes ne sont PAS de l'argent réel : elles sont exclues des chiffres publics.
    // Le futur callback AdMob SSV (server-side verification) sera le seul à écrire false.
    public bool IsSimulated { get; set; } = true;

    public AppUser? User { get; set; }
    public Ong Ong { get; set; } = null!;
}
