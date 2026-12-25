namespace HumanitarianApp.Core.Entities;

/// <summary>
/// Suivi de la progression quotidienne d'un utilisateur sur les 3 défis du jour.
/// Une ligne par utilisateur par jour — reset automatique le lendemain (nouvelle ligne).
/// </summary>
public class UserDailyProgress
{
    public int Id { get; set; }
    public string UserId { get; set; } = string.Empty;
    public DateOnly Date { get; set; }

    // Chaque défi ne peut être complété qu'une seule fois par jour
    public bool QuizCompleted { get; set; }
    public bool WordleCompleted { get; set; }
    public bool MemoryCompleted { get; set; }

    // Preuves de jeu tenues par le serveur : une contribution n'est créditée que
    // si la partie correspondante a réellement été jouée.
    public string[] WordleGuesses { get; set; } = [];     // tentatives du jour, dans l'ordre
    public DateTime? MemoryStartedAt { get; set; }        // distribution des cartes, remis à null au crédit

    // Nombre de contributions créditées aujourd'hui (plafond anti-abus)
    public int CreditsCount { get; set; }

    // Impact généré aujourd'hui (en centimes × 1000 = millicents, pour gérer les fractions de centimes)
    // Ex: une bannière AdMob ≈ 50 millicents = 0,05 centimes
    public int ImpactMillicents { get; set; }

    public AppUser User { get; set; } = null!;
}
