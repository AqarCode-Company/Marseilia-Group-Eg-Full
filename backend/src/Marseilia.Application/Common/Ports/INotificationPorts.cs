namespace Marseilia.Application.Common.Ports;

public interface IEmailSender
{
    Task SendAsync(string toAddress, string subject, string htmlBody, CancellationToken cancellationToken);
}

/// <summary>
/// WhatsApp in v1 is a click-to-chat link, not an API: the office answers on the
/// phone it already holds. Phase 5 swaps in a Cloud API implementation.
/// </summary>
public interface IWhatsAppChannel
{
    string? BuildClickToChatUrl(string? phoneE164, string message);
}
