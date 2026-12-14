import { existsSync, readFileSync } from "node:fs";
import { query, type Connection } from "./db.js";

// Local demonstrations never insert buyer reviews or change the public score.
const file = new URL("../.codex-local/order-review-samples.json", import.meta.url);
const samples = process.env.NODE_ENV !== "production" && existsSync(file)
  ? readFileSync(file, "utf8") : null;

export async function sampleReviews(db: Connection, filter: { productId: string } | { customerId: string }) {
  if (!samples) return [];
  // A buyer may order the same product twice. Show the sample on both receipts,
  // once on the product page, and retire it if the buyer writes a real review.
  return (await query(db, `
    SELECT CONVERT(varchar(20),o.OrderId) orderId,CONVERT(varchar(20),s.productId) productId,
           s.rating,s.comment,h.ChangedAt createdAt
    FROM OPENJSON(@samples) WITH (orderId bigint, productId bigint, rating int, comment nvarchar(1000)) s
    JOIN dbo.Orders sourceOrder ON sourceOrder.OrderId=s.orderId
    JOIN dbo.OrderItems sourceItem ON sourceItem.OrderId=s.orderId AND sourceItem.ProductId=s.productId
    JOIN dbo.OrderStatusHistory h ON h.OrderId=s.orderId AND h.ActorReference='system:test-receipt' AND h.ToStatus='delivered'
    JOIN dbo.Orders o ON o.CustomerId=sourceOrder.CustomerId AND o.OrderStatus='delivered'
    JOIN dbo.OrderItems i ON i.OrderId=o.OrderId AND i.ProductId=s.productId
    WHERE ((@productId=s.productId AND o.OrderId=s.orderId) OR
           (@customerId=o.CustomerId AND EXISTS (SELECT 1 FROM dbo.OrderStatusHistory t
             WHERE t.OrderId=o.OrderId AND t.ActorReference='system:test-receipt')))
      AND NOT EXISTS (SELECT 1 FROM dbo.ProductReviews r WHERE r.CustomerId=o.CustomerId AND r.ProductId=s.productId)
    ORDER BY h.ChangedAt DESC, s.orderId DESC`,
    { samples, productId: null, customerId: null, ...filter })).recordset;
}
