using Marseilia.Domain.Identity;

namespace Marseilia.Api.Auth;

/// <summary>
/// Policy names are the permission codes themselves, registered in one loop, so a new
/// permission is one constant plus one seed row and no extra wiring.
/// </summary>
public static class Permissions
{
    public const string PropertiesRead = PermissionCodes.PropertiesRead;
    public const string PropertiesWrite = PermissionCodes.PropertiesWrite;
    public const string PropertiesPublish = PermissionCodes.PropertiesPublish;
    public const string MediaUpload = PermissionCodes.MediaUpload;
    public const string ContactsRead = PermissionCodes.ContactsRead;
    public const string LeadsRead = PermissionCodes.LeadsRead;
    public const string LeadsWrite = PermissionCodes.LeadsWrite;
    public const string LeadsAssign = PermissionCodes.LeadsAssign;
    public const string DealsWrite = PermissionCodes.DealsWrite;
    public const string ReportsRead = PermissionCodes.ReportsRead;
    public const string ExportRun = PermissionCodes.ExportRun;
    public const string UsersManage = PermissionCodes.UsersManage;
    public const string SettingsManage = PermissionCodes.SettingsManage;
    public const string AuditRead = PermissionCodes.AuditRead;

    public static readonly string[] All = PermissionCodes.All;
}
