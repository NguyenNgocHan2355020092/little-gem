-- Read-only examples. Real APIs bind parameters; never concatenate user input.
USE [LittleGem];
GO
DECLARE @Category varchar(20) = NULL;
DECLARE @Collection varchar(20) = NULL; -- 'bestSelling' or 'justArrived'
DECLARE @Offset int = 0;
DECLARE @PageSize int = 20;

SELECT p.*
FROM dbo.v_StorefrontProducts AS p
WHERE (@Category IS NULL OR p.category = @Category)
  AND (@Collection IS NULL OR EXISTS (
      SELECT 1 FROM dbo.v_StorefrontCollections AS c
      WHERE c.productId = p.id AND c.collection = @Collection
  ))
ORDER BY
  CASE WHEN @Collection IS NOT NULL THEN (
      SELECT c.sortOrder FROM dbo.v_StorefrontCollections AS c
      WHERE c.productId = p.id AND c.collection = @Collection
  ) ELSE 0 END,
  p.id
OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY;
GO
DECLARE @Slug varchar(160) = 'chang-qing'; -- example selector, no fixture is seeded
DECLARE @ProductId varchar(20);
SELECT @ProductId = id FROM dbo.v_StorefrontProducts WHERE slug = @Slug;
SELECT * FROM dbo.v_StorefrontProducts WHERE id = @ProductId;
SELECT collection FROM dbo.v_StorefrontCollections WHERE productId = @ProductId ORDER BY collection;
SELECT heading, body, runsJson FROM dbo.v_StorefrontStory WHERE productId = @ProductId ORDER BY sortOrder;
SELECT imageUrl, altText FROM dbo.v_StorefrontDetailImages WHERE productId = @ProductId ORDER BY sortOrder;
GO
-- Read-only integrity audit. Any returned row needs investigation by the backend/admin.
SELECT o.OrderId, o.Subtotal, SUM(i.LineTotal) AS CalculatedSubtotal
FROM dbo.Orders AS o
LEFT JOIN dbo.OrderItems AS i ON i.OrderId = o.OrderId
GROUP BY o.OrderId, o.Subtotal
HAVING COUNT(i.OrderItemId) = 0 OR o.Subtotal <> SUM(i.LineTotal);

SELECT p.ProductId, p.StockQuantity, COALESCE(SUM(CONVERT(bigint, m.QuantityDelta)), 0) AS LedgerBalance
FROM dbo.Products AS p
LEFT JOIN dbo.InventoryMovements AS m ON m.ProductId = p.ProductId
GROUP BY p.ProductId, p.StockQuantity
HAVING p.StockQuantity <> COALESCE(SUM(CONVERT(bigint, m.QuantityDelta)), 0);
GO
