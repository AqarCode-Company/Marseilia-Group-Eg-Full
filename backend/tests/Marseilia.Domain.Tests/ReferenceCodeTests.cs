using Marseilia.Domain.Common.ValueObjects;
using Shouldly;

namespace Marseilia.Domain.Tests;

public sealed class ReferenceCodeTests
{
    [Theory]
    [InlineData("DL-1042")]
    [InlineData("dl-1042")]
    public void Create_WhenValid_KeepsUppercase(string raw)
    {
        var result = ReferenceCode.Create(raw);

        result.IsSuccess.ShouldBeTrue();
        result.Value.Value.ShouldBe("DL-1042");
    }

    [Theory]
    [InlineData("1042")]
    [InlineData("DL1042")]
    [InlineData("DL-")]
    [InlineData(null)]
    public void Create_WhenInvalid_IsRefused(string? raw)
    {
        ReferenceCode.Create(raw).IsFailure.ShouldBeTrue();
    }
}
