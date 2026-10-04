namespace HumanitarianApp.Core.Entities;

/// <summary>
/// Une paire de cartes pour le mini-jeu Memory.
/// Chaque paire est identifiée par un label + un emoji/icône.
/// Le front duplique la paire pour créer les 2 cartes à retrouver.
/// </summary>
public class MemoryCard
{
    public string Label { get; set; } = string.Empty;
    public string Emoji { get; set; } = string.Empty;
}
