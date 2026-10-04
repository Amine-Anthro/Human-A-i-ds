namespace HumanitarianApp.Core.Entities;

public class Question
{
    public int Id { get; set; }
    public int ThemeId { get; set; }
    public string Text { get; set; } = string.Empty;
    public List<Answer> Answers { get; set; } = [];
    public string Explanation { get; set; } = string.Empty;
    public int Difficulty { get; set; } = 1; // 1 = Facile, 2 = Moyen, 3 = Difficile

    public QuizTheme Theme { get; set; } = null!;
}