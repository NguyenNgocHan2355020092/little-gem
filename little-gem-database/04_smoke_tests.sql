-- Run only on a development/test database after 01 and 02.
-- Test rows are rolled back. IDENTITY values may advance even after rollback.
USE [LittleGem];
GO
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET NUMERIC_ROUNDABORT OFF;
GO
CREATE PROCEDURE #ExpectConstraintError
    @Statement nvarchar(max),
    @ExpectedNumber int,
    @ExpectedConstraint sysname
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT OFF;
    BEGIN TRY
        EXEC sys.sp_executesql @Statement;
    END TRY
    BEGIN CATCH
        IF ERROR_NUMBER() = @ExpectedNumber
            AND CHARINDEX(
                @ExpectedConstraint COLLATE DATABASE_DEFAULT,
                ERROR_MESSAGE() COLLATE DATABASE_DEFAULT
                ) > 0
            RETURN;
        THROW;
    END CATCH;
    THROW 51100, 'Expected constraint rejection did not occur.', 1;
END;
GO
SET NOCOUNT ON;
SET XACT_ABORT OFF;
BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @Suffix varchar(36) = LOWER(CONVERT(varchar(36), NEWID()));
    DECLARE @ProductId bigint;
    DECLARE @ProductId2 bigint;
    DECLARE @Statement nvarchar(max);
    DECLARE @Pid nvarchar(20);
    DECLARE @CustomerId bigint;
    DECLARE @CartId uniqueidentifier = NEWID();

    IF (SELECT COUNT(*) FROM dbo.Elements) <> 5 THROW 51101, 'Expected five elements.', 1;
    IF (SELECT COUNT(*) FROM dbo.Categories) <> 3 THROW 51102, 'Expected three categories.', 1;
    IF (SELECT COUNT(*) FROM dbo.Collections) <> 2 THROW 51103, 'Expected two optional collections.', 1;

    INSERT dbo.Products(ProductCode, Slug, DisplayName, PhoneticName, CategoryCode, ElementCode, Material, ListPrice)
    VALUES ('TEST-' + @Suffix, 'test-' + @Suffix, N'Test display', N'Cháng Qīng', 'bracelet', 'thuy', N'Test material', 100);
    SET @ProductId = SCOPE_IDENTITY();
    SET @Pid = CONVERT(nvarchar(20), @ProductId);
    INSERT dbo.Products(ProductCode, Slug, DisplayName, CategoryCode, ElementCode, Material, ListPrice)
    VALUES ('TEST2-' + @Suffix, 'test2-' + @Suffix, N'No phonetic name', 'necklace', 'kim', N'Test material', 50);
    SET @ProductId2 = SCOPE_IDENTITY();

    IF EXISTS (SELECT 1 FROM dbo.ProductCollections WHERE ProductId = @ProductId)
        THROW 51104, 'Collection should be optional.', 1;
    INSERT dbo.ProductCollections(ProductId, CollectionCode) VALUES (@ProductId, 'bestSelling'), (@ProductId, 'justArrived');
    IF (SELECT COUNT(*) FROM dbo.ProductCollections WHERE ProductId = @ProductId) <> 2
        THROW 51105, 'A product must be able to belong to both collections.', 1;
    SET @Statement = N'INSERT dbo.ProductCollections(ProductId, CollectionCode) VALUES (' + @Pid + N', ''bestSelling'');';
    EXEC #ExpectConstraintError @Statement, 2627, N'PK_ProductCollections';

    SET @Statement = N'UPDATE dbo.Products SET StockQuantity = -1 WHERE ProductId = ' + @Pid;
    EXEC #ExpectConstraintError @Statement, 547, N'CK_Products_Stock';
    SET @Statement = N'UPDATE dbo.Products SET SalePrice = 101 WHERE ProductId = ' + @Pid;
    EXEC #ExpectConstraintError @Statement, 547, N'CK_Products_Price';
    SET @Statement = N'UPDATE dbo.Products SET Currency = ''VND'' WHERE ProductId = ' + @Pid;
    EXEC #ExpectConstraintError @Statement, 547, N'CK_Products_Currency';
    SET @Statement = N'UPDATE dbo.Products SET ElementCode = ''other'' WHERE ProductId = ' + @Pid;
    EXEC #ExpectConstraintError @Statement, 547, N'FK_Products_Element';
    SET @Statement = N'UPDATE dbo.Products SET ProductCode = ''TEST-' + @Suffix + N''' WHERE ProductId = ' + CONVERT(nvarchar(20), @ProductId2);
    EXEC #ExpectConstraintError @Statement, 2627, N'UQ_Products_Code';

    INSERT dbo.ProductImages(ProductId, ImageRole, ImageUrl, AltText, SortOrder)
    VALUES (@ProductId, 'default', N'/test/default.png', N'Default', 0),
           (@ProductId, 'main', N'/test/main.png', N'Main', 0),
           (@ProductId, 'background', N'/test/background.png', N'Background', 0),
           (@ProductId, 'detail', N'/test/detail-1.png', N'Detail 1', 0),
           (@ProductId, 'detail', N'/test/detail-2.png', N'Detail 2', 1);
    SET @Statement = N'INSERT dbo.ProductImages(ProductId, ImageRole, ImageUrl, AltText) VALUES (' + @Pid + N', ''default'', N''/duplicate.png'', N''Duplicate'');';
    EXEC #ExpectConstraintError @Statement, 2627, N'UQ_ProductImages_Position';
    SET @Statement = N'INSERT dbo.ProductImages(ProductId, ImageRole, ImageUrl, AltText, SortOrder) VALUES (' + @Pid + N', ''main'', N''/duplicate.png'', N''Duplicate'', 1);';
    EXEC #ExpectConstraintError @Statement, 547, N'CK_ProductImages_Sort';

    IF EXISTS (SELECT 1 FROM dbo.v_StorefrontProducts WHERE id = @Pid)
        THROW 51106, 'Draft products must not appear publicly.', 1;
    UPDATE dbo.Products SET ProductStatus = 'active' WHERE ProductId IN (@ProductId, @ProductId2);
    IF NOT EXISTS (SELECT 1 FROM dbo.v_StorefrontProducts WHERE id = @Pid AND salePrice = 100 AND originalPrice IS NULL)
        THROW 51107, 'Non-discounted price mapping failed.', 1;
    IF EXISTS (SELECT 1 FROM dbo.v_StorefrontProducts WHERE id = CONVERT(varchar(20), @ProductId2))
        THROW 51108, 'Products missing required images must not appear publicly.', 1;
    UPDATE dbo.Products SET SalePrice = 80 WHERE ProductId = @ProductId;
    IF NOT EXISTS (SELECT 1 FROM dbo.v_StorefrontProducts WHERE id = @Pid AND salePrice = 80 AND originalPrice = 100)
        THROW 51109, 'Discounted price mapping failed.', 1;
    IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID(N'dbo.v_StorefrontProducts') AND name = N'ProductCode')
        THROW 51110, 'Public product view must not expose ProductCode.', 1;

    INSERT dbo.ProductStoryBlocks(ProductId, SortOrder, Heading, Body, RunsJson)
    VALUES (@ProductId, 0, N'Title', N'Hello', N'[{"text":"Hello","emphasis":"bold"}]');
    SET @Statement = N'UPDATE dbo.ProductStoryBlocks SET RunsJson = N''invalid JSON'' WHERE ProductId = ' + @Pid;
    EXEC #ExpectConstraintError @Statement, 547, N'CK_ProductStoryBlocks_Json';

    INSERT dbo.Customers(Email, FullName) VALUES (N'test-' + @Suffix + N'@example.invalid', N'Test customer');
    SET @CustomerId = SCOPE_IDENTITY();
    INSERT dbo.Carts(CartId, CustomerId) VALUES (@CartId, @CustomerId);
    INSERT dbo.CartItems(CartId, ProductId, Quantity) VALUES (@CartId, @ProductId, 1);
    SET @Statement = N'UPDATE dbo.CartItems SET Quantity = 0 WHERE CartId = ''' + CONVERT(nvarchar(36), @CartId) + N''';';
    EXEC #ExpectConstraintError @Statement, 547, N'CK_CartItems_Quantity';
    SET @Statement = N'INSERT dbo.Carts(CustomerId) VALUES (' + CONVERT(nvarchar(20), @CustomerId) + N');';
    EXEC #ExpectConstraintError @Statement, 2601, N'UX_Carts_CustomerActive';

    DECLARE @OrderId bigint;
    INSERT dbo.Orders(OrderNumber, CheckoutKey, RequestHash, CustomerId, CartId,
        CustomerName, CustomerEmail, CustomerPhone, RecipientName, RecipientPhone,
        AddressLine1, City, CountryCode, ShippingMethodCode, ShippingMethodName, Subtotal, ShippingAmount)
    VALUES ('T-' + @Suffix, NEWID(), HASHBYTES('SHA2_256', @Suffix), @CustomerId, @CartId,
        N'Test', N'test@example.invalid', N'+10000000000', N'Test', N'+10000000000',
        N'Test address', N'Test city', 'US', 'standard', N'Standard delivery', 160, 10);
    SET @OrderId = SCOPE_IDENTITY();
    INSERT dbo.OrderItems(OrderId, ProductId, ProductCode, DisplayName, PhoneticName, Material,
        CategoryCode, ElementCode, DefaultImageUrl, Quantity, UnitListPrice, UnitPrice)
    SELECT @OrderId, ProductId, ProductCode, DisplayName, PhoneticName, Material,
        CategoryCode, ElementCode, N'/test/default.png', 2, ListPrice, SalePrice
    FROM dbo.Products WHERE ProductId = @ProductId;
    UPDATE dbo.Products SET DisplayName = N'Changed later', ListPrice = 200, SalePrice = 150 WHERE ProductId = @ProductId;
    IF NOT EXISTS (SELECT 1 FROM dbo.OrderItems WHERE OrderId = @OrderId AND DisplayName = N'Test display' AND LineTotal = 160)
        THROW 51111, 'Order item snapshot changed with the catalog.', 1;
    IF NOT EXISTS (SELECT 1 FROM dbo.Orders WHERE OrderId = @OrderId AND TotalAmount = 170)
        THROW 51112, 'Order total calculation failed.', 1;
    SET @Statement = N'UPDATE dbo.Orders SET DiscountAmount = 161 WHERE OrderId = ' + CONVERT(nvarchar(20), @OrderId);
    EXEC #ExpectConstraintError @Statement, 547, N'CK_Orders_Money';

    DECLARE @PaymentId bigint;
    INSERT dbo.Payments(OrderId, RequestKey, PaymentMethod, Provider, Amount)
    VALUES (@OrderId, NEWID(), 'cod', 'manual', 170);
    SET @PaymentId = SCOPE_IDENTITY();
    SET @Statement = N'UPDATE dbo.Payments SET Amount = -1 WHERE PaymentId = ' + CONVERT(nvarchar(20), @PaymentId);
    EXEC #ExpectConstraintError @Statement, 547, N'CK_Payments_Amount';
    INSERT dbo.PaymentEvents(Provider, ProviderEventId, PaymentId, EventType)
    VALUES ('test', @Suffix, @PaymentId, 'test.received');
    SET @Statement = N'INSERT dbo.PaymentEvents(Provider, ProviderEventId, EventType) VALUES (''test'', ''' + @Suffix + N''', ''test.received'');';
    EXEC #ExpectConstraintError @Statement, 2627, N'UQ_PaymentEvents_ProviderEvent';
    SET @Statement = N'DELETE dbo.Products WHERE ProductId = ' + @Pid;
    -- A catalog product referenced by order/history must not be hard-deleted.
    -- Exact FK chosen by SQL Server is not deterministic; assert an FK rejection.
    EXEC #ExpectConstraintError @Statement, 547, N'FK_';

    ROLLBACK TRANSACTION;
    SELECT N'PASS: reference data, optional collections, product constraints, image roles, public view, story, cart, order snapshots, payments and duplicate events.' AS SmokeTestResult;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO
DROP PROCEDURE #ExpectConstraintError;
GO
