namespace HumanitarianApp.Core.Entities;

public class QuizSession
{
    public int Id { get; set; }
    public string UserId { get; set; } = string.Empty;
    public int Score { get; set; }
    public int TotalQuestions { get; set; }
    public DateOnly Date { get; set; }
    public int[] QuestionIds { get; set; } = [];
    public bool IsCompleted { get; set; }
    public DateTime? CompletedAt { get; set; }

    // Une session terminée ne peut générer qu'une seule contribution
    public bool IsCredited { get; set; }

    public AppUser User { get; set; } = null!;
}