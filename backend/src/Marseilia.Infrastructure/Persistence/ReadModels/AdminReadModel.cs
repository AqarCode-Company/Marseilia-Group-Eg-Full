using Marseilia.Application.Common.Models;
using Marseilia.Application.Common.Ports;
using Marseilia.Application.Features.Admin;
using Marseilia.Application.Features.Crm;
using Marseilia.Domain.Crm;
using Marseilia.Domain.Properties;
using Microsoft.EntityFrameworkCore;

namespace Marseilia.Infrastructure.Persistence.ReadModels;

/// <summary>
/// Every dashboard query in one place. Projections only: the screens never pull an entity
/// graph into memory to render a table, and the sort keys are whitelisted in the query
/// object before they reach here.
/// </summary>
public sealed class AdminReadModel(MarseiliaDbContext db, IMediaStorage storage) : IAdminReadModel
{
    public async Task<PagedResult<AdminPropertyListItem>> ListPropertiesAsync(
        AdminPropertyListQuery query,
        CancellationToken cancellationToken)
    {
        var source = db.Properties.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(query.Status))
        {
            var status = PropertyEnumCodes.StatusFromCode(query.Status);
            source = source.Where(p => p.Status == status);
        }

        if (!string.IsNullOrWhiteSpace(query.ListingType))
        {
            var listing = PropertyEnumCodes.ListingTypeFromCode(query.ListingType);
            source = source.Where(p => p.ListingType == listing);
        }

        if (query.LocationId is { } locationId)
        {
            source = source.Where(p => p.LocationId == locationId);
        }

        if (query.AssignedAgentId is { } agentId)
        {
            source = source.Where(p => p.AssignedAgentId == agentId);
        }

        if (!string.IsNullOrWhiteSpace(query.PropertyType))
        {
            source = source.Where(p => db.PropertyTypes.Any(t => t.Id == p.PropertyTypeId && t.Code == query.PropertyType));
        }

        if (!string.IsNullOrWhiteSpace(query.Q))
        {
            var term = query.Q.Trim();
            source = source.Where(p => p.TitleAr.Contains(term) || p.ReferenceCode.Contains(term) || (p.SearchText != null && p.SearchText.Contains(term)));
        }

        var total = await source.CountAsync(cancellationToken);

        source = query.Sort switch
        {
            "newest" => source.OrderByDescending(p => p.CreatedAtUtc),
            "price_asc" => source.OrderBy(p => p.Price ?? decimal.MaxValue),
            "price_desc" => source.OrderByDescending(p => p.Price ?? decimal.MinValue),
            "reference" => source.OrderBy(p => p.ReferenceCode),
            _ => source.OrderByDescending(p => p.UpdatedAtUtc),
        };

        var rows = await source
            .Skip(query.Skip)
            .Take(query.SafePageSize)
            .Select(p => new
            {
                p.Id,
                p.ReferenceCode,
                p.TitleAr,
                p.PropertyTypeId,
                p.ListingType,
                p.Status,
                p.Price,
                p.LocationId,
                p.AssignedAgentId,
                p.UpdatedAtUtc,
                MediaCount = p.Media.Count,
                PrimaryKey = p.Media.OrderBy(m => m.SortOrder).Select(m => m.StorageKey).FirstOrDefault(),
            })
            .ToListAsync(cancellationToken);

        var typeIds = rows.Select(r => r.PropertyTypeId).Distinct().ToList();
        var typeCodes = await db.PropertyTypes
            .AsNoTracking()
            .Where(t => typeIds.Contains(t.Id))
            .ToDictionaryAsync(t => t.Id, t => t.Code, cancellationToken);

        var locationIds = rows.Select(r => r.LocationId).Distinct().ToList();
        var locationNames = await db.Locations
            .AsNoTracking()
            .Where(l => locationIds.Contains(l.Id))
            .ToDictionaryAsync(l => l.Id, l => l.NameAr, cancellationToken);

        var agentIds = rows.Where(r => r.AssignedAgentId != null).Select(r => r.AssignedAgentId!.Value).Distinct().ToList();
        var agentNames = await db.Agents
            .AsNoTracking()
            .Where(a => agentIds.Contains(a.Id))
            .ToDictionaryAsync(a => a.Id, a => a.DisplayNameAr, cancellationToken);

        var items = rows.Select(r => new AdminPropertyListItem
        {
            Id = r.Id,
            ReferenceCode = r.ReferenceCode,
            TitleAr = r.TitleAr,
            PropertyTypeCode = typeCodes.TryGetValue(r.PropertyTypeId, out var code) ? code : "other",
            ListingType = r.ListingType.ToCode(),
            Status = r.Status.ToCode(),
            Price = r.Price,
            PriceOnRequest = r.Price is null,
            LocationNameAr = locationNames.TryGetValue(r.LocationId, out var name) ? name : null,
            MediaCount = r.MediaCount,
            PrimaryImageUrl = string.IsNullOrEmpty(r.PrimaryKey) ? null : storage.GetPublicUrl(r.PrimaryKey, 800),
            AssignedAgentName = r.AssignedAgentId is { } id && agentNames.TryGetValue(id, out var agent) ? agent : null,
            UpdatedAtUtc = r.UpdatedAtUtc,
        }).ToList();

        return new PagedResult<AdminPropertyListItem>(items, query.SafePage, query.SafePageSize, total);
    }

    /// <summary>
    /// One listing as the editor reads it. This goes straight to the full projection: the table's
    /// rows carry only what the table shows, so returning one of them gave the editor a listing with
    /// no delivery status, no location id and no amenities, and a save then cleared what it could
    /// not see.
    /// </summary>
    public Task<AdminPropertyListItem?> GetPropertyListItemAsync(long id, CancellationToken cancellationToken) =>
        SingleAsync(id, cancellationToken);

    private async Task<AdminPropertyListItem?> SingleAsync(long id, CancellationToken cancellationToken)
    {
        var row = await db.Properties
            .AsNoTracking()
            .Where(p => p.Id == id)
            .Select(p => new
            {
                p.Id,
                p.ReferenceCode,
                p.TitleAr,
                p.PropertyTypeId,
                p.ListingType,
                p.Status,
                p.Price,
                p.LocationId,
                p.AssignedAgentId,
                p.UpdatedAtUtc,
                p.TitleEn,
                p.DescriptionAr,
                p.AddressText,
                p.AreaSqm,
                p.Bedrooms,
                p.Bathrooms,
                p.Floor,
                p.FloorsTotal,
                p.Finishing,
                p.DeliveryStatus,
                p.RentPeriod,
                p.Latitude,
                p.Longitude,
                p.ProjectId,
                p.OwnerContactId,
                p.RowVersion,
                MediaCount = p.Media.Count,
                PrimaryKey = p.Media.OrderBy(m => m.SortOrder).Select(m => m.StorageKey).FirstOrDefault(),
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (row is null)
        {
            return null;
        }

        var typeCode = await db.PropertyTypes.Where(t => t.Id == row.PropertyTypeId).Select(t => t.Code).FirstOrDefaultAsync(cancellationToken);
        var locationName = await db.Locations.Where(l => l.Id == row.LocationId).Select(l => l.NameAr).FirstOrDefaultAsync(cancellationToken);
        var amenityCodes = await db.PropertyAmenities
            .AsNoTracking()
            .Where(pa => pa.PropertyId == id)
            .Join(db.Amenities, pa => pa.AmenityId, a => a.Id, (_, a) => a.Code)
            .ToListAsync(cancellationToken);

        var owner = row.OwnerContactId is { } ownerContactId
            ? await db.Contacts
                .AsNoTracking()
                .Where(c => c.Id == ownerContactId)
                .Select(c => new { c.FullName, c.PhoneRaw })
                .FirstOrDefaultAsync(cancellationToken)
            : null;

        var agentName = row.AssignedAgentId is { } agentId
            ? await db.Agents.Where(a => a.Id == agentId).Select(a => a.DisplayNameAr).FirstOrDefaultAsync(cancellationToken)
            : null;

        return new AdminPropertyListItem
        {
            Id = row.Id,
            ReferenceCode = row.ReferenceCode,
            TitleAr = row.TitleAr,
            PropertyTypeCode = typeCode ?? "other",
            ListingType = row.ListingType.ToCode(),
            Status = row.Status.ToCode(),
            Price = row.Price,
            PriceOnRequest = row.Price is null,
            LocationNameAr = locationName,
            MediaCount = row.MediaCount,
            PrimaryImageUrl = string.IsNullOrEmpty(row.PrimaryKey) ? null : storage.GetPublicUrl(row.PrimaryKey, 800),
            AssignedAgentName = agentName,
            UpdatedAtUtc = row.UpdatedAtUtc,
            LocationId = row.LocationId,
            TitleEn = row.TitleEn,
            DescriptionAr = row.DescriptionAr,
            AddressText = row.AddressText,
            AreaSqm = row.AreaSqm,
            Bedrooms = row.Bedrooms,
            Bathrooms = row.Bathrooms,
            Floor = row.Floor,
            FloorsTotal = row.FloorsTotal,
            Finishing = row.Finishing.ToCode(),
            DeliveryStatus = row.DeliveryStatus?.ToCode(),
            RentPeriod = row.RentPeriod?.ToCode(),
            Latitude = row.Latitude,
            Longitude = row.Longitude,
            ProjectId = row.ProjectId,
            AssignedAgentId = row.AssignedAgentId,
            Amenities = amenityCodes,
            OwnerContactName = owner?.FullName,
            OwnerContactPhone = owner?.PhoneRaw,
            RowVersion = row.RowVersion.Length == 0 ? string.Empty : Convert.ToBase64String(row.RowVersion),
        };
    }

    public async Task<IReadOnlyDictionary<int, string>> GetUserNamesAsync(
        IReadOnlyCollection<int> userIds,
        CancellationToken cancellationToken)
    {
        if (userIds.Count == 0)
        {
            return new Dictionary<int, string>();
        }

        return await db.Users
            .AsNoTracking()
            .Where(u => userIds.Contains(u.Id))
            .Select(u => new { u.Id, u.FullName })
            .ToDictionaryAsync(u => u.Id, u => u.FullName, cancellationToken);
    }

    public async Task<PagedResult<LeadListItem>> ListLeadsAsync(LeadListQuery query, CancellationToken cancellationToken)
    {
        var source = db.Leads.AsNoTracking();

        if (query.OnlyOpen)
        {
            source = source.Where(l => l.ClosedAtUtc == null);
        }

        if (!string.IsNullOrWhiteSpace(query.Stage))
        {
            var stage = CrmEnumCodes.StageFromCode(query.Stage);
            source = source.Where(l => l.Stage == stage);
        }

        if (query.AssignedAgentId is { } agentId)
        {
            source = source.Where(l => l.AssignedAgentId == agentId);
        }

        if (!string.IsNullOrWhiteSpace(query.Source))
        {
            source = source.Where(l => l.SourceDetail == query.Source);
        }

        if (!string.IsNullOrWhiteSpace(query.Q))
        {
            var term = query.Q.Trim();
            source = source.Where(l => l.Contact != null && (l.Contact.FullName.Contains(term) || l.Contact.PhoneE164.Contains(term)));
        }

        var total = await source.CountAsync(cancellationToken);

        source = query.Sort switch
        {
            "next_action" => source.OrderBy(l => l.NextActionAtUtc ?? DateTimeOffset.MaxValue),
            "updated" => source.OrderByDescending(l => l.UpdatedAtUtc),
            _ => source.OrderByDescending(l => l.CreatedAtUtc),
        };

        var rows = await source
            .Skip(query.Skip)
            .Take(query.SafePageSize)
            .Select(l => new
            {
                l.Id,
                l.Stage,
                l.Intent,
                l.SourceDetail,
                l.PropertyId,
                l.NextActionAtUtc,
                l.NextActionType,
                l.AssignedAgentId,
                l.CreatedAtUtc,
                ContactName = l.Contact != null ? l.Contact.FullName : string.Empty,
                Phone = l.Contact != null ? l.Contact.PhoneE164 : string.Empty,
            })
            .ToListAsync(cancellationToken);

        var agentIds = rows.Where(r => r.AssignedAgentId != null).Select(r => r.AssignedAgentId!.Value).Distinct().ToList();
        var agentNames = await db.Agents.AsNoTracking()
            .Where(a => agentIds.Contains(a.Id))
            .ToDictionaryAsync(a => a.Id, a => a.DisplayNameAr, cancellationToken);

        var propertyIds = rows.Where(r => r.PropertyId != null).Select(r => r.PropertyId!.Value).Distinct().ToList();
        var references = await db.Properties.AsNoTracking()
            .Where(p => propertyIds.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id, p => p.ReferenceCode, cancellationToken);

        var items = rows.Select(r => new LeadListItem
        {
            Id = r.Id,
            Reference = $"L-{r.Id:D5}",
            ContactName = r.ContactName,
            Phone = r.Phone,
            Stage = r.Stage.ToCode(),
            Intent = r.Intent.ToCode(),
            Source = r.SourceDetail ?? "website_form",
            PropertyReference = r.PropertyId is { } pid && references.TryGetValue(pid, out var reference) ? reference : null,
            NextActionAtUtc = r.NextActionAtUtc,
            NextActionType = r.NextActionType?.ToString().ToLowerInvariant(),
            AssignedAgentName = r.AssignedAgentId is { } id && agentNames.TryGetValue(id, out var agent) ? agent : null,
            CreatedAtUtc = r.CreatedAtUtc,
        }).ToList();

        return new PagedResult<LeadListItem>(items, query.SafePage, query.SafePageSize, total);
    }

    public async Task<LeadDetailResponse?> GetLeadAsync(long id, CancellationToken cancellationToken)
    {
        var lead = await db.Leads
            .AsNoTracking()
            .Include(l => l.Contact)
            .FirstOrDefaultAsync(l => l.Id == id, cancellationToken);

        if (lead is null)
        {
            return null;
        }

        var activities = await db.Activities
            .AsNoTracking()
            .Where(a => a.LeadId == id)
            .OrderByDescending(a => a.OccurredAtUtc)
            .Take(50)
            .Select(a => new LeadActivityItem(a.Id, a.Kind.ToString().ToLowerInvariant(), a.Direction, a.Body, a.OccurredAtUtc))
            .ToListAsync(cancellationToken);

        var tasks = await db.Tasks
            .AsNoTracking()
            .Where(t => t.LeadId == id && t.Status == CrmTaskStatus.Open)
            .OrderBy(t => t.DueAtUtc)
            .Select(t => new LeadTaskItem(t.Id, t.Type.ToString().ToLowerInvariant(), t.Title, t.DueAtUtc, t.Status.ToString().ToLowerInvariant()))
            .ToListAsync(cancellationToken);

        var agentName = lead.AssignedAgentId is { } agentId
            ? await db.Agents.Where(a => a.Id == agentId).Select(a => a.DisplayNameAr).FirstOrDefaultAsync(cancellationToken)
            : null;

        var propertyReference = lead.PropertyId is { } propertyId
            ? await db.Properties.Where(p => p.Id == propertyId).Select(p => p.ReferenceCode).FirstOrDefaultAsync(cancellationToken)
            : null;

        return new LeadDetailResponse
        {
            Id = lead.Id,
            Reference = $"L-{lead.Id:D5}",
            ContactName = lead.Contact?.FullName ?? string.Empty,
            Phone = lead.Contact?.PhoneE164 ?? string.Empty,
            Email = lead.Contact?.Email,
            Stage = lead.Stage.ToCode(),
            Intent = lead.Intent.ToCode(),
            Source = lead.SourceDetail ?? "website_form",
            SourceDetail = lead.SourceDetail,
            Requirements = lead.Requirements,
            BudgetMin = lead.BudgetMin,
            BudgetMax = lead.BudgetMax,
            BedroomsWanted = lead.BedroomsWanted,
            PropertyId = lead.PropertyId,
            PropertyReference = propertyReference,
            AssignedAgentName = agentName,
            NextActionAtUtc = lead.NextActionAtUtc,
            CreatedAtUtc = lead.CreatedAtUtc,
            FirstResponseAtUtc = lead.FirstResponseAtUtc,
            ConsentRecorded = lead.Contact?.ConsentAtUtc is not null,
            RowVersion = Convert.ToBase64String(lead.RowVersion),
            Activities = activities,
            OpenTasks = tasks,
        };
    }

    public async Task<IReadOnlyList<FollowUpItem>> GetFollowUpsAsync(
        DateTimeOffset fromUtc,
        DateTimeOffset toUtc,
        int? agentId,
        CancellationToken cancellationToken)
    {
        var source = db.Tasks
            .AsNoTracking()
            .Where(t => t.Status == CrmTaskStatus.Open && t.DueAtUtc < toUtc);

        if (agentId is { } id)
        {
            source = source.Where(t => t.AssignedAgentId == id);
        }

        var rows = await source
            .OrderBy(t => t.DueAtUtc)
            .Take(100)
            .Select(t => new
            {
                t.Id,
                t.LeadId,
                t.Type,
                t.Title,
                t.DueAtUtc,
                t.AssignedAgentId,
                LeadStage = t.LeadId == null ? (LeadStage?)null : db.Leads.Where(l => l.Id == t.LeadId).Select(l => (LeadStage?)l.Stage).FirstOrDefault(),
                ContactName = t.LeadId == null ? null : db.Leads.Where(l => l.Id == t.LeadId).Select(l => l.Contact!.FullName).FirstOrDefault(),
                Phone = t.LeadId == null ? null : db.Leads.Where(l => l.Id == t.LeadId).Select(l => l.Contact!.PhoneE164).FirstOrDefault(),
            })
            .ToListAsync(cancellationToken);

        var agentIds = rows.Where(r => r.AssignedAgentId != 0).Select(r => r.AssignedAgentId).Distinct().ToList();
        var agentNames = await db.Agents.AsNoTracking()
            .Where(a => agentIds.Contains(a.Id))
            .ToDictionaryAsync(a => a.Id, a => a.DisplayNameAr, cancellationToken);

        var now = DateTimeOffset.UtcNow;
        return rows.Select(r => new FollowUpItem
        {
            TaskId = r.Id,
            LeadId = r.LeadId ?? 0,
            ContactName = r.ContactName ?? "بدون عميل مرتبط",
            Phone = r.Phone ?? string.Empty,
            Stage = r.LeadStage?.ToCode() ?? "new",
            DueAtUtc = r.DueAtUtc,
            TaskType = r.Type.ToString().ToLowerInvariant(),
            TaskTitle = r.Title,
            AssignedAgentName = agentNames.TryGetValue(r.AssignedAgentId, out var agent) ? agent : null,
            IsOverdue = r.DueAtUtc < now,
        }).ToList();
    }

    public async Task<PagedResult<InquiryListItem>> ListInquiriesAsync(
        InquiryListQuery query,
        CancellationToken cancellationToken)
    {
        var source = db.Inquiries.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(query.Q))
        {
            var term = query.Q.Trim();
            source = source.Where(i =>
                i.PublicReference.Contains(term) ||
                (i.PhoneE164 != null && i.PhoneE164.Contains(term)) ||
                (i.FullName != null && i.FullName.Contains(term)));
        }

        var total = await source.CountAsync(cancellationToken);

        var rows = await source
            .OrderByDescending(i => i.CreatedAtUtc)
            .Skip(query.Skip)
            .Take(query.SafePageSize)
            .Select(i => new
            {
                i.Id,
                i.PublicReference,
                i.Kind,
                i.FullName,
                i.PhoneE164,
                i.Message,
                i.PropertyId,
                i.Status,
                i.LeadId,
                i.ConsentAtUtc,
                i.CreatedAtUtc,
            })
            .ToListAsync(cancellationToken);

        var propertyIds = rows.Where(r => r.PropertyId != null).Select(r => r.PropertyId!.Value).Distinct().ToList();
        var references = await db.Properties.AsNoTracking()
            .Where(p => propertyIds.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id, p => p.ReferenceCode, cancellationToken);

        var items = rows.Select(r => new InquiryListItem
        {
            Id = r.Id,
            PublicReference = r.PublicReference,
            // The stored code, not the enum's own name: the column holds owner_request and the
            // label table is keyed on it, so a lowercased enum name reaches the screen as a code.
            Kind = r.Kind.ToCode(),
            FullName = r.FullName,
            Phone = r.PhoneE164,
            Message = r.Message,
            PropertyReference = r.PropertyId is { } pid && references.TryGetValue(pid, out var reference) ? reference : null,
            Status = r.Status.ToString().ToLowerInvariant(),
            LeadId = r.LeadId,
            ConsentRecorded = r.ConsentAtUtc is not null,
            CreatedAtUtc = r.CreatedAtUtc,
        }).ToList();

        return new PagedResult<InquiryListItem>(items, query.SafePage, query.SafePageSize, total);
    }

    public async Task<ReportsResponse> GetReportsAsync(DateTimeOffset nowUtc, CancellationToken cancellationToken)
    {
        var openLeads = db.Leads.AsNoTracking().Where(l => l.ClosedAtUtc == null);

        var pipeline = await openLeads
            .GroupBy(l => l.Stage)
            .Select(g => new { Stage = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        var agents = await db.Agents.AsNoTracking().Select(a => new { a.Id, a.DisplayNameAr }).ToListAsync(cancellationToken);

        var openByAgent = await openLeads
            .Where(l => l.AssignedAgentId != null)
            .GroupBy(l => l.AssignedAgentId!.Value)
            .Select(g => new { AgentId = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        var wonByAgent = await db.Leads.AsNoTracking()
            .Where(l => l.Stage == LeadStage.Won && l.AssignedAgentId != null)
            .GroupBy(l => l.AssignedAgentId!.Value)
            .Select(g => new { AgentId = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        var overdueByAgent = await db.Tasks.AsNoTracking()
            .Where(t => t.Status == CrmTaskStatus.Open && t.DueAtUtc < nowUtc)
            .GroupBy(t => t.AssignedAgentId)
            .Select(g => new { AgentId = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        var agentRows = agents.Select(a => new AgentPerformance(
            a.DisplayNameAr,
            openByAgent.FirstOrDefault(x => x.AgentId == a.Id)?.Count ?? 0,
            wonByAgent.FirstOrDefault(x => x.AgentId == a.Id)?.Count ?? 0,
            overdueByAgent.FirstOrDefault(x => x.AgentId == a.Id)?.Count ?? 0))
            .OrderByDescending(a => a.OpenLeads)
            .ToList();

        var staleCutoff = nowUtc.AddDays(-45);
        var staleRows = await db.Properties.AsNoTracking()
            .Where(p => p.Status == PropertyStatus.Available && p.PublishedAtUtc != null && p.PublishedAtUtc < staleCutoff)
            .OrderBy(p => p.PublishedAtUtc)
            .Take(10)
            .Select(p => new
            {
                p.Id,
                p.ReferenceCode,
                p.TitleAr,
                p.PublishedAtUtc,
                MediaCount = p.Media.Count,
            })
            .ToListAsync(cancellationToken);

        var staleListings = staleRows.Select(p => new StaleListing(
            p.Id,
            p.ReferenceCode,
            p.TitleAr,
            (int)(nowUtc - p.PublishedAtUtc!.Value).TotalDays,
            p.MediaCount)).ToList();

        // Asking price per street, not closed price: the deals table is not exposed to the
        // dashboard yet, and a report that quietly mixes the two is worse than one that says
        // which it is.
        var pricing = await db.Properties.AsNoTracking()
            .Where(p => p.Status == PropertyStatus.Available && p.Price != null && p.AreaSqm != null && p.AreaSqm > 0)
            .GroupBy(p => p.LocationId)
            .Select(g => new
            {
                LocationId = g.Key,
                Count = g.Count(),
                Average = g.Average(p => p.Price!.Value / p.AreaSqm!.Value),
            })
            .OrderByDescending(x => x.Count)
            .Take(10)
            .ToListAsync(cancellationToken);

        var locationIds = pricing.Select(p => p.LocationId).ToList();
        var locationNames = await db.Locations.AsNoTracking()
            .Where(l => locationIds.Contains(l.Id))
            .ToDictionaryAsync(l => l.Id, l => l.NameAr, cancellationToken);

        var streetPricing = pricing
            .Select(p => new StreetPricing(
                locationNames.TryGetValue(p.LocationId, out var name) ? name : "غير محدد",
                p.Count,
                Math.Round(p.Average, 0)))
            .ToList();

        var inquiries = await db.Inquiries.AsNoTracking().CountAsync(cancellationToken);
        var leads = await db.Leads.AsNoTracking().CountAsync(cancellationToken);
        var reachedViewing = await db.Leads.AsNoTracking().CountAsync(
            l => l.Stage == LeadStage.Viewing || l.Stage == LeadStage.Offer || l.Stage == LeadStage.Won, cancellationToken);
        var won = await db.Leads.AsNoTracking().CountAsync(l => l.Stage == LeadStage.Won, cancellationToken);

        return new ReportsResponse(
            pipeline.Select(p => new StageCount(p.Stage.ToCode(), p.Count)).ToList(),
            agentRows,
            staleListings,
            streetPricing,
            new ConversionFunnel(inquiries, leads, reachedViewing, won),
            nowUtc);
    }

    public async Task<IReadOnlyList<AgentOption>> ListAgentsAsync(CancellationToken cancellationToken) =>
        await db.Agents
            .AsNoTracking()
            .Where(a => a.IsActive)
            .OrderBy(a => a.DisplayNameAr)
            .Select(a => new AgentOption(a.Id, a.DisplayNameAr))
            .ToListAsync(cancellationToken);
}
