import { Router } from "express";
import { z } from "zod";
import multer from "multer";
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { database, query, transaction, type Connection } from "./db.js";
import {
  authenticate,
  requireRole,
  authorizeWrite,
  audit,
} from "./security.js";
import { productInput, id, version, HttpError } from "./domain.js";
export const catalog = Router();
async function publicProducts(
  db: Connection,
  filter: { category?: string; collection?: string; slug?: string },
) {
  const rows = (
    await query(
      db,
      `SELECT p.* FROM dbo.v_StorefrontProducts p WHERE p.currency='VND' AND (@category IS NULL OR p.category=@category) AND (@slug IS NULL OR p.slug=@slug) AND (@collection IS NULL OR EXISTS(SELECT 1 FROM dbo.ProductCollections c WHERE c.ProductId=TRY_CONVERT(bigint,p.id) AND c.CollectionCode=@collection)) ORDER BY TRY_CONVERT(bigint,p.id) DESC`,
      {
        category: filter.category,
        collection: filter.collection,
        slug: filter.slug,
      },
    )
  ).recordset;
  const output = [];
  for (const row of rows) {
    const collections = (
      await query(
        db,
        `SELECT CollectionCode code FROM dbo.ProductCollections WHERE ProductId=@id ORDER BY SortOrder,CollectionCode`,
        { id: row.id },
      )
    ).recordset;
    const images = (
      await query(
        db,
        `SELECT ImageUrl url,AltText alt FROM dbo.ProductImages WHERE ProductId=@id AND ImageRole='detail' ORDER BY SortOrder`,
        { id: row.id },
      )
    ).recordset;
    const story = (
      await query(
        db,
        `SELECT Heading heading,Body body,RunsJson runsJson FROM dbo.ProductStoryBlocks WHERE ProductId=@id ORDER BY SortOrder`,
        { id: row.id },
      )
    ).recordset;
    output.push({
      ...row,
      menh: {
        label: row.elementPinyin,
        color: row.elementColor || "transparent",
      },
      collections: collections.map((c) => c.code),
      detailPictures: images.map((i) => i.url),
      detailImages: images,
      story: story.map((s) => ({
        heading: s.heading,
        body: s.body,
        ...(s.runsJson ? { runs: JSON.parse(s.runsJson) } : {}),
      })),
      badge: row.originalPrice
        ? Math.round((1 - row.salePrice / row.originalPrice) * 100) + "% OFF"
        : undefined,
    });
  }
  return output;
}
catalog.get("/products", async (req, res) => {
  const filter = z
    .object({
      category: z.enum(["necklace", "bracelet", "earrings"]).optional(),
      collection: z.enum(["bestSelling", "justArrived"]).optional(),
    })
    .parse(req.query);
  res.json(await publicProducts(await database(), filter));
});
catalog.get("/products/:slug", async (req, res) => {
  const slug = z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .max(160)
    .parse(req.params.slug);
  const rows = await publicProducts(await database(), { slug });
  if (!rows[0]) throw new HttpError(404, "Không tìm thấy sản phẩm.");
  res.json(rows[0]);
});
catalog.use("/admin", authenticate, requireRole("owner", "seller"));
catalog.get("/admin/products", async (_req, res) =>
  res.json(
    (
      await query(
        await database(),
        `SELECT CONVERT(varchar(20),ProductId) id,ProductCode code,Slug slug,DisplayName name,PhoneticName phoneticName,CategoryCode category,ElementCode element,Material material,ListPrice listPrice,SalePrice salePrice,Currency currency,StockQuantity stockQuantity,ProductStatus status,CONVERT(varchar(16),CONVERT(binary(8),RowVersion),2) version FROM dbo.Products ORDER BY ProductId DESC`,
      )
    ).recordset,
  ),
);
catalog.get("/admin/products/:id", async (req, res) => {
  const productId = id.parse(req.params.id);
  const db = await database();
  const row = (
    await query(
      db,
      `SELECT CONVERT(varchar(20),ProductId) id,ProductCode code,Slug slug,DisplayName name,PhoneticName phoneticName,CategoryCode category,ElementCode element,Material material,ListPrice listPrice,SalePrice salePrice,Currency currency,StockQuantity stockQuantity,ProductStatus status,CONVERT(varchar(16),CONVERT(binary(8),RowVersion),2) version FROM dbo.Products WHERE ProductId=@id`,
      { id: productId },
    )
  ).recordset[0];
  if (!row) throw new HttpError(404, "Không tìm thấy sản phẩm.");
  row.images = (
    await query(
      db,
      `SELECT ImageRole role,ImageUrl url,AltText alt,SortOrder sort FROM dbo.ProductImages WHERE ProductId=@id ORDER BY ImageRole,SortOrder`,
      { id: productId },
    )
  ).recordset;
  row.collections = (
    await query(
      db,
      `SELECT CollectionCode code FROM dbo.ProductCollections WHERE ProductId=@id`,
      { id: productId },
    )
  ).recordset.map((c) => c.code);
  row.story = (
    await query(
      db,
      `SELECT Heading heading,Body body FROM dbo.ProductStoryBlocks WHERE ProductId=@id ORDER BY SortOrder`,
      { id: productId },
    )
  ).recordset;
  res.json(row);
});
async function saveProduct(req: any, existing?: string) {
  const input = productInput.parse(req.body);
  if (existing && !input.version)
    throw new HttpError(400, "Thiếu phiên bản sản phẩm.");
  return transaction(async (db) => {
    await authorizeWrite(db, req, ["owner", "seller"]);
    let productId = existing;
    const values = {
      ...input,
      id: existing,
      version: input.version ? Buffer.from(input.version, "hex") : null,
    };
    if (existing) {
      const result = await query(
        db,
        `UPDATE dbo.Products SET ProductCode=@code,Slug=@slug,DisplayName=@name,PhoneticName=@phoneticName,CategoryCode=@category,ElementCode=@element,Material=@material,ListPrice=@listPrice,SalePrice=@salePrice,Currency='VND',ProductStatus=@status,UpdatedAt=SYSUTCDATETIME() WHERE ProductId=@id AND RowVersion=@version`,
        Object.fromEntries(
          Object.entries(values).filter(
            ([k]) => !["collections", "images", "story"].includes(k),
          ),
        ),
      );
      if (!result.rowsAffected[0])
        throw new HttpError(
          409,
          "Sản phẩm đã được người khác sửa. Hãy tải lại trước khi lưu.",
        );
    } else
      productId = (
        await query(
          db,
          `INSERT dbo.Products(ProductCode,Slug,DisplayName,PhoneticName,CategoryCode,ElementCode,Material,ListPrice,SalePrice,Currency,ProductStatus) OUTPUT CONVERT(varchar(20),inserted.ProductId) id VALUES(@code,@slug,@name,@phoneticName,@category,@element,@material,@listPrice,@salePrice,'VND',@status)`,
          Object.fromEntries(
            Object.entries(values).filter(
              ([k]) => !["collections", "images", "story"].includes(k),
            ),
          ),
        )
      ).recordset[0].id;
    await query(
      db,
      `DELETE dbo.ProductImages WHERE ProductId=@id; DELETE dbo.ProductCollections WHERE ProductId=@id; DELETE dbo.ProductStoryBlocks WHERE ProductId=@id`,
      { id: productId },
    );
    for (const image of input.images)
      await query(
        db,
        `INSERT dbo.ProductImages(ProductId,ImageRole,ImageUrl,AltText,SortOrder) VALUES(@id,@role,@url,@alt,@sort)`,
        { id: productId, ...image },
      );
    for (const code of input.collections)
      await query(
        db,
        `INSERT dbo.ProductCollections(ProductId,CollectionCode) VALUES(@id,@code)`,
        { id: productId, code },
      );
    for (const [sort, block] of input.story.entries())
      await query(
        db,
        `INSERT dbo.ProductStoryBlocks(ProductId,SortOrder,Heading,Body) VALUES(@id,@sort,@heading,@body)`,
        {
          id: productId,
          sort,
          heading: block.heading || null,
          body: block.body,
        },
      );
    await audit(
      db,
      req.user,
      existing ? "product.update" : "product.create",
      productId!,
      input.name,
    );
    return { id: productId };
  });
}
catalog.post("/admin/products", async (req, res) =>
  res.status(201).json(await saveProduct(req)),
);
catalog.put("/admin/products/:id", async (req, res) =>
  res.json(await saveProduct(req, id.parse(req.params.id))),
);
catalog.delete("/admin/products/:id", async (req, res) => {
  const productId = id.parse(req.params.id);
  const v = version.parse(req.body.version);
  await transaction(async (db) => {
    await authorizeWrite(db, req, ["owner", "seller"]);
    const result = await query(
      db,
      `UPDATE dbo.Products SET ProductStatus='archived',UpdatedAt=SYSUTCDATETIME() WHERE ProductId=@id AND RowVersion=@version`,
      { id: productId, version: Buffer.from(v, "hex") },
    );
    if (!result.rowsAffected[0])
      throw new HttpError(409, "Sản phẩm đã thay đổi. Hãy tải lại.");
    await audit(
      db,
      req.user!,
      "product.archive",
      productId,
      "Ngừng bán; giữ lịch sử đơn hàng.",
    );
  });
  res.sendStatus(204);
});
catalog.post("/admin/products/:id/stock", async (req, res) => {
  const productId = id.parse(req.params.id);
  const input = z
    .object({
      delta: z
        .number()
        .int()
        .min(-2147483647)
        .max(2147483647)
        .refine((v) => v !== 0),
      reason: z.string().trim().min(1).max(1000),
      requestKey: z.string().uuid(),
      version,
    })
    .parse(req.body);
  const result = await transaction(async (db) => {
    await authorizeWrite(db, req, ["owner", "seller"]);
    const previous = (
      await query(
        db,
        `SELECT CONVERT(varchar(20),ProductId) id,QuantityDelta delta,QuantityAfter quantity,Reason reason,ActorReference actor FROM dbo.InventoryMovements WITH (UPDLOCK,HOLDLOCK) WHERE RequestKey=@requestKey`,
        { requestKey: input.requestKey },
      )
    ).recordset[0];
    if (previous) {
      if (
        previous.id !== productId ||
        previous.delta !== input.delta ||
        previous.reason !== input.reason ||
        previous.actor !== req.user!.id
      )
        throw new HttpError(409, "Mã yêu cầu đã dùng cho thao tác khác.");
      return previous;
    }
    const changed = (
      await query(
        db,
        `UPDATE dbo.Products SET StockQuantity=StockQuantity+@delta,UpdatedAt=SYSUTCDATETIME() OUTPUT inserted.StockQuantity quantity WHERE ProductId=@id AND RowVersion=@version AND CONVERT(bigint,StockQuantity)+@delta BETWEEN 0 AND 2147483647`,
        {
          id: productId,
          delta: input.delta,
          version: Buffer.from(input.version, "hex"),
        },
      )
    ).recordset[0];
    if (!changed)
      throw new HttpError(
        409,
        "Tồn kho không hợp lệ hoặc dữ liệu đã thay đổi.",
      );
    await query(
      db,
      `INSERT dbo.InventoryMovements(ProductId,RequestKey,QuantityDelta,QuantityAfter,MovementType,Reason,ActorReference) VALUES(@id,@key,@delta,@quantity,'adjustment',@reason,@actor)`,
      {
        id: productId,
        key: input.requestKey,
        delta: input.delta,
        quantity: changed.quantity,
        reason: input.reason,
        actor: req.user!.id,
      },
    );
    await audit(
      db,
      req.user!,
      "stock.adjust",
      productId,
      `${input.delta}: ${input.reason}`,
    );
    return changed;
  });
  res.json(result);
});
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
});
catalog.post("/admin/images", upload.single("image"), async (req, res) => {
  if (!req.file) throw new HttpError(400, "Chọn một ảnh PNG/JPEG/WebP.");
  const file = randomUUID() + ".webp";
  let converted: Buffer;
  try {
    const input = sharp(req.file.buffer, { limitInputPixels: 40000000 });
    const metadata = await input.metadata();
    if (!["png", "jpeg", "webp"].includes(metadata.format || ""))
      throw new HttpError(400, "Chỉ chấp nhận PNG/JPEG/WebP.");
    converted = await input.rotate().webp({ quality: 90 }).toBuffer();
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(
      400,
      "Không đọc được ảnh. Chọn PNG/JPEG/WebP hợp lệ, tối đa 40 triệu điểm ảnh.",
    );
  }
  await mkdir("uploads", { recursive: true });
  await writeFile("uploads/" + file, converted);
  await transaction(async (db) => {
    await authorizeWrite(db, req, ["owner", "seller"]);
    await audit(db, req.user!, "image.upload", file, "Tải ảnh sản phẩm");
  });
  res.status(201).json({ url: "/uploads/" + file });
});
