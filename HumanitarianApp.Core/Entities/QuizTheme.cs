namespace HumanitarianApp.Core.Entities;

public class QuizTheme
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Icon { get; set; }

    public ICollection<Question> Questions { get; set; } = [];
}