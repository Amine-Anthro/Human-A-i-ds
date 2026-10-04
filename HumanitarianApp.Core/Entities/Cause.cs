namespace HumanitarianApp.Core.Entities;

// Une Cause = déclinaison géographique/crise sous une ONG.
// Ex: MSF → "Soudan — urgence médicale", "Gaza — urgence médicale"
// La métaphore d'impact vit sur l'ONG parente (une par ONG).
public class Cause
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsActive { get; set; }
    public int OngId { get; set; }

    public Ong Ong { get; set; } = null!;
    public ICollection<UserPreference> UserPreferences { get; set; } = [];
}
