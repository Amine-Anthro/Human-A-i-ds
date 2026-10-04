namespace HumanitarianApp.Core.Entities;

public class UserPreference
{
    public int Id { get; set; }
    public string UserId { get; set; } = string.Empty;
    public int[] ThemeIds { get; set; } = [];
    public int? CauseId { get; set; }

    public AppUser User { get; set; } = null!;
    public Cause? Cause { get; set; }
}