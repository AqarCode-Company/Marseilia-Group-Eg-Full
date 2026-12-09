using Marseilia.Application.Common.Ports;
using Microsoft.Extensions.Logging;

namespace Marseilia.Infrastructure.Services;

/// <summary>
/// v1 sends nothing: password resets and the daily digest are wired but the SMTP
/// transport is chosen at deploy time. The log line is the development transport.
/// </summary>
public sealed class LoggingEmailSender(ILogger<LoggingEmailSender> logger) : IEmailSender
{
    public Task SendAsync(string toAddress, string subject, string htmlBody, CancellationToken cancellationToken)
    {
        logger.LogInformation("Email queued to {Recipient} with subject {Subject}", Mask(toAddress), subject);
        return Task.CompletedTask;
    }

    private static string Mask(string email)
    {
        var at = email.IndexOf('@', StringComparison.Ordinal);
        return at <= 1 ? "***" : $"{email[0]}***{email[at..]}";
    }
}
