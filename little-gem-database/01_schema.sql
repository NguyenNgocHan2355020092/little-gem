-- Initial migration: run once against LittleGem after 00_create_database.sql.
-- Reference data only. No demo prices, customer data, passwords or products.
USE [LittleGem];
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET NUMERIC_ROUNDABORT OFF;

IF OBJECT_ID(N'dbo.SchemaVersions', N'U') IS NOT NULL
    THROW 51000, 'Initial schema already exists. Use a new migration; do not rerun this file.', 1;

BEGIN TRY
    BEGIN TRANSACTION;

    CREATE TABLE dbo.SchemaVersions (
        VersionNumber int NOT NULL CONSTRAINT PK_SchemaVersions PRIMARY KEY,
        Description nvarchar(200) NOT NULL,
        AppliedAt datetime2(3) NOT NULL CONSTRAINT DF_SchemaVersions_AppliedAt DEFAULT SYSUTCDATETIME()
    );

    CREATE TABLE dbo.Categories (
        CategoryCode varchar(20) NOT NULL CONSTRAINT PK_Categories PRIMARY KEY,
        DisplayName nvarchar(100) NOT NULL,
        CONSTRAINT CK_Categories_Code CHECK (CategoryCode IN ('necklace', 'bracelet', 'earrings'))
    );

    CREATE TABLE dbo.Elements (
        ElementCode varchar(10) NOT NULL CONSTRAINT PK_Elements PRIMARY KEY,
        VietnameseName nvarchar(20) NOT NULL,
        Pinyin nvarchar(20) NOT NULL,
        DisplayColor char(7) NULL,
        CONSTRAINT CK_Elements_Code CHECK (ElementCode IN ('kim', 'moc', 'thuy', 'hoa', 'tho')),
        CONSTRAINT CK_Elements_Color CHECK (DisplayColor IS NULL OR
            (LEFT(DisplayColor, 1) = '#' AND SUBSTRING(DisplayColor, 2, 6) COLLATE Latin1_General_100_BIN2 NOT LIKE '%[^0-9A-Fa-f]%'))
    );

    CREATE TABLE dbo.Collections (
        CollectionCode varchar(20) NOT NULL CONSTRAINT PK_Collections PRIMARY KEY,
        DisplayName nvarchar(100) NOT NULL,
        CONSTRAINT CK_Collections_Code CHECK (CollectionCode IN ('bestSelling', 'justArrived'))
    );

    CREATE TABLE dbo.Products (
        ProductId bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_Products PRIMARY KEY,
        ProductCode varchar(50) NOT NULL CONSTRAINT UQ_Products_Code UNIQUE,
        Slug varchar(160) NOT NULL CONSTRAINT UQ_Products_Slug UNIQUE,
        DisplayName nvarchar(200) NOT NULL,
        PhoneticName nvarchar(200) NULL,
        CategoryCode varchar(20) NOT NULL CONSTRAINT FK_Products_Category REFERENCES dbo.Categories(CategoryCode),
        ElementCode varchar(10) NOT NULL CONSTRAINT FK_Products_Element REFERENCES dbo.Elements(ElementCode),
        Material nvarchar(500) NOT NULL,
        ListPrice decimal(12,2) NOT NULL,
        SalePrice decimal(12,2) NULL,
        Currency char(3) NOT NULL CONSTRAINT DF_Products_Currency DEFAULT 'USD',
        StockQuantity int NOT NULL CONSTRAINT DF_Products_Stock DEFAULT 0,
        ProductStatus varchar(10) NOT NULL CONSTRAINT DF_Products_Status DEFAULT 'draft',
        CreatedAt datetime2(3) NOT NULL CONSTRAINT DF_Products_CreatedAt DEFAULT SYSUTCDATETIME(),
        UpdatedAt datetime2(3) NOT NULL CONSTRAINT DF_Products_UpdatedAt DEFAULT SYSUTCDATETIME(),
        RowVersion rowversion NOT NULL,
        CONSTRAINT CK_Products_Text CHECK (LEN(LTRIM(RTRIM(ProductCode))) > 0 AND LEN(LTRIM(RTRIM(DisplayName))) > 0 AND LEN(LTRIM(RTRIM(Material))) > 0),
        CONSTRAINT CK_Products_Slug CHECK (LEN(Slug) > 0 AND Slug COLLATE Latin1_General_100_BIN2 NOT LIKE '%[^a-z0-9-]%'),
        CONSTRAINT CK_Products_Phonetic CHECK (PhoneticName IS NULL OR LEN(LTRIM(RTRIM(PhoneticName))) > 0),
        CONSTRAINT CK_Products_Price CHECK (ListPrice > 0 AND (SalePrice IS NULL OR (SalePrice > 0 AND SalePrice < ListPrice))),
        CONSTRAINT CK_Products_Currency CHECK (Currency = 'USD'),
        CONSTRAINT CK_Products_Stock CHECK (StockQuantity >= 0),
        CONSTRAINT CK_Products_Status CHECK (ProductStatus IN ('draft', 'active', 'archived'))
    );
    CREATE INDEX IX_Products_CategoryStatus ON dbo.Products(CategoryCode, ProductStatus, ProductId);
    CREATE INDEX IX_Products_ElementStatus ON dbo.Products(ElementCode, ProductStatus, ProductId);

    CREATE TABLE dbo.ProductImages (
        ProductImageId bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_ProductImages PRIMARY KEY,
        ProductId bigint NOT NULL CONSTRAINT FK_ProductImages_Product REFERENCES dbo.Products(ProductId),
        ImageRole varchar(12) NOT NULL,
        ImageUrl nvarchar(1000) NOT NULL,
        AltText nvarchar(300) NOT NULL,
        SortOrder int NOT NULL CONSTRAINT DF_ProductImages_Sort DEFAULT 0,
        CONSTRAINT CK_ProductImages_Role CHECK (ImageRole IN ('default', 'main', 'background', 'detail')),
        CONSTRAINT CK_ProductImages_Url CHECK (LEN(LTRIM(RTRIM(ImageUrl))) > 0),
        CONSTRAINT CK_ProductImages_Sort CHECK ((ImageRole = 'detail' AND SortOrder >= 0) OR (ImageRole <> 'detail' AND SortOrder = 0)),
        CONSTRAINT UQ_ProductImages_Position UNIQUE(ProductId, ImageRole, SortOrder)
    );
    -- SortOrder is fixed at zero for singleton roles: UNIQUE above enforces one each.

    CREATE TABLE dbo.ProductStoryBlocks (
        StoryBlockId bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_ProductStoryBlocks PRIMARY KEY,
        ProductId bigint NOT NULL CONSTRAINT FK_ProductStoryBlocks_Product REFERENCES dbo.Products(ProductId),
        SortOrder int NOT NULL,
        Heading nvarchar(500) NULL,
        Body nvarchar(max) NOT NULL CONSTRAINT DF_ProductStoryBlocks_Body DEFAULT N'',
        RunsJson nvarchar(max) NULL,
        CONSTRAINT CK_ProductStoryBlocks_Sort CHECK (SortOrder >= 0),
        CONSTRAINT CK_ProductStoryBlocks_Json CHECK (RunsJson IS NULL OR (ISJSON(RunsJson) = 1 AND LEFT(LTRIM(RunsJson), 1) = '[')),
        CONSTRAINT UQ_ProductStoryBlocks_Position UNIQUE(ProductId, SortOrder)
    );

    CREATE TABLE dbo.ProductCollections (
        ProductId bigint NOT NULL CONSTRAINT FK_ProductCollections_Product REFERENCES dbo.Products(ProductId),
        CollectionCode varchar(20) NOT NULL CONSTRAINT FK_ProductCollections_Collection REFERENCES dbo.Collections(CollectionCode),
        SortOrder int NOT NULL CONSTRAINT DF_ProductCollections_Sort DEFAULT 0,
        AssignedAt datetime2(3) NOT NULL CONSTRAINT DF_ProductCollections_AssignedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_ProductCollections PRIMARY KEY(ProductId, CollectionCode),
        CONSTRAINT CK_ProductCollections_Sort CHECK (SortOrder >= 0)
    );
    CREATE INDEX IX_ProductCollections_List ON dbo.ProductCollections(CollectionCode, SortOrder, ProductId);

    CREATE TABLE dbo.Customers (
        CustomerId bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_Customers PRIMARY KEY,
        PublicId uniqueidentifier NOT NULL CONSTRAINT DF_Customers_PublicId DEFAULT NEWID() CONSTRAINT UQ_Customers_PublicId UNIQUE,
        Email nvarchar(254) COLLATE Latin1_General_100_CI_AS NOT NULL CONSTRAINT UQ_Customers_Email UNIQUE,
        FullName nvarchar(200) NOT NULL,
        Phone nvarchar(32) NULL,
        AvatarUrl nvarchar(1000) NULL,
        EmailVerifiedAt datetime2(3) NULL,
        IsActive bit NOT NULL CONSTRAINT DF_Customers_Active DEFAULT 1,
        CreatedAt datetime2(3) NOT NULL CONSTRAINT DF_Customers_CreatedAt DEFAULT SYSUTCDATETIME(),
        UpdatedAt datetime2(3) NOT NULL CONSTRAINT DF_Customers_UpdatedAt DEFAULT SYSUTCDATETIME(),
        RowVersion rowversion NOT NULL,
        CONSTRAINT CK_Customers_Text CHECK (LEN(LTRIM(RTRIM(Email))) > 0 AND LEN(LTRIM(RTRIM(FullName))) > 0)
    );

    CREATE TABLE dbo.CustomerCredentials (
        CustomerId bigint NOT NULL CONSTRAINT PK_CustomerCredentials PRIMARY KEY CONSTRAINT FK_CustomerCredentials_Customer REFERENCES dbo.Customers(CustomerId),
        PasswordHash varchar(512) NOT NULL,
        PasswordChangedAt datetime2(3) NOT NULL CONSTRAINT DF_CustomerCredentials_ChangedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT CK_CustomerCredentials_Hash CHECK (LEN(PasswordHash) > 0)
    );
    CREATE TABLE dbo.CustomerSessions (
        SessionId uniqueidentifier NOT NULL CONSTRAINT DF_CustomerSessions_Id DEFAULT NEWID() CONSTRAINT PK_CustomerSessions PRIMARY KEY,
        CustomerId bigint NOT NULL CONSTRAINT FK_CustomerSessions_Customer REFERENCES dbo.Customers(CustomerId),
        TokenHash binary(32) NOT NULL CONSTRAINT UQ_CustomerSessions_Token UNIQUE,
        CreatedAt datetime2(3) NOT NULL CONSTRAINT DF_CustomerSessions_CreatedAt DEFAULT SYSUTCDATETIME(),
        ExpiresAt datetime2(3) NOT NULL,
        RevokedAt datetime2(3) NULL,
        CONSTRAINT CK_CustomerSessions_Expiry CHECK (ExpiresAt > CreatedAt)
    );
    CREATE INDEX IX_CustomerSessions_Customer ON dbo.CustomerSessions(CustomerId, ExpiresAt);
    CREATE TABLE dbo.PasswordResetTokens (
        ResetId bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_PasswordResetTokens PRIMARY KEY,
        CustomerId bigint NOT NULL CONSTRAINT FK_PasswordResetTokens_Customer REFERENCES dbo.Customers(CustomerId),
        TokenHash binary(32) NOT NULL CONSTRAINT UQ_PasswordResetTokens_Token UNIQUE,
        CreatedAt datetime2(3) NOT NULL CONSTRAINT DF_PasswordResetTokens_CreatedAt DEFAULT SYSUTCDATETIME(),
        ExpiresAt datetime2(3) NOT NULL,
        ConsumedAt datetime2(3) NULL,
        AttemptCount int NOT NULL CONSTRAINT DF_PasswordResetTokens_Attempts DEFAULT 0,
        CONSTRAINT CK_PasswordResetTokens_Expiry CHECK (ExpiresAt > CreatedAt),
        CONSTRAINT CK_PasswordResetTokens_Attempts CHECK (AttemptCount >= 0)
    );
    CREATE INDEX IX_PasswordResetTokens_Customer ON dbo.PasswordResetTokens(CustomerId, ExpiresAt);

    CREATE TABLE dbo.CustomerAddresses (
        AddressId bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_CustomerAddresses PRIMARY KEY,
        CustomerId bigint NOT NULL CONSTRAINT FK_CustomerAddresses_Customer REFERENCES dbo.Customers(CustomerId),
        Label nvarchar(100) NULL,
        RecipientName nvarchar(200) NOT NULL,
        Phone nvarchar(32) NOT NULL,
        AddressLine1 nvarchar(300) NOT NULL,
        AddressLine2 nvarchar(300) NULL,
        City nvarchar(100) NOT NULL,
        Region nvarchar(100) NULL,
        PostalCode nvarchar(20) NULL,
        CountryCode char(2) NOT NULL,
        IsDefault bit NOT NULL CONSTRAINT DF_CustomerAddresses_Default DEFAULT 0,
        CreatedAt datetime2(3) NOT NULL CONSTRAINT DF_CustomerAddresses_CreatedAt DEFAULT SYSUTCDATETIME(),
        UpdatedAt datetime2(3) NOT NULL CONSTRAINT DF_CustomerAddresses_UpdatedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT CK_CustomerAddresses_Country CHECK (CountryCode COLLATE Latin1_General_100_BIN2 NOT LIKE '%[^A-Z]%')
    );
    CREATE UNIQUE INDEX UX_CustomerAddresses_Default ON dbo.CustomerAddresses(CustomerId) WHERE IsDefault = 1;
    CREATE INDEX IX_CustomerAddresses_Customer ON dbo.CustomerAddresses(CustomerId);

    CREATE TABLE dbo.Carts (
        CartId uniqueidentifier NOT NULL CONSTRAINT DF_Carts_Id DEFAULT NEWID() CONSTRAINT PK_Carts PRIMARY KEY,
        CustomerId bigint NULL CONSTRAINT FK_Carts_Customer REFERENCES dbo.Customers(CustomerId),
        GuestTokenHash binary(32) NULL,
        CartStatus varchar(12) NOT NULL CONSTRAINT DF_Carts_Status DEFAULT 'active',
        CreatedAt datetime2(3) NOT NULL CONSTRAINT DF_Carts_CreatedAt DEFAULT SYSUTCDATETIME(),
        UpdatedAt datetime2(3) NOT NULL CONSTRAINT DF_Carts_UpdatedAt DEFAULT SYSUTCDATETIME(),
        ExpiresAt datetime2(3) NULL,
        RowVersion rowversion NOT NULL,
        CONSTRAINT CK_Carts_Owner CHECK ((CustomerId IS NOT NULL AND GuestTokenHash IS NULL) OR (CustomerId IS NULL AND GuestTokenHash IS NOT NULL)),
        CONSTRAINT CK_Carts_Status CHECK (CartStatus IN ('active', 'converted', 'abandoned')),
        CONSTRAINT CK_Carts_Expiry CHECK (ExpiresAt IS NULL OR ExpiresAt > CreatedAt)
    );
    CREATE UNIQUE INDEX UX_Carts_CustomerActive ON dbo.Carts(CustomerId) WHERE CustomerId IS NOT NULL AND CartStatus = 'active';
    CREATE UNIQUE INDEX UX_Carts_GuestToken ON dbo.Carts(GuestTokenHash) WHERE GuestTokenHash IS NOT NULL;
    CREATE TABLE dbo.CartItems (
        CartId uniqueidentifier NOT NULL CONSTRAINT FK_CartItems_Cart REFERENCES dbo.Carts(CartId) ON DELETE CASCADE,
        ProductId bigint NOT NULL CONSTRAINT FK_CartItems_Product REFERENCES dbo.Products(ProductId),
        Quantity int NOT NULL,
        AddedAt datetime2(3) NOT NULL CONSTRAINT DF_CartItems_AddedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_CartItems PRIMARY KEY(CartId, ProductId),
        CONSTRAINT CK_CartItems_Quantity CHECK (Quantity > 0)
    );

    CREATE TABLE dbo.ShippingMethods (
        ShippingMethodCode varchar(20) NOT NULL CONSTRAINT PK_ShippingMethods PRIMARY KEY,
        DisplayName nvarchar(100) NOT NULL,
        Price decimal(12,2) NULL,
        Currency char(3) NOT NULL CONSTRAINT DF_ShippingMethods_Currency DEFAULT 'USD',
        MinBusinessDays int NULL,
        MaxBusinessDays int NULL,
        IsActive bit NOT NULL CONSTRAINT DF_ShippingMethods_Active DEFAULT 0,
        CONSTRAINT CK_ShippingMethods_Price CHECK ((Price IS NULL OR Price >= 0) AND (IsActive = 0 OR Price IS NOT NULL)),
        CONSTRAINT CK_ShippingMethods_Currency CHECK (Currency = 'USD'),
        CONSTRAINT CK_ShippingMethods_Days CHECK ((MinBusinessDays IS NULL AND MaxBusinessDays IS NULL) OR
            (MinBusinessDays IS NOT NULL AND MaxBusinessDays IS NOT NULL AND MinBusinessDays >= 0 AND MaxBusinessDays >= MinBusinessDays))
    );

    CREATE TABLE dbo.Orders (
        OrderId bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_Orders PRIMARY KEY,
        PublicId uniqueidentifier NOT NULL CONSTRAINT DF_Orders_PublicId DEFAULT NEWID() CONSTRAINT UQ_Orders_PublicId UNIQUE,
        OrderNumber varchar(40) NOT NULL CONSTRAINT UQ_Orders_Number UNIQUE,
        CheckoutKey uniqueidentifier NOT NULL CONSTRAINT UQ_Orders_CheckoutKey UNIQUE,
        RequestHash binary(32) NOT NULL,
        CustomerId bigint NULL CONSTRAINT FK_Orders_Customer REFERENCES dbo.Customers(CustomerId),
        CartId uniqueidentifier NULL CONSTRAINT FK_Orders_Cart REFERENCES dbo.Carts(CartId),
        OrderStatus varchar(20) NOT NULL CONSTRAINT DF_Orders_Status DEFAULT 'pending',
        CustomerName nvarchar(200) NOT NULL,
        CustomerEmail nvarchar(254) NOT NULL,
        CustomerPhone nvarchar(32) NOT NULL,
        RecipientName nvarchar(200) NOT NULL,
        RecipientPhone nvarchar(32) NOT NULL,
        AddressLine1 nvarchar(300) NOT NULL,
        AddressLine2 nvarchar(300) NULL,
        City nvarchar(100) NOT NULL,
        Region nvarchar(100) NULL,
        PostalCode nvarchar(20) NULL,
        CountryCode char(2) NOT NULL,
        ShippingMethodCode varchar(20) NOT NULL CONSTRAINT FK_Orders_ShippingMethod REFERENCES dbo.ShippingMethods(ShippingMethodCode),
        ShippingMethodName nvarchar(100) NOT NULL,
        Currency char(3) NOT NULL CONSTRAINT DF_Orders_Currency DEFAULT 'USD',
        Subtotal decimal(14,2) NOT NULL,
        DiscountAmount decimal(14,2) NOT NULL CONSTRAINT DF_Orders_Discount DEFAULT 0,
        ShippingAmount decimal(12,2) NOT NULL,
        TaxIncludedAmount decimal(14,2) NULL,
        TotalAmount AS CONVERT(decimal(15,2), Subtotal - DiscountAmount + ShippingAmount) PERSISTED,
        CustomerNote nvarchar(2000) NULL,
        PaymentDueAt datetime2(3) NULL,
        CreatedAt datetime2(3) NOT NULL CONSTRAINT DF_Orders_CreatedAt DEFAULT SYSUTCDATETIME(),
        UpdatedAt datetime2(3) NOT NULL CONSTRAINT DF_Orders_UpdatedAt DEFAULT SYSUTCDATETIME(),
        RowVersion rowversion NOT NULL,
        CONSTRAINT CK_Orders_Status CHECK (OrderStatus IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
        CONSTRAINT CK_Orders_Currency CHECK (Currency = 'USD'),
        CONSTRAINT CK_Orders_Money CHECK (Subtotal >= 0 AND DiscountAmount >= 0 AND DiscountAmount <= Subtotal AND ShippingAmount >= 0),
        CONSTRAINT CK_Orders_Tax CHECK (TaxIncludedAmount IS NULL OR (TaxIncludedAmount >= 0 AND TaxIncludedAmount <= Subtotal - DiscountAmount + ShippingAmount)),
        CONSTRAINT CK_Orders_Country CHECK (CountryCode COLLATE Latin1_General_100_BIN2 NOT LIKE '%[^A-Z]%'),
        CONSTRAINT CK_Orders_PaymentDue CHECK (PaymentDueAt IS NULL OR PaymentDueAt > CreatedAt)
    );
    CREATE UNIQUE INDEX UX_Orders_Cart ON dbo.Orders(CartId) WHERE CartId IS NOT NULL;
    CREATE INDEX IX_Orders_CustomerDate ON dbo.Orders(CustomerId, CreatedAt DESC);
    CREATE INDEX IX_Orders_StatusDate ON dbo.Orders(OrderStatus, CreatedAt);

    CREATE TABLE dbo.OrderItems (
        OrderItemId bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_OrderItems PRIMARY KEY,
        OrderId bigint NOT NULL CONSTRAINT FK_OrderItems_Order REFERENCES dbo.Orders(OrderId),
        ProductId bigint NOT NULL CONSTRAINT FK_OrderItems_Product REFERENCES dbo.Products(ProductId),
        ProductCode varchar(50) NOT NULL,
        DisplayName nvarchar(200) NOT NULL,
        PhoneticName nvarchar(200) NULL,
        Material nvarchar(500) NOT NULL,
        CategoryCode varchar(20) NOT NULL,
        ElementCode varchar(10) NOT NULL,
        DefaultImageUrl nvarchar(1000) NOT NULL,
        Quantity int NOT NULL,
        UnitListPrice decimal(12,2) NOT NULL,
        UnitPrice decimal(12,2) NOT NULL,
        LineTotal AS CONVERT(decimal(22,2), CONVERT(decimal(10,0), Quantity) * UnitPrice) PERSISTED,
        CONSTRAINT UQ_OrderItems_Product UNIQUE(OrderId, ProductId),
        CONSTRAINT CK_OrderItems_Quantity CHECK (Quantity > 0),
        CONSTRAINT CK_OrderItems_Price CHECK (UnitListPrice > 0 AND UnitPrice > 0 AND UnitPrice <= UnitListPrice),
        CONSTRAINT CK_OrderItems_Category CHECK (CategoryCode IN ('necklace', 'bracelet', 'earrings')),
        CONSTRAINT CK_OrderItems_Element CHECK (ElementCode IN ('kim', 'moc', 'thuy', 'hoa', 'tho'))
    );
    CREATE INDEX IX_OrderItems_Product ON dbo.OrderItems(ProductId, OrderId);

    CREATE TABLE dbo.OrderStatusHistory (
        HistoryId bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_OrderStatusHistory PRIMARY KEY,
        OrderId bigint NOT NULL CONSTRAINT FK_OrderStatusHistory_Order REFERENCES dbo.Orders(OrderId),
        FromStatus varchar(20) NULL,
        ToStatus varchar(20) NOT NULL,
        Reason nvarchar(1000) NULL,
        ActorReference nvarchar(200) NOT NULL,
        ChangedAt datetime2(3) NOT NULL CONSTRAINT DF_OrderStatusHistory_ChangedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT CK_OrderStatusHistory_From CHECK (FromStatus IS NULL OR FromStatus IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
        CONSTRAINT CK_OrderStatusHistory_To CHECK (ToStatus IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'))
    );
    CREATE INDEX IX_OrderStatusHistory_Order ON dbo.OrderStatusHistory(OrderId, ChangedAt);

    CREATE TABLE dbo.Payments (
        PaymentId bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_Payments PRIMARY KEY,
        OrderId bigint NOT NULL CONSTRAINT FK_Payments_Order REFERENCES dbo.Orders(OrderId),
        RequestKey uniqueidentifier NOT NULL CONSTRAINT UQ_Payments_Request UNIQUE,
        PaymentMethod varchar(10) NOT NULL,
        Provider varchar(50) NOT NULL,
        ProviderTransactionId varchar(200) COLLATE Latin1_General_100_BIN2 NULL,
        PaymentStatus varchar(20) NOT NULL CONSTRAINT DF_Payments_Status DEFAULT 'pending',
        Amount decimal(15,2) NOT NULL,
        Currency char(3) NOT NULL CONSTRAINT DF_Payments_Currency DEFAULT 'USD',
        CreatedAt datetime2(3) NOT NULL CONSTRAINT DF_Payments_CreatedAt DEFAULT SYSUTCDATETIME(),
        SettledAt datetime2(3) NULL,
        FailureCode varchar(100) NULL,
        CONSTRAINT CK_Payments_Method CHECK (PaymentMethod IN ('card', 'paypal', 'cod')),
        CONSTRAINT CK_Payments_Status CHECK (PaymentStatus IN ('pending', 'succeeded', 'failed', 'cancelled', 'partially_refunded', 'refunded')),
        CONSTRAINT CK_Payments_Amount CHECK (Amount > 0),
        CONSTRAINT CK_Payments_Currency CHECK (Currency = 'USD')
    );
    CREATE INDEX IX_Payments_Order ON dbo.Payments(OrderId, CreatedAt);
    CREATE UNIQUE INDEX UX_Payments_ProviderTransaction ON dbo.Payments(Provider, ProviderTransactionId) WHERE ProviderTransactionId IS NOT NULL;

    CREATE TABLE dbo.PaymentEvents (
        PaymentEventId bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_PaymentEvents PRIMARY KEY,
        Provider varchar(50) NOT NULL,
        ProviderEventId varchar(200) COLLATE Latin1_General_100_BIN2 NOT NULL,
        PaymentId bigint NULL CONSTRAINT FK_PaymentEvents_Payment REFERENCES dbo.Payments(PaymentId),
        EventType varchar(100) NOT NULL,
        ReceivedAt datetime2(3) NOT NULL CONSTRAINT DF_PaymentEvents_ReceivedAt DEFAULT SYSUTCDATETIME(),
        ProcessedAt datetime2(3) NULL,
        CONSTRAINT UQ_PaymentEvents_ProviderEvent UNIQUE(Provider, ProviderEventId)
    );

    CREATE TABLE dbo.Refunds (
        RefundId bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_Refunds PRIMARY KEY,
        PaymentId bigint NOT NULL CONSTRAINT FK_Refunds_Payment REFERENCES dbo.Payments(PaymentId),
        RequestKey uniqueidentifier NOT NULL CONSTRAINT UQ_Refunds_Request UNIQUE,
        ProviderRefundId varchar(200) COLLATE Latin1_General_100_BIN2 NULL,
        Amount decimal(15,2) NOT NULL,
        RefundStatus varchar(10) NOT NULL CONSTRAINT DF_Refunds_Status DEFAULT 'pending',
        Reason nvarchar(1000) NOT NULL,
        CreatedAt datetime2(3) NOT NULL CONSTRAINT DF_Refunds_CreatedAt DEFAULT SYSUTCDATETIME(),
        CompletedAt datetime2(3) NULL,
        CONSTRAINT CK_Refunds_Amount CHECK (Amount > 0),
        CONSTRAINT CK_Refunds_Status CHECK (RefundStatus IN ('pending', 'succeeded', 'failed', 'cancelled'))
    );
    CREATE INDEX IX_Refunds_Payment ON dbo.Refunds(PaymentId);
    CREATE UNIQUE INDEX UX_Refunds_ProviderReference ON dbo.Refunds(PaymentId, ProviderRefundId) WHERE ProviderRefundId IS NOT NULL;

    CREATE TABLE dbo.Shipments (
        ShipmentId bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_Shipments PRIMARY KEY,
        OrderId bigint NOT NULL CONSTRAINT UQ_Shipments_Order UNIQUE CONSTRAINT FK_Shipments_Order REFERENCES dbo.Orders(OrderId),
        Carrier nvarchar(100) NULL,
        TrackingNumber nvarchar(100) NULL,
        ShipmentStatus varchar(12) NOT NULL CONSTRAINT DF_Shipments_Status DEFAULT 'preparing',
        ShippedAt datetime2(3) NULL,
        DeliveredAt datetime2(3) NULL,
        CONSTRAINT CK_Shipments_Status CHECK (ShipmentStatus IN ('preparing', 'shipped', 'delivered', 'returned', 'cancelled')),
        CONSTRAINT CK_Shipments_Dates CHECK (DeliveredAt IS NULL OR (ShippedAt IS NOT NULL AND DeliveredAt >= ShippedAt))
    );

    -- Commercial receipt snapshot. This is not a jurisdiction-specific e-invoice integration.
    CREATE TABLE dbo.Invoices (
        InvoiceId bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_Invoices PRIMARY KEY,
        OrderId bigint NOT NULL CONSTRAINT UQ_Invoices_Order UNIQUE CONSTRAINT FK_Invoices_Order REFERENCES dbo.Orders(OrderId),
        InvoiceNumber varchar(40) NOT NULL CONSTRAINT UQ_Invoices_Number UNIQUE,
        InvoiceStatus varchar(10) NOT NULL CONSTRAINT DF_Invoices_Status DEFAULT 'issued',
        BuyerName nvarchar(200) NOT NULL,
        BuyerEmail nvarchar(254) NOT NULL,
        BillingAddress nvarchar(1000) NOT NULL,
        Currency char(3) NOT NULL CONSTRAINT DF_Invoices_Currency DEFAULT 'USD',
        Subtotal decimal(14,2) NOT NULL,
        DiscountAmount decimal(14,2) NOT NULL,
        ShippingAmount decimal(12,2) NOT NULL,
        TaxIncludedAmount decimal(14,2) NULL,
        TotalAmount AS CONVERT(decimal(15,2), Subtotal - DiscountAmount + ShippingAmount) PERSISTED,
        IssuedAt datetime2(3) NOT NULL CONSTRAINT DF_Invoices_IssuedAt DEFAULT SYSUTCDATETIME(),
        DocumentUrl nvarchar(1000) NULL,
        CONSTRAINT CK_Invoices_Status CHECK (InvoiceStatus IN ('issued', 'void')),
        CONSTRAINT CK_Invoices_Currency CHECK (Currency = 'USD'),
        CONSTRAINT CK_Invoices_Money CHECK (Subtotal >= 0 AND DiscountAmount >= 0 AND DiscountAmount <= Subtotal AND ShippingAmount >= 0),
        CONSTRAINT CK_Invoices_Tax CHECK (TaxIncludedAmount IS NULL OR (TaxIncludedAmount >= 0 AND TaxIncludedAmount <= Subtotal - DiscountAmount + ShippingAmount))
    );

    CREATE TABLE dbo.InventoryMovements (
        MovementId bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_InventoryMovements PRIMARY KEY,
        ProductId bigint NOT NULL CONSTRAINT FK_InventoryMovements_Product REFERENCES dbo.Products(ProductId),
        OrderId bigint NULL CONSTRAINT FK_InventoryMovements_Order REFERENCES dbo.Orders(OrderId),
        RequestKey uniqueidentifier NOT NULL CONSTRAINT UQ_InventoryMovements_Request UNIQUE,
        QuantityDelta int NOT NULL,
        QuantityAfter int NOT NULL,
        MovementType varchar(12) NOT NULL,
        Reason nvarchar(1000) NOT NULL,
        ActorReference nvarchar(200) NOT NULL,
        CreatedAt datetime2(3) NOT NULL CONSTRAINT DF_InventoryMovements_CreatedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT CK_InventoryMovements_Quantity CHECK (QuantityDelta <> 0 AND QuantityAfter >= 0),
        CONSTRAINT CK_InventoryMovements_Type CHECK (MovementType IN ('opening', 'restock', 'sale', 'cancellation', 'return', 'adjustment')),
        CONSTRAINT CK_InventoryMovements_Direction CHECK
            ((MovementType = 'sale' AND QuantityDelta < 0 AND OrderId IS NOT NULL) OR
             (MovementType = 'cancellation' AND QuantityDelta > 0 AND OrderId IS NOT NULL) OR
             (MovementType IN ('opening', 'restock', 'return') AND QuantityDelta > 0) OR
             MovementType = 'adjustment')
    );
    CREATE INDEX IX_InventoryMovements_Product ON dbo.InventoryMovements(ProductId, CreatedAt);
    CREATE INDEX IX_InventoryMovements_Order ON dbo.InventoryMovements(OrderId) WHERE OrderId IS NOT NULL;

    INSERT dbo.Categories(CategoryCode, DisplayName) VALUES
        ('necklace', N'Necklace'), ('bracelet', N'Bracelet'), ('earrings', N'Earrings');
    INSERT dbo.Elements(ElementCode, VietnameseName, Pinyin, DisplayColor) VALUES
        ('kim', N'Kim', N'jīn', NULL), ('moc', N'Mộc', N'mù', NULL),
        ('thuy', N'Thủy', N'shuǐ', '#4360ab'), ('hoa', N'Hỏa', N'huǒ', NULL), ('tho', N'Thổ', N'tǔ', '#896133');
    INSERT dbo.Collections(CollectionCode, DisplayName) VALUES
        ('bestSelling', N'Best-selling'), ('justArrived', N'Just arrived');
    -- Intentionally unpriced/inactive until the owner configures actual shipping fees.
    INSERT dbo.ShippingMethods(ShippingMethodCode, DisplayName) VALUES
        ('standard', N'Standard delivery'), ('express', N'Express delivery');
    INSERT dbo.SchemaVersions(VersionNumber, Description) VALUES
        (1, N'Initial Little Gem SQL Server schema');

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO
