namespace HumanitarianApp.Core.Entities;

/// <summary>
/// Jeu de cartes pour le mini-jeu Memory.
/// Pool de sets (sans date fixe) — sélectionné par rotation basée sur le jour de l'année.
/// Les cartes (paires) sont stockées en JSONB.
/// </summary>
public class MemoryCardSet
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;       // Ex: "Crises humanitaires 2024"
    public List<MemoryCard> Cards { get; set; } = [];      // 8 paires = 16 cartes au total (grille 4x4)
}
