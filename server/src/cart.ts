import { Router, type RequestHandler } from "express";
import { z } from "zod";
import { database, query, transaction, type Connection } from "./db.js";
import { id, HttpError } from "./domain.js";
import { authenticate, authorizeWrite } from "./security.js";

export const cart = Router();

export function checkCartOwner(current: string, expected: string) {
  if (current !== expected)
    throw new HttpError(409, "Tài khoản đã thay đổi. Hãy tải lại trang.", "ACCOUNT_CHANGED");
}

async function readCart(db: Connection, customerId: string) {
  const items = (await query(db, `
    SELECT CONVERT(varchar(20), i.ProductId) productId, i.Quantity quantity
    FROM dbo.Carts c JOIN dbo.CartItems i ON i.CartId=c.CartId
    WHERE c.CustomerId=@customerId AND c.CartStatus='active'
    ORDER BY i.AddedAt, i.ProductId`, { customerId })).recordset;
  return { customerId, items };
}

cart.get("/cart", authenticate, async (req, res) => {
  res.json(await readCart(await database(), req.user!.id));
});

// Serialize updates to a customer's active cart, including concurrent first additions.
async function lockCart(db: Connection, customerId: string) {
  const result = await query(db, `
    SELECT CartId FROM dbo.Carts WITH (UPDLOCK,HOLDLOCK)
    WHERE CustomerId=@customerId AND CartStatus='active'`, { customerId });
  return result.recordset[0]?.CartId as string | undefined;
}

async function createCart(db: Connection, customerId: string): Promise<string> {
  const result = await query(db,
    "INSERT dbo.Carts(CustomerId) OUTPUT inserted.CartId VALUES(@customerId)", { customerId });
  return result.recordset[0].CartId;
}

// Older clients stored a separate cart per customer. Existing server quantities win.
cart.post("/cart/import", authenticate, async (req, res) => {
  const input = z.object({
    customerId: id,
    items: z.array(z.object({ productId: id, quantity: z.int().min(1).max(999) })).min(1).max(1000)
      .refine(items => new Set(items.map(item => item.productId)).size === items.length),
  }).parse(req.body);
  const customerId = req.user!.id;
  checkCartOwner(customerId, input.customerId);
  const result = await transaction(async db => {
    await authorizeWrite(db, req);
    const cartId = await lockCart(db, customerId) ?? await createCart(db, customerId);
    await query(db, `
      INSERT dbo.CartItems(CartId, ProductId, Quantity)
      SELECT @cartId, j.productId, j.quantity
      FROM OPENJSON(@items) WITH (productId varchar(20), quantity int) j
      JOIN dbo.v_StorefrontProducts p ON p.id=j.productId AND p.currency='VND'
      WHERE NOT EXISTS (SELECT 1 FROM dbo.CartItems i
        WHERE i.CartId=@cartId AND i.ProductId=j.productId)`,
      { cartId, items: JSON.stringify(input.items) });
    return readCart(db, customerId);
  });
  res.json(result);
});

const updateCart: RequestHandler = async (req, res) => {
  const adding = req.method === "POST";
  const input = z.object({
    customerId: id, productId: id, quantity: z.int().min(adding ? 1 : 0).max(999),
    expectedQuantity: adding ? z.undefined().optional() : z.int().min(1).max(999),
  }).parse(req.body);
  const customerId = req.user!.id;
  checkCartOwner(customerId, input.customerId);
  const productId = input.productId;
  const result = await transaction(async db => {
    await authorizeWrite(db, req);
    let cartId = await lockCart(db, customerId);
    const current = cartId && (await query(db,
      "SELECT Quantity FROM dbo.CartItems WHERE CartId=@cartId AND ProductId=@productId",
      { cartId, productId })).recordset[0];
    if (!adding && current?.Quantity !== input.expectedQuantity)
      throw new HttpError(409, "Giỏ hàng đã thay đổi trên thiết bị khác. Hãy kiểm tra lại số lượng.", "CART_CHANGED");
    if (!input.quantity) {
      await query(db, "DELETE dbo.CartItems WHERE CartId=@cartId AND ProductId=@productId",
        { cartId, productId });
      return readCart(db, customerId);
    }
    const quantity = input.quantity + (adding && current ? current.Quantity : 0);
    const product = (await query(db,
      "SELECT stockQuantity FROM dbo.v_StorefrontProducts WHERE id=@productId AND currency='VND'",
      { productId })).recordset[0];
    if (!product?.stockQuantity) throw new HttpError(409, "Sản phẩm đã hết hàng hoặc ngừng bán.");
    if (quantity > product.stockQuantity) throw new HttpError(409, `Chỉ còn ${product.stockQuantity} sản phẩm.`);
    if (quantity > 999) throw new HttpError(409, "Tối đa 999 sản phẩm trong giỏ.");
    cartId ??= await createCart(db, customerId);
    await query(db, current
      ? "UPDATE dbo.CartItems SET Quantity=@quantity WHERE CartId=@cartId AND ProductId=@productId"
      : "INSERT dbo.CartItems(CartId,ProductId,Quantity) VALUES(@cartId,@productId,@quantity)",
      { cartId, productId, quantity });
    return readCart(db, customerId);
  });
  res.json(result);
};
cart.post("/cart", authenticate, updateCart);
cart.put("/cart", authenticate, updateCart);

export async function takeCartItems(db: Connection, customerId: string, items: { productId: string; quantity: number }[]) {
  const cartId = await lockCart(db, customerId);
  for (const item of items) {
    const result = await query(db, `
      DELETE dbo.CartItems WHERE CartId=@cartId AND ProductId=@productId AND Quantity=@quantity`,
      { cartId, ...item });
    if (!result.rowsAffected[0])
      throw new HttpError(409, "Giỏ hàng đã thay đổi. Hãy kiểm tra lại sản phẩm đã chọn.", "CHECKOUT_CHANGED");
  }
}
