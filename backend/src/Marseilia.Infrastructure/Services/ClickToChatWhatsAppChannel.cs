using Marseilia.Application.Common.Ports;

namespace Marseilia.Infrastructure.Services;

/// <summary>
/// WhatsApp as a first-class channel from day one, without an API: a click-to-chat
/// link that carries the reference code, so the agent opens the conversation with
/// context instead of "مهتم بالعقار".
/// </summary>
public sealed class ClickToChatWhatsAppChannel : IWhatsAppChannel
{
    public string? BuildClickToChatUrl(string? phoneE164, string message)
    {
        if (string.IsNullOrWhiteSpace(phoneE164))
        {
            return null;
        }

        var digits = new string(phoneE164.Where(char.IsDigit).ToArray());
        var text = Uri.EscapeDataString(message);
        return $"https://wa.me/{digits}?text={text}";
    }
}
