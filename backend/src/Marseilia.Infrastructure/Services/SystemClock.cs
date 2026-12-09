using Marseilia.Application.Common.Ports;

namespace Marseilia.Infrastructure.Services;

public sealed class SystemClock : IClock
{
    private static readonly TimeZoneInfo Cairo = ResolveCairo();

    public DateTimeOffset UtcNow => DateTimeOffset.UtcNow;

    public TimeZoneInfo BusinessTimeZone => Cairo;

    private static TimeZoneInfo ResolveCairo()
    {
        foreach (var id in new[] { "Africa/Cairo", "Egypt Standard Time" })
        {
            try
            {
                return TimeZoneInfo.FindSystemTimeZoneById(id);
            }
            catch (TimeZoneNotFoundException)
            {
                continue;
            }
        }

        return TimeZoneInfo.Utc;
    }
}
