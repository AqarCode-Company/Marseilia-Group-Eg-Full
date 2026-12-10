using Marseilia.Application.Features.Projects;
using Shouldly;

namespace Marseilia.Application.Tests;

/// <summary>
/// The catalogue card shows one line taken from the project's own description, so the cut has to
/// be predictable: the first sentence, and never a broken word when that sentence is long.
/// </summary>
public sealed class ProjectExcerptTests
{
    [Fact]
    public void The_excerpt_is_the_first_sentence()
    {
        ProjectExcerpt.FirstSentence("مشروع سكني على مساحة ٤٠ فدان. وفيه حمامات سباحة.")
            .ShouldBe("مشروع سكني على مساحة ٤٠ فدان.");
    }

    [Fact]
    public void A_question_still_ends_a_sentence()
    {
        ProjectExcerpt.FirstSentence("فين المشروع؟ في العلمين. قريب من الطريق.")
            .ShouldBe("فين المشروع؟");
    }

    [Fact]
    public void Text_without_a_full_stop_is_kept_whole()
    {
        ProjectExcerpt.FirstSentence("مرسيليا بوكيه عند الكيلو ٧٥ على الساحل الشمالي")
            .ShouldBe("مرسيليا بوكيه عند الكيلو ٧٥ على الساحل الشمالي");
    }

    [Fact]
    public void A_long_first_sentence_is_cut_at_a_word_and_marked()
    {
        var long_ = new string('a', 200) + " tail";
        var excerpt = ProjectExcerpt.FirstSentence(long_);

        excerpt.ShouldNotBeNull();
        excerpt!.Length.ShouldBeLessThanOrEqualTo(181);
        excerpt.ShouldEndWith("…");
        excerpt.ShouldNotContain("aa tail");
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void No_description_gives_no_excerpt(string? description)
    {
        ProjectExcerpt.FirstSentence(description).ShouldBeNull();
    }
}
