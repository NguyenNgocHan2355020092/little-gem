-- Run after 09_special_programs.sql. Retain product IDs for orders and stock reversals.
USE [LittleGem];
GO
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET NUMERIC_ROUNDABORT OFF;
IF EXISTS (SELECT 1 FROM dbo.SchemaVersions WHERE VersionNumber = 6) RETURN;

BEGIN TRY
    BEGIN TRANSACTION;
    ALTER TABLE dbo.Products ADD DeletedAt datetime2(3) NULL;
    ALTER TABLE dbo.SpecialPrograms ADD DeletedAt datetime2(3) NULL;

    -- Compile references to the new columns after ALTER TABLE.
    EXEC(N'ALTER TABLE dbo.Products ADD CONSTRAINT CK_Products_Deleted
           CHECK (DeletedAt IS NULL OR ProductStatus = ''archived'')');
    EXEC(N'ALTER TABLE dbo.SpecialPrograms ADD CONSTRAINT CK_SpecialPrograms_Deleted
           CHECK (DeletedAt IS NULL OR IsActive = 0)');

    -- Allow a replacement product to reuse the SKU and URL, without changing old records.
    EXEC(N'CREATE UNIQUE INDEX UX_Products_Code ON dbo.Products(ProductCode) WHERE DeletedAt IS NULL');
    EXEC(N'CREATE UNIQUE INDEX UX_Products_Slug ON dbo.Products(Slug) WHERE DeletedAt IS NULL');
    ALTER TABLE dbo.Products DROP CONSTRAINT UQ_Products_Code, UQ_Products_Slug;

    INSERT dbo.SchemaVersions(VersionNumber, Description) VALUES (6, N'Product and special program deletion');
    COMMIT;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK;
    THROW;
END CATCH;
GO
