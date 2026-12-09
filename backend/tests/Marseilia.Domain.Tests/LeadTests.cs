using Marseilia.Domain.Crm;
using Shouldly;

namespace Marseilia.Domain.Tests;

/// <summary>
/// The stage rules the office argued for: no lost lead without a reason, no offer
/// without a specific unit, and a closed lead cannot silently reopen.
/// </summary>
public sealed class LeadTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 9, 9, 30, 0, TimeSpan.Zero);

    [Fact]
    public void ChangeStage_WhenOfferWithoutProperty_IsRefused()
    {
        var lead = NewLead();

        var result = lead.ChangeStage(LeadStage.Offer, null, null, Now, 1);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("invalid_transition");
        lead.Stage.ShouldBe(LeadStage.New);
    }

    [Fact]
    public void ChangeStage_WhenLostWithoutReason_ReturnsValidationError()
    {
        var lead = NewLead();

        var result = lead.ChangeStage(LeadStage.Lost, null, null, Now, 1);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("validation_failed");
    }

    [Fact]
    public void ChangeStage_WhenWon_SetsClosedAtAndClearsLostReason()
    {
        var lead = NewLead(propertyId: 42);

        var result = lead.ChangeStage(LeadStage.Won, LostReason.Other, null, Now, 1);

        result.IsSuccess.ShouldBeTrue();
        lead.Stage.ShouldBe(LeadStage.Won);
        lead.ClosedAtUtc.ShouldBe(Now);
        lead.LostReasonCode.ShouldBeNull();
    }

    [Fact]
    public void ChangeStage_WhenAlreadyClosed_IsRefused()
    {
        var lead = NewLead();
        lead.ChangeStage(LeadStage.Lost, LostReason.NoResponse, null, Now, 1).IsSuccess.ShouldBeTrue();

        var result = lead.ChangeStage(LeadStage.Contacted, null, null, Now, 1);

        result.IsFailure.ShouldBeTrue();
    }

    [Fact]
    public void ChangeStage_WhenSameStage_IsRefused()
    {
        var lead = NewLead();

        var result = lead.ChangeStage(LeadStage.New, null, null, Now, 1);

        result.IsFailure.ShouldBeTrue();
    }

    private static Lead NewLead(long? propertyId = null) =>
        Lead.Create(contactId: 1, LeadIntent.Buy, sourceId: 1, "website_form", Now, byUserId: 1, propertyId);
}
