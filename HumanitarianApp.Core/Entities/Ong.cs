namespace HumanitarianApp.Core.Entities;

public class Ong
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string ShortName { get; set; } = string.Empty;
    public string? LogoUrl { get; set; }
    public string? Description { get; set; }
    public string? Website { get; set; }
    public string? DonationUrl { get; set; }

    // ── Métaphore d'impact (une par ONG, partagée par toutes ses Causes) ──────
    // Rend l'impact concret et viscéral façon FreeRice.
    // MSF → 💊 comprimés, UNICEF → 💧 ml d'eau, CICR → ✉️ lettres,
    // PAM → 🌾 grains de riz, HCR → 🏕️ m² d'abri.
    // Valeurs par défaut = eau (la plus universelle tant qu'aucune ONG n'est choisie).
    public string MetaphorType { get; set; } = "water";
    public string MetaphorLabelSingular { get; set; } = "ml d'eau";
    public string MetaphorLabelPlural { get; set; } = "ml d'eau";

    // Nombre d'unités générées par millicent (1/1000 de centime).
    // Ex: 0.5 → 1 € de pub = 50 000 unités affichées.
    public double UnitsPerMillicent { get; set; } = 0.2;

    public ICollection<Cause> Causes { get; set; } = [];
    public ICollection<Contribution> Contributions { get; set; } = [];
}
