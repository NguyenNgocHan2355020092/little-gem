import { Router } from "express";
import { z } from "zod";
import { database, query, sql, transaction, type Connection } from "./db.js";
import { HttpError, id } from "./domain.js";
import { authenticate, authorizeWrite, sessionUser } from "./security.js";
import { sampleReviews } from "./sample-reviews.js";

export const reviews = Router();
const path = "/products/:productId/reviews";
const reviewInput = z.object({
  rating: z.int().min(1).max(5),
  comment: z.string().trim().max(1000).nullish(),
  customerId: id.optional(),
}).strict();

// Resolve the purchase by immutable product ID, even if a slug has been reused.
async function access(db: Connection, productId: string, customerId?: string) {
  // Serialize concurrent first submissions for this buyer and product.
  const lock = db instanceof sql.Transaction ? "WITH (UPDLOCK)" : "";
  const row = (await query(db, `
    SELECT r.ReviewId, (
      SELECT TOP (1) o.OrderId
      FROM dbo.Orders o JOIN dbo.OrderItems i ON i.OrderId=o.OrderId
      WHERE o.CustomerId=@customerId AND o.OrderStatus='delivered' AND i.ProductId=@productId
      ORDER BY o.OrderId DESC
    ) AS OrderId
    FROM dbo.v_StorefrontProducts p
    LEFT JOIN dbo.ProductReviews r ${lock} ON r.ProductId=@productId AND r.CustomerId=@customerId
    WHERE p.id=@productId AND p.currency='VND'`, { productId, customerId })).recordset[0];
  if (!row) throw new HttpError(404, "Không tìm thấy sản phẩm.");
  return row;
}

function authorLabel(name: string | null) {
  if (!name?.trim()) return "Khách hàng";
  const parts = name.trim().split(/\s+/);
  return (parts.length > 1 ? [parts[0], parts.at(-1)!] : parts)
    .map(part => Array.from(part)[0] + "***").join(" ");
}

reviews.get(path, async (req, res) => {
  const productId = id.parse(req.params.productId);
  const before = id.optional().parse(req.query.before);
  const limit = before ? 24 : 5;
  const db = await database();
  const user = await sessionUser(req);
  const purchase = await access(db, productId, user?.id);
  const viewer = !user ? "guest" : purchase.ReviewId ? "reviewed" : purchase.OrderId ? "eligible" : "ineligible";
  const summary = (await query(db, `
    SELECT COUNT(*) total, AVG(CONVERT(decimal(3,2),Rating)) average
    FROM dbo.ProductReviews WHERE ProductId=@productId`, { productId })).recordset[0];
  const rows = (await query(db, `
    SELECT TOP (@take) CONVERT(varchar(20),r.ReviewId) id, r.Rating rating,
           r.Comment comment, r.CreatedAt createdAt, CASE WHEN c.DeletedAt IS NULL THEN c.FullName END author
    FROM dbo.ProductReviews r JOIN dbo.Customers c ON c.CustomerId=r.CustomerId
    WHERE r.ProductId=@productId AND (@before IS NULL OR r.ReviewId<@before)
    ORDER BY r.ReviewId DESC`, { productId, before, take: limit + 1 })).recordset;
  const examples = before ? [] : await sampleReviews(db, { productId });
  res.json({
    samples: examples.length ? examples.map(({ rating, comment, createdAt }, index) =>
      ({ id: "sample-" + index, sample: true, rating, comment, createdAt })) : undefined,
    ...summary, viewer, reviewerId: viewer === "eligible" ? user?.id : undefined,
    items: rows.slice(0, limit).map(row => ({ ...row, author: authorLabel(row.author) })),
    nextBefore: rows.length > limit ? rows[limit - 1].id : null,
  });
});

reviews.post(path, authenticate, async (req, res) => {
  const productId = id.parse(req.params.productId);
  const input = reviewInput.parse(req.body);
  const customerId = req.user!.id;
  if (input.customerId && input.customerId !== customerId)
    throw new HttpError(409, "Tài khoản đã thay đổi. Hãy tải lại trang.", "ACCOUNT_CHANGED");
  await transaction(async db => {
    await authorizeWrite(db, req);
    const purchase = await access(db, productId, customerId);
    if (!purchase.OrderId) throw new HttpError(403, "Bạn chỉ có thể đánh giá sau khi nhận sản phẩm.");
    if (purchase.ReviewId) throw new HttpError(409, "Bạn đã đánh giá sản phẩm này.", "ALREADY_REVIEWED");
    await query(db, `
      INSERT dbo.ProductReviews(ProductId,CustomerId,OrderId,Rating,Comment)
      VALUES (@productId,@customerId,@orderId,@rating,@comment)`,
      { productId, customerId, orderId: purchase.OrderId, rating: input.rating, comment: input.comment || null });
  });
  res.status(201).json({ saved: true });
});
