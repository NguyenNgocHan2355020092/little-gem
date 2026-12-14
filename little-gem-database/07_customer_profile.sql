-- Additive, rerunnable migration. Run as database administrator after 06.
USE [LittleGem];
GO
SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF COL_LENGTH('dbo.Customers', 'Gender') IS NULL
    ALTER TABLE dbo.Customers ADD Gender varchar(10) NULL;
IF COL_LENGTH('dbo.Customers', 'DateOfBirth') IS NULL
    ALTER TABLE dbo.Customers ADD DateOfBirth date NULL;
GRANT INSERT,UPDATE,DELETE ON dbo.CustomerAddresses TO little_gem_app;
IF NOT EXISTS (SELECT 1 FROM dbo.SchemaVersions WHERE VersionNumber=3)
    INSERT dbo.SchemaVersions(VersionNumber,Description) VALUES(3,N'Customer profile and saved delivery addresses');
COMMIT;
GO
