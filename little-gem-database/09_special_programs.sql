-- Run after 06_app_permissions.sql. ProductId stays stable when a code or slug changes.
USE [LittleGem];
GO
SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF OBJECT_ID(N'dbo.SpecialPrograms', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.SpecialPrograms (
        ProgramId bigint IDENTITY PRIMARY KEY,
        ProductId bigint NOT NULL REFERENCES dbo.Products(ProductId),
        BannerUrl nvarchar(1000) NOT NULL CHECK (LEN(TRIM(BannerUrl)) > 0),
        SortOrder int NOT NULL DEFAULT 0 CHECK (SortOrder >= 0),
        IsActive bit NOT NULL DEFAULT 1,
        RowVersion rowversion NOT NULL
    );
END;
GRANT SELECT, INSERT, UPDATE ON dbo.SpecialPrograms TO little_gem_app;
IF NOT EXISTS (SELECT 1 FROM dbo.SchemaVersions WHERE VersionNumber=4)
    INSERT dbo.SchemaVersions(VersionNumber,Description) VALUES(4,N'Homepage special programs');
COMMIT;
GO
