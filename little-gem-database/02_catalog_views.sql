-- Repeatable views, run after the initial schema. No ProductCode in public views.
USE [LittleGem];
GO
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
CREATE OR ALTER VIEW dbo.v_StorefrontProducts
AS
SELECT
    CONVERT(varchar(20), p.ProductId) AS id,
    p.Slug AS slug,
    p.DisplayName AS name,
    p.PhoneticName AS phoneticName,
    p.Material AS material,
    p.CategoryCode AS category,
    p.ElementCode AS elementCode,
    e.VietnameseName AS elementVietnameseName,
    e.Pinyin AS elementPinyin,
    e.DisplayColor AS elementColor,
    p.Currency AS currency,
    COALESCE(p.SalePrice, p.ListPrice) AS salePrice,
    CASE WHEN p.SalePrice IS NOT NULL THEN p.ListPrice END AS originalPrice,
    p.StockQuantity AS stockQuantity,
    CONVERT(bit, CASE WHEN p.StockQuantity > 0 THEN 1 ELSE 0 END) AS inStock,
    d.ImageUrl AS cardPic,
    d.AltText AS cardAlt,
    m.ImageUrl AS mainPic,
    m.AltText AS mainAlt,
    b.ImageUrl AS background,
    b.AltText AS backgroundAlt
FROM dbo.Products AS p
JOIN dbo.Elements AS e ON e.ElementCode = p.ElementCode
JOIN dbo.ProductImages AS d ON d.ProductId = p.ProductId AND d.ImageRole = 'default'
JOIN dbo.ProductImages AS m ON m.ProductId = p.ProductId AND m.ImageRole = 'main'
JOIN dbo.ProductImages AS b ON b.ProductId = p.ProductId AND b.ImageRole = 'background'
WHERE p.ProductStatus = 'active';
GO
CREATE OR ALTER VIEW dbo.v_StorefrontCollections
AS
SELECT p.id AS productId, pc.CollectionCode AS collection, pc.SortOrder AS sortOrder
FROM dbo.v_StorefrontProducts AS p
JOIN dbo.ProductCollections AS pc ON CONVERT(varchar(20), pc.ProductId) = p.id;
GO
CREATE OR ALTER VIEW dbo.v_StorefrontDetailImages
AS
SELECT p.id AS productId, i.ImageUrl AS imageUrl, i.AltText AS altText, i.SortOrder AS sortOrder
FROM dbo.v_StorefrontProducts AS p
JOIN dbo.ProductImages AS i ON CONVERT(varchar(20), i.ProductId) = p.id
WHERE i.ImageRole = 'detail';
GO
CREATE OR ALTER VIEW dbo.v_StorefrontStory
AS
SELECT p.id AS productId, s.Heading AS heading, s.Body AS body, s.RunsJson AS runsJson, s.SortOrder AS sortOrder
FROM dbo.v_StorefrontProducts AS p
JOIN dbo.ProductStoryBlocks AS s ON CONVERT(varchar(20), s.ProductId) = p.id;
GO
