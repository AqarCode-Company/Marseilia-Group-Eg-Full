namespace Marseilia.Domain.Common;

/// <summary>
/// Thrown only for a broken invariant, never for an expected refusal. An expected
/// refusal returns a failed <see cref="Result"/>; this exception means a bug.
/// </summary>
public sealed class DomainException(string message) : Exception(message);
