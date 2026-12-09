using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;
using Marseilia.Domain.Common.ValueObjects;
using Marseilia.Domain.Crm;

namespace Marseilia.Application.Features.Inquiries.CreateInquiry;

/// <summary>
/// The single most important write in the product: a visitor becomes a lead. It
/// stores consent with its wording version, is idempotent for ten minutes, and treats
/// a filled honeypot or an instant submit as a discarded inquiry with a 201, so a bot
/// cannot tell it was caught.
/// </summary>
public sealed class CreateInquiryHandler(
    IInquiryRepository inquiries,
    IPropertyRepository properties,
    IContactRepository contacts,
    ILeadRepository leads,
    IReferenceCodeGenerator referenceCodes,
    IIdempotencyStore idempotency,
    IReferenceDataRepository referenceData,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser) : IUseCaseHandler<CreateInquiryRequest, CreateInquiryResponse>
{
    private const string ExpectedResponseAr = "هنكلمك خلال ساعة في مواعيد العمل";
    private static readonly TimeSpan IdempotencyWindow = TimeSpan.FromMinutes(10);
    private static readonly TimeSpan MinimumFormTime = TimeSpan.FromSeconds(3);

    public async Task<Result<CreateInquiryResponse>> HandleAsync(
        CreateInquiryRequest request,
        CancellationToken cancellationToken)
    {
        var now = clock.UtcNow;

        if (!string.IsNullOrEmpty(request.IdempotencyKey))
        {
            var cached = await idempotency.GetAsync<CreateInquiryResponse>(
                CacheKey(request.IdempotencyKey), cancellationToken);
            if (cached is not null)
            {
                return Result<CreateInquiryResponse>.Success(cached with { IsDuplicate = true });
            }
        }

        var phone = PhoneNumber.Create(request.Phone);
        if (phone.IsFailure)
        {
            return Result<CreateInquiryResponse>.Failure(phone.Error);
        }

        var kind = ParseKind(request.Kind);

        long? propertyId = null;
        if (!string.IsNullOrWhiteSpace(request.PropertyReference))
        {
            var property = await properties.GetBySlugOrReferenceAsync(
                request.PropertyReference.Trim(), cancellationToken);
            if (property is null)
            {
                return Result<CreateInquiryResponse>.Failure(
                    Error.Validation("propertyReference", "العقار غير موجود"));
            }

            propertyId = property.Id;
        }

        var isBot = !string.IsNullOrEmpty(request.Honeypot) ||
                    (request.FormRenderedAt is not null && now - request.FormRenderedAt.Value < MinimumFormTime);

        var sourceId = await referenceData.GetLeadSourceIdAsync(request.Source, cancellationToken);
        var inquiryReference = await referenceCodes.NextInquiryReferenceAsync(cancellationToken);

        var inquiryResult = Inquiry.Create(
            inquiryReference,
            kind,
            request.Consent,
            request.ConsentVersion,
            now,
            propertyId,
            projectId: null,
            request.FullName,
            request.Phone,
            phone.Value.E164,
            request.Email,
            request.Message,
            request.BudgetMin,
            request.BudgetMax,
            request.BedroomsWanted,
            sourceId,
            request.SourceDetail,
            userAgentHash: null,
            currentUser.IpHash);

        if (inquiryResult.IsFailure)
        {
            return Result<CreateInquiryResponse>.Failure(inquiryResult.Error);
        }

        var inquiry = inquiryResult.Value;

        if (isBot)
        {
            inquiry.MarkAs(InquiryStatus.Discarded);
            await inquiries.AddAsync(inquiry, cancellationToken);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return Result<CreateInquiryResponse>.Success(new CreateInquiryResponse(
                inquiry.PublicReference, null, ExpectedResponseAr, IsDuplicate: false));
        }

        var contact = await contacts.FindByPhoneAsync(phone.Value.E164, cancellationToken);
        if (contact is null)
        {
            contact = Contact.Create(
                request.FullName ?? phone.Value.ToLocalDisplay(),
                request.Phone,
                phone.Value,
                request.Email,
                now,
                byUserId: null,
                consentAtUtc: now,
                consentVersion: request.ConsentVersion);
            await contacts.AddAsync(contact, cancellationToken);
        }
        else
        {
            contact.RecordConsent(now, request.ConsentVersion);
        }

        var lead = Lead.Create(
            contact.Id,
            IntentFor(kind),
            sourceId,
            request.SourceDetail,
            now,
            byUserId: null,
            propertyId);
        lead.AttachContact(contact);

        lead.SetRequirements(
            request.BudgetMin,
            request.BudgetMax,
            request.BedroomsWanted,
            areaMinSqm: null,
            preferredLocationIds: null,
            timeline: null,
            requirements: request.Message);

        await leads.AddAsync(lead, cancellationToken);
        await inquiries.AddAsync(inquiry, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        inquiry.LinkToLead(lead.Id);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        var response = new CreateInquiryResponse(
            inquiry.PublicReference,
            $"L-{lead.Id:D6}",
            ExpectedResponseAr,
            IsDuplicate: false);

        if (!string.IsNullOrEmpty(request.IdempotencyKey))
        {
            await idempotency.SetAsync(CacheKey(request.IdempotencyKey), response, IdempotencyWindow, cancellationToken);
        }

        return Result<CreateInquiryResponse>.Success(response);
    }

    private static string CacheKey(string key) => $"inquiry-idempotency:{key}";

    private static InquiryKind ParseKind(string kind) => kind switch
    {
        "buyer_request" => InquiryKind.BuyerRequest,
        "owner_request" => InquiryKind.OwnerRequest,
        "contact_message" => InquiryKind.ContactMessage,
        "whatsapp_click" => InquiryKind.WhatsAppClick,
        _ => InquiryKind.PropertyEnquiry,
    };

    private static LeadIntent IntentFor(InquiryKind kind) =>
        kind == InquiryKind.OwnerRequest ? LeadIntent.Sell : LeadIntent.Buy;
}
