using Microsoft.AspNetCore.Identity;

namespace HumanitarianApp.API.Services;

/// <summary>
/// Messages d'erreur Identity en français — affichés tels quels dans l'app.
/// </summary>
public class FrenchIdentityErrorDescriber : IdentityErrorDescriber
{
    private static IdentityError Error(string code, string description) =>
        new() { Code = code, Description = description };

    public override IdentityError DefaultError() =>
        Error(nameof(DefaultError), "Une erreur est survenue.");

    public override IdentityError InvalidUserName(string? userName) =>
        Error(nameof(InvalidUserName), "Le nom d'utilisateur ne peut contenir que des lettres sans accent, des chiffres et . _ - @ +");

    public override IdentityError InvalidEmail(string? email) =>
        Error(nameof(InvalidEmail), "Cette adresse email n'est pas valide.");

    public override IdentityError DuplicateUserName(string userName) =>
        Error(nameof(DuplicateUserName), "Ce nom d'utilisateur est déjà pris.");

    public override IdentityError DuplicateEmail(string email) =>
        Error(nameof(DuplicateEmail), "Cette adresse email est déjà utilisée.");

    public override IdentityError PasswordTooShort(int length) =>
        Error(nameof(PasswordTooShort), $"Le mot de passe doit contenir au moins {length} caractères.");

    public override IdentityError PasswordRequiresDigit() =>
        Error(nameof(PasswordRequiresDigit), "Le mot de passe doit contenir au moins un chiffre.");

    public override IdentityError PasswordRequiresLower() =>
        Error(nameof(PasswordRequiresLower), "Le mot de passe doit contenir au moins une minuscule.");
}
