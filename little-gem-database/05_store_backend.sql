-- Migration 2: run after 00, 01, 02. Back up first; never rerun baseline 01.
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
IF EXISTS (SELECT 1 FROM dbo.SchemaVersions WHERE VersionNumber = 2) RETURN;
BEGIN TRY
 BEGIN TRANSACTION;
 ALTER TABLE dbo.Customers ADD AccountRole varchar(10) NOT NULL CONSTRAINT DF_Customers_Role DEFAULT 'customer', DeletedAt datetime2(3) NULL;
 -- Compile references to the new column only after ALTER TABLE has executed.
 EXEC(N'ALTER TABLE dbo.Customers ADD CONSTRAINT CK_Customers_Role CHECK(AccountRole IN (''owner'',''seller'',''customer''))');
 EXEC(N'CREATE UNIQUE INDEX UX_Customers_OneOwner ON dbo.Customers(AccountRole) WHERE AccountRole = ''owner''');
 CREATE TABLE dbo.AuditEvents (
  AuditId bigint IDENTITY PRIMARY KEY,
  ActorId bigint NOT NULL REFERENCES dbo.Customers(CustomerId),
  ActorName nvarchar(200) NOT NULL,
  Action varchar(80) NOT NULL,
  EntityId nvarchar(100) NOT NULL,
  Details nvarchar(2000) NOT NULL,
  CreatedAt datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
 );
 CREATE INDEX IX_AuditEvents_Date ON dbo.AuditEvents(AuditId DESC);
 CREATE TABLE dbo.ShippingRegions (
  RegionId int IDENTITY PRIMARY KEY,
  RegionName nvarchar(100) NOT NULL UNIQUE,
  Fee decimal(12,0) NOT NULL CHECK(Fee >= 0 AND Fee <= 9999999999),
  IsActive bit NOT NULL DEFAULT 1,
  RowVersion rowversion NOT NULL
 );
 -- Historical USD amounts remain USD: never silently relabel prices.
 ALTER TABLE dbo.Products DROP CONSTRAINT CK_Products_Currency, DF_Products_Currency;
 ALTER TABLE dbo.Products ADD CONSTRAINT CK_Products_Currency CHECK(Currency IN ('USD','VND')), CONSTRAINT DF_Products_Currency DEFAULT 'VND' FOR Currency;
 ALTER TABLE dbo.Orders DROP CONSTRAINT CK_Orders_Currency, DF_Orders_Currency;
 ALTER TABLE dbo.Orders ADD CONSTRAINT CK_Orders_Currency CHECK(Currency IN ('USD','VND')), CONSTRAINT DF_Orders_Currency DEFAULT 'VND' FOR Currency;
 ALTER TABLE dbo.Payments DROP CONSTRAINT CK_Payments_Currency, DF_Payments_Currency;
 ALTER TABLE dbo.Payments ADD CONSTRAINT CK_Payments_Currency CHECK(Currency IN ('USD','VND')), CONSTRAINT DF_Payments_Currency DEFAULT 'VND' FOR Currency;
 ALTER TABLE dbo.Invoices DROP CONSTRAINT CK_Invoices_Currency, DF_Invoices_Currency;
 ALTER TABLE dbo.Invoices ADD CONSTRAINT CK_Invoices_Currency CHECK(Currency IN ('USD','VND')), CONSTRAINT DF_Invoices_Currency DEFAULT 'VND' FOR Currency;
 ALTER TABLE dbo.ShippingMethods DROP CONSTRAINT CK_ShippingMethods_Currency, DF_ShippingMethods_Currency;
 ALTER TABLE dbo.ShippingMethods ADD CONSTRAINT CK_ShippingMethods_Currency CHECK(Currency IN ('USD','VND')), CONSTRAINT DF_ShippingMethods_Currency DEFAULT 'VND' FOR Currency;
 INSERT dbo.ShippingMethods(ShippingMethodCode,DisplayName,Currency) VALUES('vn-regional',N'Giao hàng Việt Nam theo khu vực','VND');
 -- Explicit owner must reprice legacy products before they enter the VND storefront.
 UPDATE dbo.Products SET ProductStatus='archived',UpdatedAt=SYSUTCDATETIME() WHERE Currency='USD';
 INSERT dbo.SchemaVersions(VersionNumber,Description) VALUES(2,N'Accounts, immutable audit references, VND and regional COD shipping');
 COMMIT;
END TRY
BEGIN CATCH
 IF XACT_STATE() <> 0 ROLLBACK;
 THROW;
END CATCH;
GO
