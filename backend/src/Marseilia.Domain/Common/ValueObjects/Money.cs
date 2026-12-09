namespace Marseilia.Domain.Common.ValueObjects;

/// <summary>
/// An amount with an explicit currency. Never a float, never a bare number: the
/// office quotes in EGP and a second currency would otherwise be a bug waiting.
/// </summary>
public readonly record struct Money(decimal Amount, string Currency)
{
    public static Money Egp(decimal amount) => new(amount, "EGP");

    public static Money Zero => Egp(0m);

    public bool IsPositive => Amount > 0m;

    public override string ToString() => $"{Amount:0.##} {Currency}";
}
