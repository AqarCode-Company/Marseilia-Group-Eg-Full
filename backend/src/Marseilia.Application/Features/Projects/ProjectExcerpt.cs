namespace Marseilia.Application.Features.Projects;

/// <summary>
/// The line a catalogue card shows under a project's name. It is the first sentence of the
/// project's own description, in each language, cut at a word boundary: the card has room for one
/// line, and the text is the office's, not a summary written for the card.
/// </summary>
public static class ProjectExcerpt
{
    /// <summary>Roughly two card lines' worth of text, so a long first sentence still ends in words.</summary>
    private const int MaxLength = 180;

    private static readonly char[] SentenceEnds = ['.', '!', '?', '؟', '۔'];

    public static string? FirstSentence(string? description)
    {
        if (string.IsNullOrWhiteSpace(description))
        {
            return null;
        }

        var text = description.Trim();
        var end = text.IndexOfAny(SentenceEnds);
        var sentence = end >= 0 ? text[..(end + 1)] : text;
        if (sentence.Length <= MaxLength)
        {
            return sentence;
        }

        var cut = sentence.LastIndexOf(' ', MaxLength - 1);
        var kept = cut > 40 ? sentence[..cut] : sentence[..MaxLength];
        return kept.TrimEnd(' ', ',', '،') + "…";
    }
}
