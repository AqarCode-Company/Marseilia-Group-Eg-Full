namespace Marseilia.Application.Common.Ports;

/// <summary>
/// The only source of time. Egypt reinstated daylight saving, so local-time logic in
/// a handler is a bug factory: everything here is UTC, and the presentation layer
/// converts to Africa/Cairo.
/// </summary>
public interface IClock
{
    DateTimeOffset UtcNow { get; }

    TimeZoneInfo BusinessTimeZone { get; }
}
