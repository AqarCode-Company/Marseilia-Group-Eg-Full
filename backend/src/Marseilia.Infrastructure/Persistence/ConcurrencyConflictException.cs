namespace Marseilia.Infrastructure.Persistence;

/// <summary>
/// A rowversion mismatch. The API maps this to 409 concurrency_conflict rather than
/// letting the last writer win silently.
/// </summary>
public sealed class ConcurrencyConflictException(string message, Exception? inner = null)
    : Exception(message, inner);
