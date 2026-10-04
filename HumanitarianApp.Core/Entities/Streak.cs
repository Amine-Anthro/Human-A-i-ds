namespace HumanitarianApp.Core.Entities;

public class Streak
{
    public int Id { get; set; }
    public string UserId { get; set; } = string.Empty;
    public int CurrentStreak { get; set; }
    public int LongestStreak { get; set; }
    public DateOnly? LastCheckIn { get; set; }

    public AppUser User { get; set; } = null!;
}