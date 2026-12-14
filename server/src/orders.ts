import { invoiceProvider } from "./invoice-provider.js";
import { checkCartOwner, takeCartItems } from "./cart.js";
import { sampleReviews } from "./sample-reviews.js";
import { Router } from "express";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { database, query, transaction } from "./db.js";
import {
  authenticate,
  requireRole,
  authorizeWrite,
  audit,
} from "./security.js";
import {
  checkoutInput,
  id,
  version,
  canTransition,
  HttpError,
} from "./domain.js";
export const orders = Router();
orders.get("/shipping-regions", async (_req, res) =>
  res.json(
    (
      await query(
        await database(),
        `SELECT RegionId id,RegionName name,Fee fee FROM dbo.ShippingRegions WHERE IsActive=1 ORDER BY RegionName`,
      )
    ).recordset,
  ),
);
orders.get(
  "/admin/shipping-regions",
  authenticate,
  requireRole("owner"),
  async (_req, res) =>
    res.json(
      (
        await query(
          await database(),
          `SELECT RegionId id,RegionName name,Fee fee,IsActive active,CONVERT(varchar(16),CONVERT(binary(8),RowVersion),2) version FROM dbo.ShippingRegions ORDER BY RegionName`,
        )
      ).recordset,
    ),
);
const regionInput = z.object({
  name: z.string().trim().min(1).max(100),
  fee: z.number().int().min(0).max(9999999999),
  active: z.boolean(),
  version: version.optional(),
});
orders.post(
  "/admin/shipping-regions",
  authenticate,
  requireRole("owner"),
  async (req, res) => {
    const input = regionInput.parse(req.body);
    const result = await transaction(async (db) => {
      await authorizeWrite(db, req, ["owner"]);
      const row = (
        await query(
          db,
          `INSERT dbo.ShippingRegions(RegionName,Fee,IsActive) OUTPUT inserted.RegionId id VALUES(@name,@fee,@active)`,
          { name: input.name, fee: input.fee, active: input.active },
        )
      ).recordset[0];
      await audit(
        db,
        req.user!,
        "shipping.create",
        String(row.id),
        `${input.name}: ${input.fee} VND`,
      );
      return row;
    });
    res.status(201).json(result);
  },
);
orders.put(
  "/admin/shipping-regions/:id",
  authenticate,
  requireRole("owner"),
  async (req, res) => {
    const regionId = id.parse(req.params.id);
    const input = regionInput.parse(req.body);
    if (!input.version) throw new HttpError(400, "Thiếu phiên bản.");
    await transaction(async (db) => {
      await authorizeWrite(db, req, ["owner"]);
      const result = await query(
        db,
        `UPDATE dbo.ShippingRegions SET RegionName=@name,Fee=@fee,IsActive=@active WHERE RegionId=@id AND RowVersion=@version`,
        {
          id: regionId,
          name: input.name,
          fee: input.fee,
          active: input.active,
          version: Buffer.from(input.version!, "hex"),
        },
      );
      if (!result.rowsAffected[0])
        throw new HttpError(409, "Khu vực đã thay đổi.");
      await audit(
        db,
        req.user!,
        "shipping.update",
        regionId,
        `${input.name}: ${input.fee} VND, active=${input.active}`,
      );
    });
    res.sendStatus(204);
  },
);
orders.post("/orders", authenticate, async (req, res) => {
  const input = checkoutInput.parse(req.body);
  // Preserve retry hashes for orders placed before account carts were introduced.
  const fromCart = req.body.customerId !== undefined;
  if (fromCart) checkCartOwner(req.user!.id, id.parse(req.body.customerId));
  input.items.sort((a, b) =>
    BigInt(a.productId) < BigInt(b.productId) ? -1 : 1,
  );
  const hash = createHash("sha256")
    .update(JSON.stringify({ ...input, customerId: req.user!.id }))
    .digest();
  const result = await transaction(async (db) => {
    await authorizeWrite(db, req);
    const prior = (
      await query(
        db,
        `SELECT CONVERT(varchar(20),OrderId) id,PublicId publicId,RequestHash hash,CONVERT(varchar(20),CustomerId) customerId FROM dbo.Orders WITH (UPDLOCK,HOLDLOCK) WHERE CheckoutKey=@key`,
        { key: input.requestKey },
      )
    ).recordset[0];
    if (prior) {
      if (prior.customerId !== req.user!.id || !prior.hash.equals(hash))
        throw new HttpError(409, "Yêu cầu đặt hàng này đã được dùng.");
      return { id: prior.id, publicId: prior.publicId };
    }
    if (fromCart) await takeCartItems(db, req.user!.id, input.items);
    const region = (
      await query(
        db,
        `SELECT RegionName name,Fee fee FROM dbo.ShippingRegions WITH (HOLDLOCK) WHERE RegionId=@id AND IsActive=1`,
        { id: input.regionId },
      )
    ).recordset[0];
    if (!region) throw new HttpError(409, "Khu vực chưa hỗ trợ giao hàng.", "CHECKOUT_CHANGED");
    const lines = [];
    let subtotal = 0;
    for (const item of input.items) {
      const product = (
        await query(
          db,
          `SELECT p.ProductCode,p.DisplayName,p.PhoneticName,p.Material,p.CategoryCode,p.ElementCode,p.ListPrice,COALESCE(p.SalePrice,p.ListPrice) UnitPrice,p.StockQuantity,i.ImageUrl FROM dbo.Products p WITH (UPDLOCK,HOLDLOCK) JOIN dbo.ProductImages i ON i.ProductId=p.ProductId AND i.ImageRole='default' WHERE p.ProductId=@id AND p.ProductStatus='active' AND p.Currency='VND' AND EXISTS(SELECT 1 FROM dbo.ProductImages x WHERE x.ProductId=p.ProductId AND x.ImageRole='main') AND EXISTS(SELECT 1 FROM dbo.ProductImages x WHERE x.ProductId=p.ProductId AND x.ImageRole='background')`,
          { id: item.productId },
        )
      ).recordset[0];
      if (!product || product.StockQuantity < item.quantity)
        throw new HttpError(409, "Sản phẩm ngừng bán hoặc không đủ hàng.", "CHECKOUT_CHANGED");
      if (
        !Number.isSafeInteger(product.UnitPrice) ||
        !Number.isSafeInteger(product.ListPrice)
      )
        throw new HttpError(409, "Giá VND cần là số nguyên.");
      subtotal += product.UnitPrice * item.quantity;
      lines.push({ ...item, ...product });
    }
    if (!Number.isSafeInteger(subtotal) || subtotal > 999999999999)
      throw new HttpError(400, "Tổng tiền vượt giới hạn một đơn.");
    if (subtotal + region.fee !== input.expectedTotal)
      throw new HttpError(
        409,
        "Giá hoặc phí giao hàng đã thay đổi. Vui lòng kiểm tra tổng mới trước khi đặt.",
        "CHECKOUT_CHANGED",
      );
    if (req.user!.role === "customer") {
      // The recipient may be different from the registered account holder.
      await query(db, `
        UPDATE dbo.Customers SET Phone=@phone, UpdatedAt=SYSUTCDATETIME()
        WHERE CustomerId=@customer AND NULLIF(TRIM(Phone),'') IS NULL;
        IF NOT EXISTS (SELECT 1 FROM dbo.CustomerAddresses WITH (UPDLOCK,HOLDLOCK) WHERE CustomerId=@customer)
          INSERT dbo.CustomerAddresses(CustomerId,RecipientName,Phone,AddressLine1,City,Region,CountryCode,IsDefault)
          VALUES(@customer,@recipient,@phone,@address,@ward,@region,'VN',1);`,
        { customer: req.user!.id, phone: input.phone, recipient: input.recipient,
          address: input.address, ward: input.ward, region: region.name });
    }
    const order = (
      await query(
        db,
        `INSERT dbo.Orders(OrderNumber,CheckoutKey,RequestHash,CustomerId,CustomerName,CustomerEmail,CustomerPhone,RecipientName,RecipientPhone,AddressLine1,City,Region,CountryCode,ShippingMethodCode,ShippingMethodName,Currency,Subtotal,ShippingAmount,CustomerNote) OUTPUT CONVERT(varchar(20),inserted.OrderId) id,inserted.PublicId publicId VALUES(@number,@key,@hash,@customer,@name,@email,@phone,@recipient,@phone,@address,@ward,@region,'VN','vn-regional',@region,'VND',@subtotal,@fee,@note)`,
        {
          number: "LG-" + randomUUID(),
          key: input.requestKey,
          hash,
          customer: req.user!.id,
          name: req.user!.name,
          email: req.user!.email,
          phone: input.phone,
          recipient: input.recipient,
          address: input.address,
          ward: input.ward,
          region: region.name,
          subtotal,
          fee: region.fee,
          note: input.note,
        },
      )
    ).recordset[0];
    for (const line of lines) {
      await query(
        db,
        `INSERT dbo.OrderItems(OrderId,ProductId,ProductCode,DisplayName,PhoneticName,Material,CategoryCode,ElementCode,DefaultImageUrl,Quantity,UnitListPrice,UnitPrice) VALUES(@orderId,@productId,@ProductCode,@DisplayName,@PhoneticName,@Material,@CategoryCode,@ElementCode,@ImageUrl,@quantity,@ListPrice,@UnitPrice)`,
        { orderId: order.id, ...line },
      );
      const updated = (
        await query(
          db,
          `UPDATE dbo.Products SET StockQuantity=StockQuantity-@quantity,UpdatedAt=SYSUTCDATETIME() OUTPUT inserted.StockQuantity remaining WHERE ProductId=@id AND StockQuantity>=@quantity`,
          { id: line.productId, quantity: line.quantity },
        )
      ).recordset[0];
      if (!updated) throw new HttpError(409, "Không đủ hàng.");
      await query(
        db,
        `INSERT dbo.InventoryMovements(ProductId,OrderId,RequestKey,QuantityDelta,QuantityAfter,MovementType,Reason,ActorReference) VALUES(@productId,@orderId,@key,@delta,@after,'sale',N'Đặt đơn COD',@actor)`,
        {
          productId: line.productId,
          orderId: order.id,
          key: randomUUID(),
          delta: -line.quantity,
          after: updated.remaining,
          actor: req.user!.id,
        },
      );
    }
    // Approve only after checkout and inventory checks, within the same transaction.
    // The early return for a repeated checkout key never replays these transitions.
    await query(
      db,
      `INSERT dbo.Payments(OrderId,RequestKey,PaymentMethod,Provider,Amount,Currency)
         VALUES(@id,@key,'cod','manual-cod',@total,'VND');
       INSERT dbo.OrderStatusHistory(OrderId,ToStatus,ActorReference) VALUES(@id,'pending',@actor);
       UPDATE dbo.Orders SET OrderStatus='confirmed',UpdatedAt=SYSUTCDATETIME() WHERE OrderId=@id;
       INSERT dbo.OrderStatusHistory(OrderId,FromStatus,ToStatus,Reason,ActorReference)
         VALUES(@id,'pending','confirmed',N'Tự động duyệt đơn COD.','system:auto-approval');`,
      {
        id: order.id,
        key: randomUUID(),
        total: subtotal + region.fee,
        actor: req.user!.id,
      },
    );
    await audit(
      db,
      req.user!,
      "order.create",
      order.id,
      "Đặt hàng COD, tự động duyệt, chưa thu tiền",
    );
    return order;
  });
  res.status(201).json(result);
});
orders.get("/orders", authenticate, async (req, res) => {
  const db = await database();
  const rows = (await query(
        db,
        `SELECT CONVERT(varchar(20),o.OrderId) id,o.OrderNumber number,o.OrderStatus status,
                o.TotalAmount total,o.Currency currency,o.CreatedAt createdAt,
                CONVERT(varchar(16),CONVERT(binary(8),o.RowVersion),2) version,
                (SELECT TOP(1) p.PaymentStatus FROM dbo.Payments p WHERE p.OrderId=o.OrderId ORDER BY p.PaymentId DESC) paymentStatus,
                items.itemCount,items.reviewedCount
         FROM dbo.Orders o
         CROSS APPLY (
           SELECT COUNT(*) itemCount,COUNT(r.ReviewId) reviewedCount
           FROM dbo.OrderItems i LEFT JOIN dbo.ProductReviews r ON r.ProductId=i.ProductId
             AND r.CustomerId=o.CustomerId AND o.OrderStatus='delivered'
           WHERE i.OrderId=o.OrderId
         ) items
         WHERE o.CustomerId=@id ORDER BY o.OrderId DESC`,
        { id: req.user!.id },
      )).recordset;
  const samples = await sampleReviews(db, { customerId: req.user!.id });
  for (const row of rows) {
    const count = samples.filter(sample => sample.orderId === row.id).length;
    if (count) { row.reviewedCount += count; row.sampleCount = count; }
  }
  res.json(rows);
});
orders.get(
  "/admin/orders",
  authenticate,
  requireRole("owner", "seller"),
  async (_req, res) =>
    res.json(
      (
        await query(
          await database(),
          `SELECT CONVERT(varchar(20),o.OrderId) id,o.OrderNumber number,o.OrderStatus status,o.CustomerName customer,o.TotalAmount total,o.Currency currency,o.CreatedAt createdAt,CONVERT(varchar(16),CONVERT(binary(8),o.RowVersion),2) version,(SELECT TOP(1) p.PaymentStatus FROM dbo.Payments p WHERE p.OrderId=o.OrderId ORDER BY p.PaymentId DESC) paymentStatus FROM dbo.Orders o ORDER BY o.OrderId DESC`,
        )
      ).recordset,
    ),
);
orders.get("/orders/:id", authenticate, async (req, res) => {
  const orderId = id.parse(req.params.id);
  const db = await database();
  const row = (
    await query(
      db,
      `SELECT CONVERT(varchar(20),OrderId) id,OrderNumber number,OrderStatus status,RecipientName recipient,RecipientPhone phone,AddressLine1 address,City ward,Region region,Subtotal subtotal,ShippingAmount shipping,TotalAmount total,Currency currency,CustomerNote note,CreatedAt createdAt,CONVERT(varchar(16),CONVERT(binary(8),RowVersion),2) version FROM dbo.Orders WHERE OrderId=@id AND (CustomerId=@customer OR @staff=1)`,
      {
        id: orderId,
        customer: req.user!.id,
        staff: req.user!.role !== "customer",
      },
    )
  ).recordset[0];
  if (!row) throw new HttpError(404, "Không tìm thấy đơn hàng.");
  row.items = (
    await query(
      db,
      `SELECT CONVERT(varchar(20),i.ProductId) productId,i.DisplayName name,i.Material material,
              i.DefaultImageUrl image,i.Quantity quantity,i.UnitPrice price,i.LineTotal total,
              p.slug reviewSlug,r.Rating rating,r.CreatedAt reviewedAt,
              CONVERT(bit,CASE WHEN r.ReviewId IS NULL THEN 0 ELSE 1 END) reviewed
       FROM dbo.OrderItems i
       LEFT JOIN dbo.v_StorefrontProducts p ON p.id=CONVERT(varchar(20),i.ProductId) AND p.currency='VND' AND @canReview=1
       LEFT JOIN dbo.ProductReviews r ON r.ProductId=i.ProductId AND r.CustomerId=@customer AND @canReview=1
       WHERE i.OrderId=@id ORDER BY i.OrderItemId`,
      { id: orderId, customer: req.user!.id, canReview: row.status === "delivered" && req.user!.role === "customer" },
    )
  ).recordset;
  if (row.status === "delivered" && req.user!.role === "customer") {
    const samples = await sampleReviews(db, { customerId: req.user!.id });
    for (const item of row.items) {
      const sample = samples.find(s => s.orderId === orderId && s.productId === item.productId);
      if (sample && !item.reviewed) Object.assign(item, {
        reviewed: true, sample: true, rating: sample.rating, reviewedAt: sample.createdAt,
      });
    }
  }
  row.payments = (
    await query(
      db,
      `SELECT PaymentMethod method,PaymentStatus status,Amount amount FROM dbo.Payments WHERE OrderId=@id`,
      { id: orderId },
    )
  ).recordset;
  row.history = (
    await query(
      db,
      `SELECT h.FromStatus fromStatus,h.ToStatus toStatus,h.Reason reason,h.ChangedAt at,
              CASE WHEN h.ActorReference='system:auto-approval' THEN N'Hệ thống'
                   WHEN h.ActorReference IN ('system:test-dispatch','system:test-receipt') THEN N'Hệ thống thử nghiệm'
                   ELSE c.FullName END actorName,
              CONVERT(bit,CASE WHEN c.DeletedAt IS NULL THEN 0 ELSE 1 END) actorDeleted
       FROM dbo.OrderStatusHistory h LEFT JOIN dbo.Customers c ON c.CustomerId=TRY_CONVERT(bigint,h.ActorReference)
       WHERE h.OrderId=@id ORDER BY h.HistoryId`,
      { id: orderId },
    )
  ).recordset;
  row.invoice = {
    status: "not_configured",
    message:
      "Chưa cấu hình nhà cung cấp hóa đơn điện tử. Phiếu đơn hàng này không phải hóa đơn điện tử.",
  };
  res.json(row);
});
orders.patch("/orders/:id/status", authenticate, async (req, res) => {
  const orderId = id.parse(req.params.id);
  const input = z
    .object({
      status: z.enum([
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
      ]),
      version,
      reason: z.string().trim().min(1).max(1000),
    })
    .parse(req.body);
  await transaction(async (db) => {
    await authorizeWrite(db, req, [req.user!.role]);
    const row = (
      await query(
        db,
        `SELECT OrderStatus status,CONVERT(varchar(20),CustomerId) customer,CONVERT(varchar(16),CONVERT(binary(8),RowVersion),2) version,Currency currency FROM dbo.Orders WITH (UPDLOCK,HOLDLOCK) WHERE OrderId=@id`,
        { id: orderId },
      )
    ).recordset[0];
    if (!row) throw new HttpError(404, "Không tìm thấy đơn hàng.");
    if (req.user!.role === "customer") {
      if (row.customer !== req.user!.id || !["cancelled", "delivered"].includes(input.status))
        throw new HttpError(403, "Bạn chỉ được hủy hoặc xác nhận nhận hàng cho đơn của mình.");
      if (input.status === "delivered") input.reason = "Khách hàng xác nhận đã nhận hàng.";
    }
    if (row.currency !== "VND")
      throw new HttpError(409, "Đơn cũ khác tiền tệ chỉ được xem.");
    if (row.status === input.status) return;
    if (row.version.toLowerCase() !== input.version.toLowerCase())
      throw new HttpError(409, "Đơn hàng đã thay đổi. Hãy tải lại.");
    if (!canTransition(row.status, input.status))
      throw new HttpError(
        409,
        "Không được chuyển trạng thái đơn theo cách này.",
      );
    if (input.status === "cancelled") {
      const paid = (
        await query(
          db,
          `SELECT PaymentId FROM dbo.Payments WHERE OrderId=@id AND PaymentStatus NOT IN ('pending','failed','cancelled')`,
          { id: orderId },
        )
      ).recordset;
      if (paid.length)
        throw new HttpError(409, "Đơn có khoản thu cần xử lý hoàn tiền riêng.");
      const items = (
        await query(
          db,
          `SELECT CONVERT(varchar(20),ProductId) id,Quantity quantity FROM dbo.OrderItems WHERE OrderId=@id ORDER BY ProductId`,
          { id: orderId },
        )
      ).recordset;
      for (const item of items) {
        const stock = (
          await query(
            db,
            `UPDATE dbo.Products SET StockQuantity=StockQuantity+@quantity,UpdatedAt=SYSUTCDATETIME() OUTPUT inserted.StockQuantity quantity WHERE ProductId=@id AND CONVERT(bigint,StockQuantity)+@quantity<=2147483647`,
            item,
          )
        ).recordset[0];
        if (!stock) throw new HttpError(409, "Tồn kho vượt giới hạn.");
        await query(
          db,
          `INSERT dbo.InventoryMovements(ProductId,OrderId,RequestKey,QuantityDelta,QuantityAfter,MovementType,Reason,ActorReference) VALUES(@product,@order,@key,@delta,@after,'cancellation',@reason,@actor)`,
          {
            product: item.id,
            order: orderId,
            key: randomUUID(),
            delta: item.quantity,
            after: stock.quantity,
            reason: input.reason,
            actor: req.user!.id,
          },
        );
      }
      await query(
        db,
        `UPDATE dbo.Payments SET PaymentStatus='cancelled' WHERE OrderId=@id AND PaymentStatus='pending'`,
        { id: orderId },
      );
    }
    await query(
      db,
      `UPDATE dbo.Orders SET OrderStatus=@status,UpdatedAt=SYSUTCDATETIME() WHERE OrderId=@id; INSERT dbo.OrderStatusHistory(OrderId,FromStatus,ToStatus,Reason,ActorReference) VALUES(@id,@from,@status,@reason,@actor);`,
      {
        id: orderId,
        status: input.status,
        from: row.status,
        reason: input.reason,
        actor: req.user!.id,
      },
    );
    await audit(db, req.user!, "order." + input.status, orderId, input.reason);
  });
  res.sendStatus(204);
});
orders.post(
  "/admin/orders/:id/collect-cod",
  authenticate,
  requireRole("owner", "seller"),
  async (req, res) => {
    const orderId = id.parse(req.params.id);
    await transaction(async (db) => {
      await authorizeWrite(db, req, ["owner", "seller"]);
      const order = (
        await query(
          db,
          `SELECT OrderStatus status,Currency currency FROM dbo.Orders WITH (UPDLOCK,HOLDLOCK) WHERE OrderId=@id`,
          { id: orderId },
        )
      ).recordset[0];
      if (!order || order.status !== "delivered" || order.currency !== "VND")
        throw new HttpError(409, "Chỉ ghi nhận COD sau khi giao thành công.");
      const updated = await query(
        db,
        `UPDATE dbo.Payments SET PaymentStatus='succeeded',SettledAt=SYSUTCDATETIME() WHERE OrderId=@id AND PaymentMethod='cod' AND PaymentStatus='pending'`,
        { id: orderId },
      );
      if (updated.rowsAffected[0])
        await audit(
          db,
          req.user!,
          "payment.cod-collected",
          orderId,
          "Người bán xác nhận đã nhận tiền COD.",
        );
    });
    res.sendStatus(204);
  },
);
orders.get(
  "/admin/statistics",
  authenticate,
  requireRole("owner", "seller"),
  async (_req, res) => {
    const db = await database();
    const stock = (
      await query(
        db,
        `SELECT CONVERT(varchar(20),ProductId) id,DisplayName name,StockQuantity quantity,ProductStatus status,Currency currency FROM dbo.Products WHERE DeletedAt IS NULL ORDER BY StockQuantity,ProductId`,
      )
    ).recordset;
    const sales = (
      await query(
        db,
        `SELECT CONVERT(char(10),p.SettledAt,23) day,SUM(p.Amount-COALESCE(r.refunded,0)) received FROM dbo.Payments p OUTER APPLY(SELECT SUM(Amount) refunded FROM dbo.Refunds WHERE PaymentId=p.PaymentId AND RefundStatus='succeeded') r WHERE p.Currency='VND' AND p.PaymentStatus IN ('succeeded','partially_refunded','refunded') GROUP BY CONVERT(char(10),p.SettledAt,23) ORDER BY day DESC`,
      )
    ).recordset;
    res.json({ stock, sales });
  },
);
orders.get(
  "/admin/invoices",
  authenticate,
  requireRole("owner", "seller"),
  (_req, res) =>
    res.json({
      enabled: invoiceProvider.enabled,
      status: "not_configured",
      message:
        "Chưa cấu hình nhà cung cấp. Phiếu đơn hàng không phải hóa đơn điện tử.",
    }),
);
orders.post(
  "/admin/invoices/issue",
  authenticate,
  requireRole("owner", "seller"),
  () => {
    throw new HttpError(
      503,
      "Chưa cấu hình nhà cung cấp hóa đơn điện tử; chưa thể phát hành.",
    );
  },
);
