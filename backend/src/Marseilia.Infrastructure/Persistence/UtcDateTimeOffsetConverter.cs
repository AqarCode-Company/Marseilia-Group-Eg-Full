using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace Marseilia.Infrastructure.Persistence;

/// <summary>
/// SQL Server column is datetime2(3) in UTC, not datetimeoffset: the schema says every
/// timestamp ends in AtUtc, so the offset would only ever be zero and the column would
/// carry eight wasted bytes on every row.
/// </summary>
public sealed class UtcDateTimeOffsetConverter : ValueConverter<DateTimeOffset, DateTime>
{
    public UtcDateTimeOffsetConverter()
        : base(
            value => value.UtcDateTime,
            value => new DateTimeOffset(DateTime.SpecifyKind(value, DateTimeKind.Utc), TimeSpan.Zero))
    {
    }
}
