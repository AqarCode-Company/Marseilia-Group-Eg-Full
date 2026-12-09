/* =============================================================================
   Marseilia Real Estate - SQL Server 2022 schema (v1)
   -----------------------------------------------------------------------------
   Companion to 03_database_sqlserver.md. Read that file for the reasoning.
   Conventions:
     - Tables are plural PascalCase, columns PascalCase, no prefixes.
     - Every timestamp is datetime2(3) in UTC and ends in "AtUtc".
     - Money is decimal(14,2) with an explicit Currency char(3). Never float.
     - Every soft-deletable table carries IsDeleted / DeletedAtUtc / DeletedByUserId
       and every index that serves live data is filtered on IsDeleted = 0.
     - Every table that staff edit carries Created* / Updated* audit columns and a
       RowVersion column for optimistic concurrency.
     - Code-owned enums are varchar codes with a CHECK constraint. Lookups the
       office may extend (property types, amenities, sources, locations) are tables.
   Scope note: this schema serves the researched business only. Nothing here
   models branches, tenants, saved searches or payments, because the research
   does not support them yet.
   ============================================================================= */

IF DB_ID(N'MarseiliaRealEstate') IS NULL
    CREATE DATABASE MarseiliaRealEstate COLLATE Arabic_100_CI_AS_SC;
GO
USE MarseiliaRealEstate;
GO

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

/* ============================ 1. identity and access ======================== */

CREATE TABLE dbo.Users (
    Id                  int             IDENTITY(1,1) NOT NULL,
    Email               nvarchar(256)   NOT NULL,
    NormalizedEmail     nvarchar(256)   NOT NULL,
    PasswordHash        nvarchar(512)   NOT NULL,
    FullName            nvarchar(200)   NOT NULL,
    PhoneE164           varchar(20)     NULL,
    IsActive            bit             NOT NULL CONSTRAINT DF_Users_IsActive DEFAULT (1),
    SecurityStamp       uniqueidentifier NOT NULL CONSTRAINT DF_Users_Stamp DEFAULT (NEWID()),
    AccessFailedCount   int             NOT NULL CONSTRAINT DF_Users_Failed DEFAULT (0),
    LockoutEndUtc       datetime2(3)    NULL,
    LastLoginAtUtc      datetime2(3)    NULL,
    MustChangePassword  bit             NOT NULL CONSTRAINT DF_Users_MustChange DEFAULT (0),
    RowVersion          rowversion      NOT NULL,
    CreatedAtUtc        datetime2(3)    NOT NULL CONSTRAINT DF_Users_Created DEFAULT (SYSUTCDATETIME()),
    CreatedByUserId     int             NULL,
    UpdatedAtUtc        datetime2(3)    NOT NULL CONSTRAINT DF_Users_Updated DEFAULT (SYSUTCDATETIME()),
    UpdatedByUserId     int             NULL,
    IsDeleted           bit             NOT NULL CONSTRAINT DF_Users_Deleted DEFAULT (0),
    DeletedAtUtc        datetime2(3)    NULL,
    DeletedByUserId     int             NULL,
    CONSTRAINT PK_Users PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT UQ_Users_NormalizedEmail UNIQUE (NormalizedEmail)
);
GO
CREATE UNIQUE INDEX UX_Users_PhoneE164 ON dbo.Users (PhoneE164) WHERE PhoneE164 IS NOT NULL AND IsDeleted = 0;
GO

CREATE TABLE dbo.Roles (
    Id          int           IDENTITY(1,1) NOT NULL,
    Code        varchar(32)   NOT NULL,
    NameAr      nvarchar(100) NOT NULL,
    Description nvarchar(400) NULL,
    IsSystem    bit           NOT NULL CONSTRAINT DF_Roles_IsSystem DEFAULT (1),
    CONSTRAINT PK_Roles PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT UQ_Roles_Code UNIQUE (Code)
);
GO

CREATE TABLE dbo.Permissions (
    Id          int          IDENTITY(1,1) NOT NULL,
    Code        varchar(80)  NOT NULL,
    Module      varchar(32)  NOT NULL,
    NameAr      nvarchar(150) NOT NULL,
    CONSTRAINT PK_Permissions PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT UQ_Permissions_Code UNIQUE (Code)
);
GO

CREATE TABLE dbo.UserRoles (
    UserId int NOT NULL,
    RoleId int NOT NULL,
    CONSTRAINT PK_UserRoles PRIMARY KEY CLUSTERED (UserId, RoleId),
    CONSTRAINT FK_UserRoles_Users FOREIGN KEY (UserId) REFERENCES dbo.Users (Id),
    CONSTRAINT FK_UserRoles_Roles FOREIGN KEY (RoleId) REFERENCES dbo.Roles (Id)
);
GO
CREATE INDEX IX_UserRoles_RoleId ON dbo.UserRoles (RoleId);
GO

CREATE TABLE dbo.RolePermissions (
    RoleId       int NOT NULL,
    PermissionId int NOT NULL,
    CONSTRAINT PK_RolePermissions PRIMARY KEY CLUSTERED (RoleId, PermissionId),
    CONSTRAINT FK_RolePermissions_Roles FOREIGN KEY (RoleId) REFERENCES dbo.Roles (Id),
    CONSTRAINT FK_RolePermissions_Permissions FOREIGN KEY (PermissionId) REFERENCES dbo.Permissions (Id)
);
GO

CREATE TABLE dbo.RefreshTokens (
    Id                  bigint        IDENTITY(1,1) NOT NULL,
    UserId              int           NOT NULL,
    TokenHash           char(64)      NOT NULL,
    ExpiresAtUtc        datetime2(3)  NOT NULL,
    CreatedAtUtc        datetime2(3)  NOT NULL CONSTRAINT DF_RefreshTokens_Created DEFAULT (SYSUTCDATETIME()),
    CreatedByIpHash     char(64)      NULL,
    RevokedAtUtc        datetime2(3)  NULL,
    RevokedReason       varchar(40)   NULL,
    ReplacedByTokenHash char(64)      NULL,
    CONSTRAINT PK_RefreshTokens PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT UQ_RefreshTokens_TokenHash UNIQUE (TokenHash),
    CONSTRAINT FK_RefreshTokens_Users FOREIGN KEY (UserId) REFERENCES dbo.Users (Id)
);
GO
CREATE INDEX IX_RefreshTokens_UserId ON dbo.RefreshTokens (UserId, ExpiresAtUtc DESC);
GO

CREATE TABLE dbo.Agents (
    Id                 int           IDENTITY(1,1) NOT NULL,
    UserId             int           NOT NULL,
    DisplayNameAr      nvarchar(120) NOT NULL,
    DisplayNameEn      nvarchar(120) NULL,
    WhatsAppE164       varchar(20)   NULL,
    IsPubliclyListed   bit           NOT NULL CONSTRAINT DF_Agents_Public DEFAULT (0),
    PublicConsentAtUtc datetime2(3)  NULL,
    IsActive           bit           NOT NULL CONSTRAINT DF_Agents_Active DEFAULT (1),
    RowVersion         rowversion    NOT NULL,
    CreatedAtUtc       datetime2(3)  NOT NULL CONSTRAINT DF_Agents_Created DEFAULT (SYSUTCDATETIME()),
    CreatedByUserId    int           NULL,
    UpdatedAtUtc       datetime2(3)  NOT NULL CONSTRAINT DF_Agents_Updated DEFAULT (SYSUTCDATETIME()),
    UpdatedByUserId    int           NULL,
    CONSTRAINT PK_Agents PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT UQ_Agents_UserId UNIQUE (UserId),
    CONSTRAINT FK_Agents_Users FOREIGN KEY (UserId) REFERENCES dbo.Users (Id),
    CONSTRAINT CK_Agents_PublicNeedsConsent CHECK (IsPubliclyListed = 0 OR PublicConsentAtUtc IS NOT NULL)
);
GO

/* ============================ 2. geography ================================== */

/* Only places the research actually observed are seeded: the city, the streets
   named in the ad and the directory records, and one area name. The owner adds
   the rest. Kind drives which ones the public filter shows. */
CREATE TABLE dbo.Locations (
    Id                 int           IDENTITY(1,1) NOT NULL,
    ParentId           int           NULL,
    Kind               varchar(16)   NOT NULL,
    NameAr             nvarchar(120) NOT NULL,
    NameEn             nvarchar(120) NULL,
    Latitude           decimal(9,6)  NULL,
    Longitude          decimal(9,6)  NULL,
    IsActive           bit           NOT NULL CONSTRAINT DF_Locations_Active DEFAULT (1),
    SortOrder          smallint      NOT NULL CONSTRAINT DF_Locations_Sort DEFAULT (0),
    VerificationStatus varchar(16)   NOT NULL CONSTRAINT DF_Locations_Verif DEFAULT ('Observed'),
    CreatedAtUtc       datetime2(3)  NOT NULL CONSTRAINT DF_Locations_Created DEFAULT (SYSUTCDATETIME()),
    UpdatedAtUtc       datetime2(3)  NOT NULL CONSTRAINT DF_Locations_Updated DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Locations PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT FK_Locations_Parent FOREIGN KEY (ParentId) REFERENCES dbo.Locations (Id),
    CONSTRAINT CK_Locations_Kind CHECK (Kind IN ('city','district','street')),
    CONSTRAINT CK_Locations_Verif CHECK (VerificationStatus IN ('Confirmed','Observed','Unverified'))
);
GO
CREATE UNIQUE INDEX UX_Locations_Parent_Name ON dbo.Locations (ParentId, NameAr) WHERE IsActive = 1;
GO

/* ============================ 3. property supply ============================ */

CREATE TABLE dbo.PropertyTypes (
    Id        tinyint      IDENTITY(1,1) NOT NULL,
    Code      varchar(24)  NOT NULL,
    LabelAr   nvarchar(60) NOT NULL,
    LabelEn   nvarchar(60) NULL,
    SortOrder smallint     NOT NULL CONSTRAINT DF_PropertyTypes_Sort DEFAULT (0),
    IsActive  bit          NOT NULL CONSTRAINT DF_PropertyTypes_Active DEFAULT (1),
    CONSTRAINT PK_PropertyTypes PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT UQ_PropertyTypes_Code UNIQUE (Code)
);
GO

CREATE TABLE dbo.Amenities (
    Id       tinyint      IDENTITY(1,1) NOT NULL,
    Code     varchar(32)  NOT NULL,
    LabelAr  nvarchar(80) NOT NULL,
    IsActive bit          NOT NULL CONSTRAINT DF_Amenities_Active DEFAULT (1),
    CONSTRAINT PK_Amenities PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT UQ_Amenities_Code UNIQUE (Code)
);
GO

CREATE TABLE dbo.Developers (
    Id           int            IDENTITY(1,1) NOT NULL,
    NameAr       nvarchar(160)  NOT NULL,
    NameEn       nvarchar(160)  NULL,
    Website      nvarchar(300)  NULL,
    PhoneE164    varchar(20)    NULL,
    Notes        nvarchar(1000) NULL,
    IsActive     bit            NOT NULL CONSTRAINT DF_Developers_Active DEFAULT (1),
    CreatedAtUtc datetime2(3)   NOT NULL CONSTRAINT DF_Developers_Created DEFAULT (SYSUTCDATETIME()),
    UpdatedAtUtc datetime2(3)   NOT NULL CONSTRAINT DF_Developers_Updated DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Developers PRIMARY KEY CLUSTERED (Id)
);
GO

CREATE TABLE dbo.Projects (
    Id                 int           IDENTITY(1,1) NOT NULL,
    DeveloperId        int           NULL,
    NameAr             nvarchar(160) NOT NULL,
    NameEn             nvarchar(160) NULL,
    Slug               varchar(160)  NOT NULL,
    LocationId         int           NULL,
    DescriptionAr      nvarchar(max) NULL,
    DeliveryDate       date          NULL,
    StatusCode         varchar(24)   NOT NULL CONSTRAINT DF_Projects_Status DEFAULT ('unverified'),
    IsPublished        bit           NOT NULL CONSTRAINT DF_Projects_Published DEFAULT (0),
    VerificationStatus varchar(16)   NOT NULL CONSTRAINT DF_Projects_Verif DEFAULT ('Unverified'),
    RowVersion         rowversion    NOT NULL,
    CreatedAtUtc       datetime2(3)  NOT NULL CONSTRAINT DF_Projects_Created DEFAULT (SYSUTCDATETIME()),
    CreatedByUserId    int           NULL,
    UpdatedAtUtc       datetime2(3)  NOT NULL CONSTRAINT DF_Projects_Updated DEFAULT (SYSUTCDATETIME()),
    UpdatedByUserId    int           NULL,
    IsDeleted          bit           NOT NULL CONSTRAINT DF_Projects_Deleted DEFAULT (0),
    DeletedAtUtc       datetime2(3)  NULL,
    DeletedByUserId    int           NULL,
    CONSTRAINT PK_Projects PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT UQ_Projects_Slug UNIQUE (Slug),
    CONSTRAINT FK_Projects_Developers FOREIGN KEY (DeveloperId) REFERENCES dbo.Developers (Id),
    CONSTRAINT FK_Projects_Locations FOREIGN KEY (LocationId) REFERENCES dbo.Locations (Id),
    CONSTRAINT CK_Projects_Status CHECK (StatusCode IN ('unverified','planned','under_construction','ready')),
    CONSTRAINT CK_Projects_Verif CHECK (VerificationStatus IN ('Confirmed','Probable','Unverified'))
);
GO

/* Contacts sit before Properties because a property can carry its owner contact. */
CREATE TABLE dbo.Contacts (
    Id              bigint        IDENTITY(1,1) NOT NULL,
    FullName        nvarchar(160) NOT NULL,
    PhoneRaw        nvarchar(40)  NOT NULL,
    PhoneE164       varchar(20)   NOT NULL,
    PhoneAltE164    varchar(20)   NULL,
    Email           nvarchar(256) NULL,
    Notes           nvarchar(max) NULL,
    ConsentAtUtc    datetime2(3)  NULL,
    ConsentVersion  varchar(20)   NULL,
    RowVersion      rowversion    NOT NULL,
    CreatedAtUtc    datetime2(3)  NOT NULL CONSTRAINT DF_Contacts_Created DEFAULT (SYSUTCDATETIME()),
    CreatedByUserId int           NULL,
    UpdatedAtUtc    datetime2(3)  NOT NULL CONSTRAINT DF_Contacts_Updated DEFAULT (SYSUTCDATETIME()),
    UpdatedByUserId int           NULL,
    IsDeleted       bit           NOT NULL CONSTRAINT DF_Contacts_Deleted DEFAULT (0),
    DeletedAtUtc    datetime2(3)  NULL,
    DeletedByUserId int           NULL,
    CONSTRAINT PK_Contacts PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT CK_Contacts_Phone CHECK (PhoneE164 LIKE '+20%')
);
GO
CREATE UNIQUE INDEX UX_Contacts_PhoneE164 ON dbo.Contacts (PhoneE164) WHERE IsDeleted = 0;
GO
CREATE INDEX IX_Contacts_Name ON dbo.Contacts (FullName) WHERE IsDeleted = 0;
GO

CREATE TABLE dbo.Properties (
    Id               bigint        IDENTITY(1,1) NOT NULL,
    ReferenceCode    varchar(16)   NOT NULL,
    Slug             varchar(200)  NOT NULL,
    TitleAr          nvarchar(200) NOT NULL,
    TitleEn          nvarchar(200) NULL,
    DescriptionAr    nvarchar(max) NULL,
    SearchText       nvarchar(600) NULL,
    PropertyTypeId   tinyint       NOT NULL,
    ListingType      varchar(8)    NOT NULL,
    Status           varchar(16)   NOT NULL CONSTRAINT DF_Properties_Status DEFAULT ('draft'),
    Price            decimal(14,2) NULL,
    Currency         char(3)       NOT NULL CONSTRAINT DF_Properties_Currency DEFAULT ('EGP'),
    RentPeriod       varchar(8)    NULL,
    LocationId       int           NOT NULL,
    AddressText      nvarchar(300) NULL,
    Latitude         decimal(9,6)  NULL,
    Longitude        decimal(9,6)  NULL,
    AreaSqm          decimal(8,2)  NULL,
    Bedrooms         tinyint       NULL,
    Bathrooms        tinyint       NULL,
    Floor            smallint      NULL,
    FloorsTotal      smallint      NULL,
    Finishing        varchar(16)   NOT NULL CONSTRAINT DF_Properties_Finishing DEFAULT ('unknown'),
    DeliveryStatus   varchar(24)   NULL,
    ProjectId        int           NULL,
    OwnerContactId   bigint        NULL,
    SourceKind       varchar(16)   NOT NULL CONSTRAINT DF_Properties_Source DEFAULT ('owner'),
    SourceDetail     nvarchar(300) NULL,
    AssignedAgentId  int           NULL,
    PublishedAtUtc   datetime2(3)  NULL,
    RowVersion       rowversion    NOT NULL,
    CreatedAtUtc     datetime2(3)  NOT NULL CONSTRAINT DF_Properties_Created DEFAULT (SYSUTCDATETIME()),
    CreatedByUserId  int           NULL,
    UpdatedAtUtc     datetime2(3)  NOT NULL CONSTRAINT DF_Properties_Updated DEFAULT (SYSUTCDATETIME()),
    UpdatedByUserId  int           NULL,
    IsDeleted        bit           NOT NULL CONSTRAINT DF_Properties_Deleted DEFAULT (0),
    DeletedAtUtc     datetime2(3)  NULL,
    DeletedByUserId  int           NULL,
    CONSTRAINT PK_Properties PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT UQ_Properties_ReferenceCode UNIQUE (ReferenceCode),
    CONSTRAINT UQ_Properties_Slug UNIQUE (Slug),
    CONSTRAINT FK_Properties_PropertyTypes FOREIGN KEY (PropertyTypeId) REFERENCES dbo.PropertyTypes (Id),
    CONSTRAINT FK_Properties_Locations FOREIGN KEY (LocationId) REFERENCES dbo.Locations (Id),
    CONSTRAINT FK_Properties_Projects FOREIGN KEY (ProjectId) REFERENCES dbo.Projects (Id),
    CONSTRAINT FK_Properties_Owner FOREIGN KEY (OwnerContactId) REFERENCES dbo.Contacts (Id),
    CONSTRAINT FK_Properties_Agent FOREIGN KEY (AssignedAgentId) REFERENCES dbo.Agents (Id),
    CONSTRAINT CK_Properties_ListingType CHECK (ListingType IN ('sale','rent')),
    CONSTRAINT CK_Properties_Status CHECK (Status IN ('draft','available','reserved','sold','rented','withdrawn')),
    CONSTRAINT CK_Properties_Finishing CHECK (Finishing IN ('none','semi','fully','super_lux','ultra_lux','unknown')),
    CONSTRAINT CK_Properties_Delivery CHECK (DeliveryStatus IS NULL OR DeliveryStatus IN ('ready','semi_finished','off_plan')),
    CONSTRAINT CK_Properties_RentPeriod CHECK (RentPeriod IS NULL OR (ListingType = 'rent' AND RentPeriod IN ('month','year'))),
    CONSTRAINT CK_Properties_Price CHECK (Price IS NULL OR Price >= 0),
    CONSTRAINT CK_Properties_Area CHECK (AreaSqm IS NULL OR AreaSqm > 0),
    CONSTRAINT CK_Properties_Beds CHECK (Bedrooms IS NULL OR Bedrooms BETWEEN 0 AND 20),
    CONSTRAINT CK_Properties_Source CHECK (SourceKind IN ('owner','developer','partner_office','internal'))
);
GO
CREATE INDEX IX_Properties_PublicList ON dbo.Properties (Status, ListingType, PublishedAtUtc DESC)
    INCLUDE (Price, LocationId, PropertyTypeId, AreaSqm, Bedrooms)
    WHERE IsDeleted = 0 AND Status IN ('available','reserved');
GO
CREATE INDEX IX_Properties_Filter ON dbo.Properties (ListingType, PropertyTypeId, LocationId, Price)
    WHERE IsDeleted = 0;
GO
CREATE INDEX IX_Properties_Search ON dbo.Properties (SearchText) WHERE IsDeleted = 0;
GO
CREATE INDEX IX_Properties_Agent ON dbo.Properties (AssignedAgentId, Status) WHERE IsDeleted = 0;
GO
CREATE INDEX IX_Properties_Project ON dbo.Properties (ProjectId) WHERE ProjectId IS NOT NULL AND IsDeleted = 0;
GO

CREATE TABLE dbo.PropertyAmenities (
    PropertyId bigint  NOT NULL,
    AmenityId  tinyint NOT NULL,
    CONSTRAINT PK_PropertyAmenities PRIMARY KEY CLUSTERED (PropertyId, AmenityId),
    CONSTRAINT FK_PropertyAmenities_Properties FOREIGN KEY (PropertyId) REFERENCES dbo.Properties (Id) ON DELETE CASCADE,
    CONSTRAINT FK_PropertyAmenities_Amenities FOREIGN KEY (AmenityId) REFERENCES dbo.Amenities (Id)
);
GO

CREATE TABLE dbo.PropertyMedia (
    Id              bigint        IDENTITY(1,1) NOT NULL,
    PropertyId      bigint        NOT NULL,
    StorageKey      varchar(300)  NOT NULL,
    ContentType     varchar(64)   NOT NULL,
    ByteSize        int           NOT NULL,
    Width           int           NULL,
    Height          int           NULL,
    SortOrder       smallint      NOT NULL CONSTRAINT DF_PropertyMedia_Sort DEFAULT (0),
    IsPrimary       bit           NOT NULL CONSTRAINT DF_PropertyMedia_Primary DEFAULT (0),
    AltAr           nvarchar(200) NULL,
    CreatedAtUtc    datetime2(3)  NOT NULL CONSTRAINT DF_PropertyMedia_Created DEFAULT (SYSUTCDATETIME()),
    CreatedByUserId int           NULL,
    CONSTRAINT PK_PropertyMedia PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT FK_PropertyMedia_Properties FOREIGN KEY (PropertyId) REFERENCES dbo.Properties (Id) ON DELETE CASCADE,
    CONSTRAINT CK_PropertyMedia_Size CHECK (ByteSize > 0)
);
GO
CREATE UNIQUE INDEX UX_PropertyMedia_OnePrimary ON dbo.PropertyMedia (PropertyId) WHERE IsPrimary = 1;
GO
CREATE INDEX IX_PropertyMedia_Order ON dbo.PropertyMedia (PropertyId, SortOrder);
GO

/* Price and status changes are the two facts the office argues about later, so
   they get their own append-only history on top of the generic audit log. */
CREATE TABLE dbo.PropertyStatusHistory (
    Id              bigint        IDENTITY(1,1) NOT NULL,
    PropertyId      bigint        NOT NULL,
    OldStatus       varchar(16)   NULL,
    NewStatus       varchar(16)   NULL,
    OldPrice        decimal(14,2) NULL,
    NewPrice        decimal(14,2) NULL,
    Note            nvarchar(500) NULL,
    ChangedByUserId int           NULL,
    ChangedAtUtc    datetime2(3)  NOT NULL CONSTRAINT DF_PSH_Changed DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_PropertyStatusHistory PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT FK_PSH_Properties FOREIGN KEY (PropertyId) REFERENCES dbo.Properties (Id)
);
GO
CREATE INDEX IX_PSH_Property ON dbo.PropertyStatusHistory (PropertyId, ChangedAtUtc DESC);
GO

/* ============================ 4. demand side =============================== */

CREATE TABLE dbo.LeadSources (
    Id        smallint     IDENTITY(1,1) NOT NULL,
    Code      varchar(32)  NOT NULL,
    LabelAr   nvarchar(80) NOT NULL,
    LabelEn   nvarchar(80) NULL,
    Campaign  nvarchar(80) NULL,
    IsActive  bit          NOT NULL CONSTRAINT DF_LeadSources_Active DEFAULT (1),
    SortOrder smallint     NOT NULL CONSTRAINT DF_LeadSources_Sort DEFAULT (0),
    CONSTRAINT PK_LeadSources PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT UQ_LeadSources_Code UNIQUE (Code)
);
GO

/* The raw inbound event, stored before anyone qualifies it. Kept apart from Leads
   so a spam form, a WhatsApp click with no message and a real enquiry all land
   somewhere, and so lead quality can be measured against the form itself. */
CREATE TABLE dbo.Inquiries (
    Id              bigint         IDENTITY(1,1) NOT NULL,
    PublicReference varchar(24)    NOT NULL,
    Kind            varchar(24)    NOT NULL,
    PropertyId      bigint         NULL,
    ProjectId       int            NULL,
    FullName        nvarchar(160)  NULL,
    PhoneRaw        nvarchar(40)   NULL,
    PhoneE164       varchar(20)    NULL,
    Email           nvarchar(256)  NULL,
    Message         nvarchar(2000) NULL,
    BudgetMin       decimal(14,2)  NULL,
    BudgetMax       decimal(14,2)  NULL,
    BedroomsWanted  tinyint        NULL,
    SourceId        smallint       NULL,
    SourceDetail    nvarchar(300)  NULL,
    ConsentAtUtc    datetime2(3)   NULL,
    ConsentVersion  varchar(20)    NULL,
    UserAgentHash   char(64)       NULL,
    IpHash          char(64)       NULL,
    Status          varchar(16)    NOT NULL CONSTRAINT DF_Inquiries_Status DEFAULT ('new'),
    LeadId          bigint         NULL,
    CreatedAtUtc    datetime2(3)   NOT NULL CONSTRAINT DF_Inquiries_Created DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Inquiries PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT UQ_Inquiries_PublicReference UNIQUE (PublicReference),
    CONSTRAINT FK_Inquiries_Properties FOREIGN KEY (PropertyId) REFERENCES dbo.Properties (Id),
    CONSTRAINT FK_Inquiries_Projects FOREIGN KEY (ProjectId) REFERENCES dbo.Projects (Id),
    CONSTRAINT FK_Inquiries_Sources FOREIGN KEY (SourceId) REFERENCES dbo.LeadSources (Id),
    CONSTRAINT CK_Inquiries_Kind CHECK (Kind IN ('property_enquiry','buyer_request','owner_request','contact_message','whatsapp_click')),
    CONSTRAINT CK_Inquiries_Status CHECK (Status IN ('new','linked','duplicate','spam','discarded')),
    CONSTRAINT CK_Inquiries_Consent CHECK (Kind = 'whatsapp_click' OR ConsentAtUtc IS NOT NULL)
);
GO
CREATE INDEX IX_Inquiries_Created ON dbo.Inquiries (CreatedAtUtc DESC);
GO
CREATE INDEX IX_Inquiries_Unlinked ON dbo.Inquiries (Status, CreatedAtUtc DESC) WHERE LeadId IS NULL;
GO

CREATE TABLE dbo.Leads (
    Id                   bigint        IDENTITY(1,1) NOT NULL,
    ContactId            bigint        NOT NULL,
    Intent               varchar(16)   NOT NULL,
    Stage                varchar(16)   NOT NULL CONSTRAINT DF_Leads_Stage DEFAULT ('new'),
    PropertyId           bigint        NULL,
    ProjectId            int           NULL,
    SourceId             smallint      NULL,
    SourceDetail         nvarchar(300) NULL,
    BudgetMin            decimal(14,2) NULL,
    BudgetMax            decimal(14,2) NULL,
    BedroomsWanted       tinyint       NULL,
    AreaMinSqm           decimal(8,2)  NULL,
    PreferredLocationIds nvarchar(200) NULL,
    Timeline             varchar(24)   NULL,
    Requirements         nvarchar(max) NULL,
    AssignedAgentId      int           NULL,
    FirstResponseAtUtc   datetime2(3)  NULL,
    NextActionAtUtc      datetime2(3)  NULL,
    NextActionType       varchar(24)   NULL,
    StageChangedAtUtc    datetime2(3)  NOT NULL CONSTRAINT DF_Leads_StageChanged DEFAULT (SYSUTCDATETIME()),
    LostReasonCode       varchar(32)   NULL,
    ClosedAtUtc          datetime2(3)  NULL,
    RowVersion           rowversion    NOT NULL,
    CreatedAtUtc         datetime2(3)  NOT NULL CONSTRAINT DF_Leads_Created DEFAULT (SYSUTCDATETIME()),
    CreatedByUserId      int           NULL,
    UpdatedAtUtc         datetime2(3)  NOT NULL CONSTRAINT DF_Leads_Updated DEFAULT (SYSUTCDATETIME()),
    UpdatedByUserId      int           NULL,
    IsDeleted            bit           NOT NULL CONSTRAINT DF_Leads_Deleted DEFAULT (0),
    DeletedAtUtc         datetime2(3)  NULL,
    DeletedByUserId      int           NULL,
    CONSTRAINT PK_Leads PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT FK_Leads_Contacts FOREIGN KEY (ContactId) REFERENCES dbo.Contacts (Id),
    CONSTRAINT FK_Leads_Properties FOREIGN KEY (PropertyId) REFERENCES dbo.Properties (Id),
    CONSTRAINT FK_Leads_Projects FOREIGN KEY (ProjectId) REFERENCES dbo.Projects (Id),
    CONSTRAINT FK_Leads_Sources FOREIGN KEY (SourceId) REFERENCES dbo.LeadSources (Id),
    CONSTRAINT FK_Leads_Agents FOREIGN KEY (AssignedAgentId) REFERENCES dbo.Agents (Id),
    CONSTRAINT CK_Leads_Intent CHECK (Intent IN ('buy','rent','sell','invest','other')),
    CONSTRAINT CK_Leads_Stage CHECK (Stage IN ('new','contacted','qualified','viewing','offer','won','lost')),
    CONSTRAINT CK_Leads_LostReason CHECK (LostReasonCode IS NULL OR LostReasonCode IN
        ('price_too_high','chose_other_office','chose_other_property','financing_failed','no_response','not_ready','other')),
    CONSTRAINT CK_Leads_Closed CHECK ((CASE WHEN Stage IN ('won','lost') THEN 1 ELSE 0 END) =
                                     (CASE WHEN ClosedAtUtc IS NOT NULL THEN 1 ELSE 0 END)),
    CONSTRAINT CK_Leads_Budget CHECK (BudgetMin IS NULL OR BudgetMax IS NULL OR BudgetMin <= BudgetMax)
);
GO
CREATE INDEX IX_Leads_Queue ON dbo.Leads (Stage, NextActionAtUtc)
    INCLUDE (AssignedAgentId, ContactId)
    WHERE ClosedAtUtc IS NULL AND IsDeleted = 0;
GO
CREATE INDEX IX_Leads_Agent ON dbo.Leads (AssignedAgentId, Stage) WHERE IsDeleted = 0;
GO
CREATE INDEX IX_Leads_Property ON dbo.Leads (PropertyId) WHERE PropertyId IS NOT NULL AND IsDeleted = 0;
GO
CREATE INDEX IX_Leads_Contact ON dbo.Leads (ContactId);
GO

CREATE TABLE dbo.Activities (
    Id              bigint        IDENTITY(1,1) NOT NULL,
    LeadId          bigint        NULL,
    ContactId       bigint        NULL,
    PropertyId      bigint        NULL,
    Kind            varchar(16)   NOT NULL,
    Direction       varchar(8)    NULL,
    Body            nvarchar(max) NULL,
    OccurredAtUtc   datetime2(3)  NOT NULL CONSTRAINT DF_Activities_Occurred DEFAULT (SYSUTCDATETIME()),
    CreatedByUserId int           NULL,
    CreatedAtUtc    datetime2(3)  NOT NULL CONSTRAINT DF_Activities_Created DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Activities PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT FK_Activities_Leads FOREIGN KEY (LeadId) REFERENCES dbo.Leads (Id),
    CONSTRAINT FK_Activities_Contacts FOREIGN KEY (ContactId) REFERENCES dbo.Contacts (Id),
    CONSTRAINT FK_Activities_Properties FOREIGN KEY (PropertyId) REFERENCES dbo.Properties (Id),
    CONSTRAINT CK_Activities_Kind CHECK (Kind IN ('call','whatsapp','meeting','note','email','viewing','system')),
    CONSTRAINT CK_Activities_Direction CHECK (Direction IS NULL OR Direction IN ('in','out')),
    CONSTRAINT CK_Activities_Subject CHECK (LeadId IS NOT NULL OR ContactId IS NOT NULL OR PropertyId IS NOT NULL)
);
GO
CREATE INDEX IX_Activities_Lead ON dbo.Activities (LeadId, OccurredAtUtc DESC) WHERE LeadId IS NOT NULL;
GO
CREATE INDEX IX_Activities_Contact ON dbo.Activities (ContactId, OccurredAtUtc DESC) WHERE ContactId IS NOT NULL;
GO

/* The next action lives here as a real row so it can be rescheduled, snoozed
   with a reason and counted. Leads.NextActionAtUtc mirrors the earliest open one. */
CREATE TABLE dbo.Tasks (
    Id                bigint         IDENTITY(1,1) NOT NULL,
    LeadId            bigint         NULL,
    PropertyId        bigint         NULL,
    AssignedAgentId   int            NOT NULL,
    Type              varchar(24)    NOT NULL,
    Title             nvarchar(200)  NOT NULL,
    DueAtUtc          datetime2(3)   NOT NULL,
    Status            varchar(16)    NOT NULL CONSTRAINT DF_Tasks_Status DEFAULT ('open'),
    CompletedAtUtc    datetime2(3)   NULL,
    CompletedByUserId int            NULL,
    SnoozeReason      nvarchar(300)  NULL,
    Notes             nvarchar(1000) NULL,
    RowVersion        rowversion     NOT NULL,
    CreatedAtUtc      datetime2(3)   NOT NULL CONSTRAINT DF_Tasks_Created DEFAULT (SYSUTCDATETIME()),
    CreatedByUserId   int            NULL,
    UpdatedAtUtc      datetime2(3)   NOT NULL CONSTRAINT DF_Tasks_Updated DEFAULT (SYSUTCDATETIME()),
    UpdatedByUserId   int            NULL,
    CONSTRAINT PK_Tasks PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT FK_Tasks_Leads FOREIGN KEY (LeadId) REFERENCES dbo.Leads (Id),
    CONSTRAINT FK_Tasks_Properties FOREIGN KEY (PropertyId) REFERENCES dbo.Properties (Id),
    CONSTRAINT FK_Tasks_Agents FOREIGN KEY (AssignedAgentId) REFERENCES dbo.Agents (Id),
    CONSTRAINT CK_Tasks_Type CHECK (Type IN ('call','whatsapp','meeting','viewing','follow_up','document','other')),
    CONSTRAINT CK_Tasks_Status CHECK (Status IN ('open','done','cancelled')),
    CONSTRAINT CK_Tasks_Done CHECK ((CASE WHEN Status = 'done' THEN 1 ELSE 0 END) =
                                    (CASE WHEN CompletedAtUtc IS NOT NULL THEN 1 ELSE 0 END)),
    CONSTRAINT CK_Tasks_Subject CHECK (LeadId IS NOT NULL OR PropertyId IS NOT NULL)
);
GO
CREATE INDEX IX_Tasks_Due ON dbo.Tasks (AssignedAgentId, DueAtUtc) WHERE Status = 'open';
GO
CREATE INDEX IX_Tasks_Lead ON dbo.Tasks (LeadId, DueAtUtc) WHERE LeadId IS NOT NULL;
GO

CREATE TABLE dbo.Viewings (
    Id              bigint         IDENTITY(1,1) NOT NULL,
    LeadId          bigint         NOT NULL,
    PropertyId      bigint         NOT NULL,
    AgentId         int            NOT NULL,
    ScheduledAtUtc  datetime2(3)   NOT NULL,
    Outcome         varchar(16)    NOT NULL CONSTRAINT DF_Viewings_Outcome DEFAULT ('scheduled'),
    Feedback        nvarchar(1000) NULL,
    CompletedAtUtc  datetime2(3)   NULL,
    CreatedAtUtc    datetime2(3)   NOT NULL CONSTRAINT DF_Viewings_Created DEFAULT (SYSUTCDATETIME()),
    CreatedByUserId int            NULL,
    CONSTRAINT PK_Viewings PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT FK_Viewings_Leads FOREIGN KEY (LeadId) REFERENCES dbo.Leads (Id),
    CONSTRAINT FK_Viewings_Properties FOREIGN KEY (PropertyId) REFERENCES dbo.Properties (Id),
    CONSTRAINT FK_Viewings_Agents FOREIGN KEY (AgentId) REFERENCES dbo.Agents (Id),
    CONSTRAINT CK_Viewings_Outcome CHECK (Outcome IN ('scheduled','attended','no_show','cancelled'))
);
GO
CREATE INDEX IX_Viewings_Schedule ON dbo.Viewings (ScheduledAtUtc) INCLUDE (LeadId, PropertyId);
GO

CREATE TABLE dbo.Deals (
    Id                bigint         IDENTITY(1,1) NOT NULL,
    LeadId            bigint         NOT NULL,
    PropertyId        bigint         NULL,
    DealType          varchar(8)     NOT NULL,
    AgreedPrice       decimal(14,2)  NOT NULL,
    Currency          char(3)        NOT NULL CONSTRAINT DF_Deals_Currency DEFAULT ('EGP'),
    CommissionAmount  decimal(14,2)  NULL,
    CommissionPercent decimal(5,2)   NULL,
    ClosedAtUtc       datetime2(3)   NOT NULL,
    Notes             nvarchar(1000) NULL,
    RowVersion        rowversion     NOT NULL,
    CreatedAtUtc      datetime2(3)   NOT NULL CONSTRAINT DF_Deals_Created DEFAULT (SYSUTCDATETIME()),
    CreatedByUserId   int            NULL,
    UpdatedAtUtc      datetime2(3)   NOT NULL CONSTRAINT DF_Deals_Updated DEFAULT (SYSUTCDATETIME()),
    UpdatedByUserId   int            NULL,
    CONSTRAINT PK_Deals PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT UQ_Deals_Lead UNIQUE (LeadId),
    CONSTRAINT FK_Deals_Leads FOREIGN KEY (LeadId) REFERENCES dbo.Leads (Id),
    CONSTRAINT FK_Deals_Properties FOREIGN KEY (PropertyId) REFERENCES dbo.Properties (Id),
    CONSTRAINT CK_Deals_Type CHECK (DealType IN ('sale','rent')),
    CONSTRAINT CK_Deals_Price CHECK (AgreedPrice > 0)
);
GO

/* Inquiries is created before Leads, so the link is added here. */
ALTER TABLE dbo.Inquiries
    ADD CONSTRAINT FK_Inquiries_Leads FOREIGN KEY (LeadId) REFERENCES dbo.Leads (Id);
GO

/* ============================ 5. content and settings ====================== */

/* Every visitor-facing value that is still waiting on the owner lives here with a
   VerificationStatus, so the site can hide it or label it without a deploy. */
CREATE TABLE dbo.SiteSettings (
    SettingKey         varchar(100)   NOT NULL,
    GroupName          varchar(40)    NOT NULL,
    ValueText          nvarchar(2000) NULL,
    ValueType          varchar(16)    NOT NULL CONSTRAINT DF_SiteSettings_Type DEFAULT ('string'),
    IsPublic           bit            NOT NULL CONSTRAINT DF_SiteSettings_Public DEFAULT (1),
    VerificationStatus varchar(16)    NOT NULL CONSTRAINT DF_SiteSettings_Verif DEFAULT ('Unverified'),
    DescriptionAr      nvarchar(400)  NULL,
    UpdatedAtUtc       datetime2(3)   NOT NULL CONSTRAINT DF_SiteSettings_Updated DEFAULT (SYSUTCDATETIME()),
    UpdatedByUserId    int            NULL,
    CONSTRAINT PK_SiteSettings PRIMARY KEY CLUSTERED (SettingKey),
    CONSTRAINT CK_SiteSettings_Type CHECK (ValueType IN ('string','number','boolean','json','phone','url','color')),
    CONSTRAINT CK_SiteSettings_Verif CHECK (VerificationStatus IN ('Confirmed','Probable','Unverified','NotPublished'))
);
GO

CREATE TABLE dbo.ContentBlocks (
    Id                 int           IDENTITY(1,1) NOT NULL,
    BlockKey           varchar(100)  NOT NULL,
    Locale             varchar(8)    NOT NULL CONSTRAINT DF_ContentBlocks_Locale DEFAULT ('ar'),
    Title              nvarchar(200) NULL,
    BodyHtml           nvarchar(max) NULL,
    IsPublished        bit           NOT NULL CONSTRAINT DF_ContentBlocks_Published DEFAULT (0),
    VerificationStatus varchar(16)   NOT NULL CONSTRAINT DF_ContentBlocks_Verif DEFAULT ('Unverified'),
    UpdatedAtUtc       datetime2(3)  NOT NULL CONSTRAINT DF_ContentBlocks_Updated DEFAULT (SYSUTCDATETIME()),
    UpdatedByUserId    int           NULL,
    CONSTRAINT PK_ContentBlocks PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT UQ_ContentBlocks_Key_Locale UNIQUE (BlockKey, Locale),
    CONSTRAINT CK_ContentBlocks_Verif CHECK (VerificationStatus IN ('Confirmed','Probable','Unverified'))
);
GO

/* ============================ 6. plumbing ================================== */

CREATE TABLE dbo.AuditLog (
    Id              bigint        IDENTITY(1,1) NOT NULL,
    TableName       varchar(64)   NOT NULL,
    RowId           varchar(64)   NOT NULL,
    Action          varchar(16)   NOT NULL,
    ChangedByUserId int           NULL,
    ChangedAtUtc    datetime2(3)  NOT NULL CONSTRAINT DF_AuditLog_Changed DEFAULT (SYSUTCDATETIME()),
    IpHash          char(64)      NULL,
    DiffJson        nvarchar(max) NULL,
    CONSTRAINT PK_AuditLog PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT CK_AuditLog_Action CHECK (Action IN ('insert','update','soft_delete','restore','export','login','login_failed'))
);
GO
CREATE INDEX IX_AuditLog_Row ON dbo.AuditLog (TableName, RowId, ChangedAtUtc DESC);
GO
CREATE INDEX IX_AuditLog_User ON dbo.AuditLog (ChangedByUserId, ChangedAtUtc DESC);
GO

/* One row per notification that must survive a failed send. v1 uses it for the
   unassigned-lead escalation; phase 5 reuses it for WhatsApp templates. */
CREATE TABLE dbo.OutboxMessages (
    Id             bigint         IDENTITY(1,1) NOT NULL,
    Type           varchar(60)    NOT NULL,
    PayloadJson    nvarchar(max)  NOT NULL,
    CreatedAtUtc   datetime2(3)   NOT NULL CONSTRAINT DF_Outbox_Created DEFAULT (SYSUTCDATETIME()),
    ProcessedAtUtc datetime2(3)   NULL,
    Attempts       smallint       NOT NULL CONSTRAINT DF_Outbox_Attempts DEFAULT (0),
    LastError      nvarchar(1000) NULL,
    CONSTRAINT PK_OutboxMessages PRIMARY KEY CLUSTERED (Id)
);
GO
CREATE INDEX IX_Outbox_Pending ON dbo.OutboxMessages (CreatedAtUtc) WHERE ProcessedAtUtc IS NULL;
GO

/* Reference codes are handed out from here in a transaction, not from a sequence,
   so a rolled-back insert does not leave a visible gap that looks like a deleted
   record to a customer holding a printed flyer. */
CREATE TABLE dbo.NumberSequences (
    Name      varchar(40) NOT NULL,
    NextValue int         NOT NULL,
    CONSTRAINT PK_NumberSequences PRIMARY KEY CLUSTERED (Name)
);
GO

/* ============================ 7. integrity rules =========================== */

/* A property with an open lead or a closed deal is history, not a mistake.
   Block the hard delete so a cascade can never erase a sale. */
CREATE OR ALTER TRIGGER dbo.TR_Properties_BlockHardDelete
ON dbo.Properties
INSTEAD OF DELETE
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM deleted d
               JOIN dbo.Leads l ON l.PropertyId = d.Id
               WHERE l.ClosedAtUtc IS NULL AND l.IsDeleted = 0)
       OR EXISTS (SELECT 1 FROM deleted d
                  JOIN dbo.Deals dl ON dl.PropertyId = d.Id)
    BEGIN
        THROW 51000, N'Property has open leads or deals and cannot be deleted. Withdraw it instead.', 1;
    END;
    DELETE p FROM dbo.Properties p JOIN deleted d ON d.Id = p.Id;
END;
GO

/* Keep Leads.NextActionAtUtc in step with its tasks inside the database, so a
   screen that forgets to recompute it cannot hide a lead from the daily list. */
CREATE OR ALTER TRIGGER dbo.TR_Tasks_SyncLeadNextAction
ON dbo.Tasks
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    ;WITH affected AS (
        SELECT LeadId FROM inserted WHERE LeadId IS NOT NULL
        UNION
        SELECT LeadId FROM deleted  WHERE LeadId IS NOT NULL
    )
    UPDATE l
       SET l.NextActionAtUtc = x.NextDue,
           l.NextActionType  = x.NextType,
           l.UpdatedAtUtc    = SYSUTCDATETIME()
      FROM dbo.Leads l
      JOIN affected a ON a.LeadId = l.Id
     OUTER APPLY (SELECT TOP (1) t.DueAtUtc AS NextDue, t.Type AS NextType
                    FROM dbo.Tasks t
                   WHERE t.LeadId = l.Id AND t.Status = 'open'
                   ORDER BY t.DueAtUtc) x;
END;
GO

/* ============================ 8. public read model ========================= */

/* The website reads this view and nothing else. It withholds the owner contact,
   the door-level address and the internal assignment. */
CREATE OR ALTER VIEW dbo.vw_PublicProperties
AS
SELECT p.Id,
       p.ReferenceCode,
       p.Slug,
       p.TitleAr,
       p.TitleEn,
       p.DescriptionAr,
       p.ListingType,
       p.Status,
       p.Price,
       p.Currency,
       p.RentPeriod,
       pt.Code    AS PropertyTypeCode,
       pt.LabelAr AS PropertyTypeLabelAr,
       l.Id       AS LocationId,
       l.NameAr   AS LocationNameAr,
       p.Latitude,
       p.Longitude,
       p.AreaSqm,
       p.Bedrooms,
       p.Bathrooms,
       p.Floor,
       p.FloorsTotal,
       p.Finishing,
       p.DeliveryStatus,
       p.ProjectId,
       p.PublishedAtUtc,
       p.UpdatedAtUtc,
       (SELECT TOP (1) m.StorageKey FROM dbo.PropertyMedia m
         WHERE m.PropertyId = p.Id ORDER BY m.IsPrimary DESC, m.SortOrder) AS PrimaryImageKey
  FROM dbo.Properties p
  JOIN dbo.PropertyTypes pt ON pt.Id = p.PropertyTypeId
  JOIN dbo.Locations l      ON l.Id = p.LocationId
 WHERE p.IsDeleted = 0
   AND p.Status IN ('available','reserved')
   AND p.PublishedAtUtc IS NOT NULL;
GO

/* ============================ 9. seed data ================================= */

INSERT INTO dbo.Roles (Code, NameAr, Description, IsSystem) VALUES
 ('owner',     N'المالك',       N'صلاحيات كاملة وإدارة المستخدمين', 1),
 ('manager',   N'مدير المكتب',  N'كل العملاء والعقارات وإعادة التوزيع', 1),
 ('agent',     N'وسيط عقاري',   N'عملاؤه وعقاراته فقط', 1),
 ('assistant', N'مساعد إدخال',  N'إدخال بيانات بدون حذف أو نشر', 1);

INSERT INTO dbo.Permissions (Code, Module, NameAr) VALUES
 ('properties.read',    'properties', N'عرض العقارات'),
 ('properties.write',   'properties', N'إضافة وتعديل العقارات'),
 ('properties.publish', 'properties', N'نشر وإخفاء العقار'),
 ('media.upload',       'properties', N'رفع الصور'),
 ('contacts.read',      'crm',        N'عرض العملاء'),
 ('leads.read',         'crm',        N'عرض الطلبات'),
 ('leads.write',        'crm',        N'تعديل الطلبات والأنشطة'),
 ('leads.assign',       'crm',        N'إعادة توزيع الطلبات'),
 ('deals.write',        'crm',        N'تسجيل الصفقات'),
 ('reports.read',       'reports',    N'عرض التقارير'),
 ('export.run',         'reports',    N'تصدير البيانات'),
 ('users.manage',       'admin',      N'إدارة المستخدمين والصلاحيات'),
 ('settings.manage',    'admin',      N'إدارة الإعدادات والمحتوى'),
 ('audit.read',         'admin',      N'عرض سجل التغييرات');

INSERT INTO dbo.RolePermissions (RoleId, PermissionId)
SELECT r.Id, p.Id FROM dbo.Roles r CROSS JOIN dbo.Permissions p WHERE r.Code = 'owner';

INSERT INTO dbo.RolePermissions (RoleId, PermissionId)
SELECT r.Id, p.Id FROM dbo.Roles r JOIN dbo.Permissions p
  ON p.Code IN ('properties.read','properties.write','properties.publish','media.upload',
                'contacts.read','leads.read','leads.write','leads.assign','deals.write',
                'reports.read','export.run')
WHERE r.Code = 'manager';

INSERT INTO dbo.RolePermissions (RoleId, PermissionId)
SELECT r.Id, p.Id FROM dbo.Roles r JOIN dbo.Permissions p
  ON p.Code IN ('properties.read','properties.write','media.upload','contacts.read',
                'leads.read','leads.write','deals.write')
WHERE r.Code = 'agent';

INSERT INTO dbo.RolePermissions (RoleId, PermissionId)
SELECT r.Id, p.Id FROM dbo.Roles r JOIN dbo.Permissions p
  ON p.Code IN ('properties.read','properties.write','media.upload','contacts.read','leads.read')
WHERE r.Code = 'assistant';

INSERT INTO dbo.PropertyTypes (Code, LabelAr, LabelEn, SortOrder) VALUES
 ('apartment',  N'شقة',        'Apartment',  1),
 ('villa',      N'فيلا',       'Villa',      2),
 ('townhouse',  N'تاون هاوس',  'Townhouse',  3),
 ('duplex',     N'دوبلكس',     'Duplex',     4),
 ('building',   N'عمارة',      'Building',   5),
 ('commercial', N'تجاري',      'Commercial', 6),
 ('office',     N'مكتب إداري', 'Office',     7),
 ('shop',       N'محل',        'Shop',       8),
 ('land',       N'أرض',        'Land',       9),
 ('chalet',     N'شاليه',      'Chalet',    10),
 ('other',      N'أخرى',       'Other',     11);

/* Amenities come from the one ad whose amenity block was readable in the research
   (property_inventory.csv P-001). Anything else the office adds itself. */
INSERT INTO dbo.Amenities (Code, LabelAr) VALUES
 ('elevator',       N'مصعد'),
 ('garden',         N'حديقة'),
 ('driver_room',    N'غرفة سائق'),
 ('basement_store', N'بدروم أو مخزن'),
 ('central_ac',     N'تكييف مركزي'),
 ('maid_room',      N'غرفة خادمة'),
 ('private_garage', N'جراج خاص'),
 ('pool',           N'حمام سباحة'),
 ('guard',          N'أمن وحراسة');

INSERT INTO dbo.LeadSources (Code, LabelAr, LabelEn, SortOrder) VALUES
 ('website_form',   N'نموذج الموقع',  'Website form',  1),
 ('whatsapp_click', N'واتساب',        'WhatsApp',      2),
 ('phone_call',     N'مكالمة هاتفية', 'Phone call',    3),
 ('walk_in',        N'زيارة للمكتب',  'Walk-in',       4),
 ('facebook',       N'فيسبوك',        'Facebook',      5),
 ('google_maps',    N'جوجل مابس',     'Google Maps',   6),
 ('classifieds',    N'إعلانات مبوبة', 'Classifieds',   7),
 ('referral',       N'توصية من عميل', 'Referral',      8),
 ('other',          N'أخرى',          'Other',         9);

/* Only places the research actually saw. The owner completes the list. */
INSERT INTO dbo.Locations (ParentId, Kind, NameAr, NameEn, VerificationStatus) VALUES
 (NULL, 'city', N'المحلة الكبرى', 'El Mahalla El Kubra', 'Confirmed');
DECLARE @city int = SCOPE_IDENTITY();
INSERT INTO dbo.Locations (ParentId, Kind, NameAr, NameEn, VerificationStatus) VALUES
 (@city, 'street',   N'شارع شكري القواتلي',  N'Shokry El Quowwatly St',  'Confirmed'),
 (@city, 'street',   N'شارع الإنتاج',        N'El Entag St',             'Observed'),
 (@city, 'street',   N'شارع المأمون',        N'El Maamoun St',           'Observed'),
 (@city, 'street',   N'شارع الشيخ محمد سلمى', N'Sheikh Mohamed Salma St', 'Observed'),
 (@city, 'district', N'المشحمة',             N'El Mashhama',             'Observed');

/* The flags that keep an unconfirmed identity out of production copy. */
INSERT INTO dbo.SiteSettings (SettingKey, GroupName, ValueText, ValueType, IsPublic, VerificationStatus, DescriptionAr) VALUES
 ('identity.status',            'identity', N'Probable',          'string',  1, 'Probable',   N'حالة تأكيد هوية الشركة'),
 ('identity.tradingNameAr',     'identity', N'مرسيليا',   'string',  1, 'Probable',   N'الاسم التجاري بالعربي'),
 ('identity.tradingNameEn',     'identity', N'Marseilia Real Estate', 'string',  1, 'Probable',   N'الاسم التجاري بالإنجليزي'),
 ('identity.legalName',         'identity', NULL,                 'string',  0, 'Unverified', N'الاسم القانوني، غير منشور'),
 ('identity.marseiliaRelation', 'identity', NULL,                 'string',  0, 'Unverified', N'طبيعة العلاقة بمرسيليا'),
 ('contact.phoneMobile',        'contact',  N'01066675512',       'phone',   1, 'Probable',   N'موبايل البريف، منشور أيضًا لفرع مرسيليا'),
 ('contact.phoneLandline',      'contact',  N'0402253301',        'phone',   1, 'Probable',   N'أرضي اللافتة'),
 ('contact.whatsapp',           'contact',  NULL,                 'phone',   1, 'Unverified', N'رقم واتساب الرسمي'),
 ('contact.addressAr',          'contact',  N'شارع شكري القواتلي، المحلة الكبرى، الغربية', 'string', 1, 'Confirmed', N'الشارع فقط، بدون رقم عقار'),
 ('contact.lat',                'contact',  N'30.976935',         'number',  1, 'Confirmed',  N'إحداثيات اللافتة'),
 ('contact.lng',                'contact',  N'31.1707868',        'number',  1, 'Confirmed',  N'إحداثيات اللافتة'),
 ('contact.hours',              'contact',  NULL,                 'json',    1, 'Unverified', N'مواعيد العمل غير منشورة'),
 ('brand.logoAssetId',          'flags',    NULL,                 'string',  1, 'Unverified', N'لا نستخدم اللوجو قبل إذن مكتوب'),
 ('flags.identityConfirmed',    'flags',    N'false',              'boolean', 1, 'Confirmed',  N'مفتاح إخفاء كل ما هو غير مؤكد'),
 ('seo.siteName',               'seo',      N'مرسيليا المحلة الكبرى', 'string', 1, 'Probable', N'اسم الموقع مع المدينة لتفادي تشابه الأسماء');

INSERT INTO dbo.NumberSequences (Name, NextValue) VALUES ('property_reference', 1001), ('inquiry_reference', 1);
GO

PRINT N'Schema created. Next: dotnet ef migrations add InitialCreate against this database.';
GO
