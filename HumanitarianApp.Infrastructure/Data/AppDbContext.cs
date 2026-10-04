using HumanitarianApp.Core.Entities;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace HumanitarianApp.Infrastructure.Data;

public class AppDbContext : IdentityDbContext<AppUser>
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<UserPreference> UserPreferences => Set<UserPreference>();
    public DbSet<Streak> Streaks => Set<Streak>();
    public DbSet<QuizTheme> QuizThemes => Set<QuizTheme>();
    public DbSet<Question> Questions => Set<Question>();
    public DbSet<QuizSession> QuizSessions => Set<QuizSession>();
    public DbSet<Ong> Ongs => Set<Ong>();
    public DbSet<Cause> Causes => Set<Cause>();
    public DbSet<Contribution> Contributions => Set<Contribution>();

    // ── Nouveaux DbSets (mini-jeux + impact) ──────────────────────────────────
    public DbSet<DailyWord> DailyWords => Set<DailyWord>();
    public DbSet<MemoryCardSet> MemoryCardSets => Set<MemoryCardSet>();
    public DbSet<UserDailyProgress> UserDailyProgresses => Set<UserDailyProgress>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        // Answers stockées en JSONB PostgreSQL
        builder.Entity<Question>()
            .Property(q => q.Answers)
            .HasColumnType("jsonb");

        // QuestionIds stocké en tableau natif PostgreSQL (int[])
        builder.Entity<QuizSession>()
            .Property(s => s.QuestionIds)
            .HasColumnType("integer[]");

        // ThemeIds stocké en tableau natif PostgreSQL (int[])
        builder.Entity<UserPreference>()
            .Property(p => p.ThemeIds)
            .HasColumnType("integer[]");

        // Cards du Memory stockées en JSONB (liste de paires label/emoji)
        builder.Entity<MemoryCardSet>()
            .Property(m => m.Cards)
            .HasColumnType("jsonb");

        // Relations 1-to-1 User <-> Preference et User <-> Streak
        builder.Entity<UserPreference>()
            .HasOne(up => up.User)
            .WithOne(u => u.Preference)
            .HasForeignKey<UserPreference>(up => up.UserId);

        builder.Entity<Streak>()
            .HasOne(s => s.User)
            .WithOne(u => u.Streak)
            .HasForeignKey<Streak>(s => s.UserId);

        // Index unique sur UserDailyProgress (UserId + Date) — une seule ligne par user par jour
        builder.Entity<UserDailyProgress>()
            .HasIndex(p => new { p.UserId, p.Date })
            .IsUnique();
    }
}
