-- Run after 12_account_carts.sql. No changes to customers or past orders.
USE [LittleGem];
GO
SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF OBJECT_ID(N'dbo.ProductReviews', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ProductReviews (
        ReviewId bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_ProductReviews PRIMARY KEY,
        ProductId bigint NOT NULL,
        CustomerId bigint NOT NULL CONSTRAINT FK_ProductReviews_Customer REFERENCES dbo.Customers(CustomerId),
        OrderId bigint NOT NULL,
        Rating tinyint NOT NULL CONSTRAINT CK_ProductReviews_Rating CHECK (Rating BETWEEN 1 AND 5),
        Comment nvarchar(1000) NULL,
        CreatedAt datetime2(3) NOT NULL CONSTRAINT DF_ProductReviews_CreatedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT UQ_ProductReviews_Buyer UNIQUE (ProductId, CustomerId),
        CONSTRAINT FK_ProductReviews_Item FOREIGN KEY (OrderId, ProductId)
            REFERENCES dbo.OrderItems(OrderId, ProductId)
    );
    CREATE INDEX IX_ProductReviews_Newest ON dbo.ProductReviews(ProductId, ReviewId DESC) INCLUDE (Rating);
END;
GRANT INSERT ON dbo.ProductReviews TO little_gem_app;
IF NOT EXISTS (SELECT 1 FROM dbo.SchemaVersions WHERE VersionNumber = 8)
    INSERT dbo.SchemaVersions(VersionNumber, Description) VALUES (8, N'Verified product reviews');
COMMIT;
GO
