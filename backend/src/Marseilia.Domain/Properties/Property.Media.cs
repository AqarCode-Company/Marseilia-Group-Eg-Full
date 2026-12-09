using Marseilia.Domain.Common;

namespace Marseilia.Domain.Properties;

/// <summary>
/// Media operations on the aggregate. The gallery order is a property-level decision:
/// the first photo is the one WhatsApp previews and the one the card shows, so it cannot
/// be an accident of upload time.
/// </summary>
public sealed partial class Property
{
    public Result RemoveMedia(long mediaId)
    {
        var media = _media.FirstOrDefault(m => m.Id == mediaId);
        if (media is null)
        {
            return Result.Failure(Error.NotFound("الصورة غير موجودة على العقار ده"));
        }

        _media.Remove(media);
        NormaliseMediaOrder();
        return Result.Success();
    }

    public Result ReorderMedia(IReadOnlyList<long> orderedMediaIds)
    {
        if (orderedMediaIds.Count != _media.Count)
        {
            return Result.Failure(
                Error.Validation("mediaOrder", "الترتيب لازم يشمل كل صور العقار"));
        }

        for (var index = 0; index < orderedMediaIds.Count; index++)
        {
            var media = _media.FirstOrDefault(m => m.Id == orderedMediaIds[index]);
            if (media is null)
            {
                return Result.Failure(Error.Validation("mediaOrder", "صورة في الترتيب مش موجودة"));
            }

            media.SortOrder = (short)index;
        }

        NormaliseMediaOrder();
        return Result.Success();
    }

    public Result SetMediaAlt(long mediaId, string? altAr)
    {
        var media = _media.FirstOrDefault(m => m.Id == mediaId);
        if (media is null)
        {
            return Result.Failure(Error.NotFound("الصورة غير موجودة على العقار ده"));
        }

        media.AltAr = string.IsNullOrWhiteSpace(altAr) ? null : altAr.Trim();
        return Result.Success();
    }

    private void NormaliseMediaOrder()
    {
        var ordered = _media.OrderBy(m => m.SortOrder).ToList();
        for (var index = 0; index < ordered.Count; index++)
        {
            ordered[index].SortOrder = (short)index;
            ordered[index].IsPrimary = index == 0;
        }
    }
}
