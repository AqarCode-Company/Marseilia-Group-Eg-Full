namespace Marseilia.Domain.Common;

/// <summary>
/// A failure a caller is expected to handle. Expected failures (not found, invalid
/// transition, conflict) never throw; they travel back as a <see cref="Result"/>.
/// The <see cref="Code"/> is the wire code the API puts in ProblemDetails.
/// </summary>
public sealed record Error(string Code, string Message, IReadOnlyDictionary<string, string[]>? FieldErrors = null)
{
    public static readonly Error None = new(string.Empty, string.Empty);

    public static Error NotFound(string message = "العنصر غير موجود") => new("not_found", message);

    public static Error Forbidden(string message = "مالكش صلاحية للعملية دي") => new("forbidden", message);

    public static Error Unauthenticated() => new("unauthenticated", "محتاج تسجيل دخول");

    public static Error Conflict(string code, string message) => new(code, message);

    public static Error InvalidTransition(string message) => new("invalid_transition", message);

    public static Error Duplicate(string message) => new("duplicate", message);

    public static Error Validation(string field, string message) =>
        new("validation_failed", message, new Dictionary<string, string[]> { [field] = [message] });
}
