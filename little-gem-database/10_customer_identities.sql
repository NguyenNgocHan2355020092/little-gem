-- Run after 06_app_permissions.sql. Existing accounts remain password-only.
USE [LittleGem];
GO
SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF OBJECT_ID(N'dbo.CustomerIdentities', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.CustomerIdentities (
        Provider varchar(12) NOT NULL CHECK (Provider IN ('google','facebook')),
        Subject varchar(255) COLLATE Latin1_General_100_BIN2 NOT NULL,
        CustomerId bigint NOT NULL REFERENCES dbo.Customers(CustomerId),
        CreatedAt datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_CustomerIdentities PRIMARY KEY (Provider, Subject),
        CONSTRAINT UQ_CustomerIdentities_Customer UNIQUE (CustomerId, Provider)
    );
END;
GRANT SELECT, INSERT ON dbo.CustomerIdentities TO little_gem_app;
IF NOT EXISTS (SELECT 1 FROM dbo.SchemaVersions WHERE VersionNumber=5)
    INSERT dbo.SchemaVersions(VersionNumber,Description) VALUES(5,N'Customer Google and Facebook sign-in');
COMMIT;
GO
