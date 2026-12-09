namespace Marseilia.Application.Common.Ports;

/// <summary>
/// Normalises Arabic for search: alef forms to ا, ى to ي, ة to ه, and strips
/// diacritics and tatweel. The same function runs on write and on query, so the
/// stored SearchText and the searched text agree.
/// </summary>
public interface IArabicNormalizer
{
    string Normalize(string? text);
}
