using Microsoft.AspNetCore.Identity;

namespace HumanitarianApp.Core.Entities;

public class AppUser : IdentityUser
{
    public bool IsGuest { get; set; }
    public Guid? GuestToken { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public UserPreference? Preference { get; set; }
    public Streak? Streak { get; set; }
    public ICollection<QuizSession> QuizSessions { get; set; } = [];
    public ICollection<Contribution> Contributions { get; set; } = [];
    public ICollection<UserDailyProgress> DailyProgresses { get; set; } = [];
}