-- Carts and CartItems are part of 01_schema.sql. No data import from shared devices.
USE [LittleGem];
GO
SET XACT_ABORT ON;
BEGIN TRANSACTION;
GRANT INSERT ON dbo.Carts TO little_gem_app;
GRANT INSERT, UPDATE, DELETE ON dbo.CartItems TO little_gem_app;
IF NOT EXISTS (SELECT 1 FROM dbo.SchemaVersions WHERE VersionNumber = 7)
    INSERT dbo.SchemaVersions(VersionNumber, Description) VALUES (7, N'Account shopping carts');
COMMIT;
GO
