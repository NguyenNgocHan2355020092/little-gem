-- Run as a database administrator after migration 05. Creates only a role, never a password/login.
USE [LittleGem];
GO
IF DATABASE_PRINCIPAL_ID('little_gem_app') IS NULL CREATE ROLE little_gem_app;
GRANT SELECT ON SCHEMA::dbo TO little_gem_app;
GRANT INSERT,UPDATE ON dbo.Customers TO little_gem_app;
GRANT INSERT,UPDATE,DELETE ON dbo.CustomerCredentials TO little_gem_app;
GRANT INSERT,UPDATE ON dbo.CustomerSessions TO little_gem_app;
GRANT UPDATE ON dbo.PasswordResetTokens TO little_gem_app;
GRANT INSERT,UPDATE ON dbo.Products TO little_gem_app;
GRANT INSERT,UPDATE,DELETE ON dbo.ProductImages TO little_gem_app;
GRANT INSERT,UPDATE,DELETE ON dbo.ProductCollections TO little_gem_app;
GRANT INSERT,UPDATE,DELETE ON dbo.ProductStoryBlocks TO little_gem_app;
GRANT INSERT,UPDATE ON dbo.ShippingRegions TO little_gem_app;
GRANT INSERT,UPDATE ON dbo.Orders TO little_gem_app;
GRANT INSERT ON dbo.OrderItems TO little_gem_app;
GRANT INSERT ON dbo.OrderStatusHistory TO little_gem_app;
GRANT INSERT,UPDATE ON dbo.Payments TO little_gem_app;
GRANT INSERT ON dbo.InventoryMovements TO little_gem_app;
GRANT INSERT ON dbo.AuditEvents TO little_gem_app;
DENY UPDATE,DELETE ON dbo.AuditEvents TO little_gem_app;
DENY UPDATE,DELETE ON dbo.InventoryMovements TO little_gem_app;
DENY UPDATE,DELETE ON dbo.OrderItems TO little_gem_app;
DENY UPDATE,DELETE ON dbo.OrderStatusHistory TO little_gem_app;
-- After creating a dedicated SQL Login securely in your SQL client, map it to a database user:
-- CREATE USER [little_gem_app_user] FOR LOGIN [little_gem_app_user];
-- ALTER ROLE little_gem_app ADD MEMBER [little_gem_app_user];
GO
