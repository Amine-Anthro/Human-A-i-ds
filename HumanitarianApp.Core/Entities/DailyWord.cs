namespace HumanitarianApp.Core.Entities;

/// <summary>
/// Mot du jour pour le mini-jeu Wordle.
/// Pool de mots (sans date fixe) — le back sélectionne par rotation basée sur le jour de l'année.
/// Mots thématisés autour du vocabulaire humanitaire / géographique (5 lettres).
/// </summary>
public class DailyWord
{
    public int Id { get; set; }
    public string Word { get; set; } = string.Empty;   // 5 lettres, majuscules
    public string? Hint { get; set; }                   // Indice optionnel affiché si l'utilisateur échoue
}
