import { Router, type Request } from "express";
import { z } from "zod";
import multer from "multer";
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { database, query, transaction, type Connection } from "./db.js";
import {
  authenticate,
  requireRole,
  authorizeWrite,
  audit,
} from "./security.js";
import { productInput, imageUrl, id, version, HttpError } from "./domain.js";
export const catalog = Router();
async function publicProducts(
  db: Connection,
  filter: { category?: string; collection?: string; element?: string; slug?: string },
) {
  const rows = (
    await query(
      db,
      `SELECT p.* FROM dbo.v_StorefrontProducts p WHERE p.currency='VND' AND (@category IS NULL OR p.category=@category) AND (@element IS NULL OR p.elementCode=@element) AND (@slug IS NULL OR p.slug=@slug) AND (@collection IS NULL OR EXISTS(SELECT 1 FROM dbo.ProductCollections c WHERE c.ProductId=TRY_CONVERT(bigint,p.id) AND c.CollectionCode=@collection)) ORDER BY TRY_CONVERT(bigint,p.id) DESC`,
      {
        category: filter.category,
        collection: filter.collection,
        element: filter.element,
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
        label: ({ kim: "Kim", moc: "Mộc", thuy: "Thủy", hoa: "Hỏa", tho: "Thổ" } as Record<string, string>)[row.elementCode] || row.elementPinyin,
        color: row.elementColor || "transparent",
      },
      collections: collections.map((c) => c.code),
      detailPictures: images.map((i) => i.url),
      story: story.map((s) => ({
        heading: s.heading,
        body: s.body,
        ...(s.runsJson ? { runs: JSON.parse(s.runsJson) } : {}),
      })),
      badge: row.originalPrice
        ? "Giảm " + Math.round((1 - row.salePrice / row.originalPrice) * 100) + "%"
        : undefined,
    });
  }
  return output;
}
catalog.get("/products", async (req, res) => {
  const filter = z
    .object({
      category: z.enum(["necklace", "bracelet", "earrings"]).optional(),
      element: z.enum(["kim", "moc", "thuy", "hoa", "tho"]).optional(),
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
catalog.get("/special-programs", async (_req, res) => {
  const result = await query(await database(), `
    SELECT CONVERT(varchar(20), s.ProgramId) id, s.BannerUrl bannerUrl, p.slug, p.name
    FROM dbo.SpecialPrograms s
    JOIN dbo.v_StorefrontProducts p ON s.ProductId = CONVERT(bigint, p.id)
    WHERE s.DeletedAt IS NULL AND s.IsActive = 1 AND p.currency = 'VND'
    ORDER BY s.SortOrder, s.ProgramId`);
  res.json(result.recordset);
});

catalog.use("/admin", authenticate, requireRole("owner", "seller"));
catalog.get("/admin/special-programs", async (_req, res) => {
  const result = await query(await database(), `
    SELECT CONVERT(varchar(20), ProgramId) id, CONVERT(varchar(20), ProductId) productId,
           BannerUrl bannerUrl, SortOrder sortOrder, IsActive active,
           CONVERT(varchar(16), CONVERT(binary(8), RowVersion), 2) version
    FROM dbo.SpecialPrograms WHERE DeletedAt IS NULL ORDER BY SortOrder, ProgramId`);
  res.json(result.recordset);
});
const programInput = z.object({
  productId: id,
  bannerUrl: imageUrl,
  sortOrder: z.int().min(0).max(2147483647),
  active: z.boolean(),
});

async function saveProgram(req: Request, programId?: string) {
  const input = programInput.parse(req.body);
  const expected = programId ? Buffer.from(version.parse(req.body.version), "hex") : null;
  return transaction(async db => {
    await authorizeWrite(db, req, ["owner", "seller"]);
    const product = await query(db, `
      SELECT DisplayName name, ProductStatus status, Currency currency
      FROM dbo.Products WHERE ProductId = @productId AND DeletedAt IS NULL`, { productId: input.productId });
    const row = product.recordset[0];
    if (!row) throw new HttpError(404, "Không tìm thấy sản phẩm.");
    if (input.active && (row.status !== "active" || row.currency !== "VND"))
      throw new HttpError(400, "Chọn sản phẩm đang bán bằng VND để hiện banner.");
    const result = programId
      ? await query(db, `
          UPDATE dbo.SpecialPrograms
          SET ProductId=@productId, BannerUrl=@bannerUrl, SortOrder=@sortOrder, IsActive=@active
          OUTPUT CONVERT(varchar(20), inserted.ProgramId) id
          WHERE ProgramId=@programId AND DeletedAt IS NULL AND RowVersion=@expected`, { ...input, programId, expected })
      : await query(db, `
          INSERT dbo.SpecialPrograms(ProductId, BannerUrl, SortOrder, IsActive)
          OUTPUT CONVERT(varchar(20), inserted.ProgramId) id
          VALUES(@productId, @bannerUrl, @sortOrder, @active)`, input);
    const saved = result.recordset[0];
    if (!saved) throw new HttpError(409, "Banner đã thay đổi. Hãy tải lại trước khi lưu.");
    await audit(db, req.user!, programId ? "program.update" : "program.create", saved.id, row.name);
    return saved;
  });
}
catalog.post("/admin/special-programs", async (req, res) =>
  res.status(201).json(await saveProgram(req)),
);
catalog.put("/admin/special-programs/:id", async (req, res) =>
  res.json(await saveProgram(req, id.parse(req.params.id))),
);
catalog.delete("/admin/special-programs/:id", async (req, res) => {
  const programId = id.parse(req.params.id);
  const expected = Buffer.from(version.parse(req.body?.version), "hex");
  await transaction(async db => {
    await authorizeWrite(db, req, ["owner", "seller"]);
    const result = await query(db, `
      UPDATE dbo.SpecialPrograms SET IsActive=0, DeletedAt=SYSUTCDATETIME()
      OUTPUT CONVERT(varchar(20), inserted.ProductId) productId, inserted.SortOrder sortOrder
      WHERE ProgramId=@programId AND DeletedAt IS NULL AND RowVersion=@expected`, { programId, expected });
    const row = result.recordset[0];
    if (!row) throw new HttpError(409, "Banner đã thay đổi hoặc đã bị xóa. Hãy tải lại.");
    await audit(db, req.user!, "program.delete", programId,
      `Banner vị trí ${row.sortOrder}, sản phẩm #${row.productId}`);
  });
  res.sendStatus(204);
});

catalog.get("/admin/products", async (_req, res) =>
  res.json(
    (
      await query(
        await database(),
        `SELECT CONVERT(varchar(20),ProductId) id,ProductCode code,Slug slug,DisplayName name,PhoneticName phoneticName,CategoryCode category,ElementCode element,Material material,ListPrice listPrice,SalePrice salePrice,Currency currency,StockQuantity stockQuantity,ProductStatus status,CONVERT(varchar(16),CONVERT(binary(8),RowVersion),2) version  ,(SELECT TOP (1) ImageUrl FROM dbo.ProductImages i WHERE i.ProductId=dbo.Products.ProductId AND ImageRole='default' ORDER BY SortOrder) cardPic FROM dbo.Products WHERE DeletedAt IS NULL ORDER BY ProductId DESC`,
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
      `SELECT CONVERT(varchar(20),ProductId) id,ProductCode code,Slug slug,DisplayName name,PhoneticName phoneticName,CategoryCode category,ElementCode element,Material material,ListPrice listPrice,SalePrice salePrice,Currency currency,StockQuantity stockQuantity,ProductStatus status,CONVERT(varchar(16),CONVERT(binary(8),RowVersion),2) version FROM dbo.Products WHERE ProductId=@id AND DeletedAt IS NULL`,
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
        `UPDATE dbo.Products SET ProductCode=@code,Slug=@slug,DisplayName=@name,PhoneticName=@phoneticName,CategoryCode=@category,ElementCode=@element,Material=@material,ListPrice=@listPrice,SalePrice=@salePrice,Currency='VND',ProductStatus=@status,UpdatedAt=SYSUTCDATETIME() WHERE ProductId=@id AND DeletedAt IS NULL AND RowVersion=@version`,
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
  // Older clients send only a version when the user chooses "Ngừng bán".
  const input = z.object({ version, action: z.enum(["archive", "delete"]).default("archive") }).parse(req.body);
  const deleting = input.action === "delete";
  await transaction(async (db) => {
    await authorizeWrite(db, req, ["owner", "seller"]);
    const result = await query(
      db,
      `UPDATE dbo.Products
       SET ProductStatus='archived', UpdatedAt=SYSUTCDATETIME(),
           DeletedAt=CASE WHEN @deleting=1 THEN SYSUTCDATETIME() END
       OUTPUT inserted.ProductCode code, inserted.DisplayName name
       WHERE ProductId=@id AND DeletedAt IS NULL AND RowVersion=@version`,
      { id: productId, version: Buffer.from(input.version, "hex"), deleting },
    );
    const row = result.recordset[0];
    if (!row) throw new HttpError(409, "Sản phẩm đã thay đổi hoặc đã bị xóa. Hãy tải lại.");
    if (deleting) {
      // Preserve the banner so staff can reassign it to a different product.
      await query(db, `UPDATE dbo.SpecialPrograms SET IsActive=0
        WHERE ProductId=@id AND DeletedAt IS NULL AND IsActive=1`, { id: productId });
    }
    await audit(db, req.user!, "product." + input.action, productId, `${row.code} — ${row.name}`);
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
        `UPDATE dbo.Products SET StockQuantity=StockQuantity+@delta,UpdatedAt=SYSUTCDATETIME() OUTPUT inserted.StockQuantity quantity WHERE ProductId=@id AND DeletedAt IS NULL AND RowVersion=@version AND CONVERT(bigint,StockQuantity)+@delta BETWEEN 0 AND 2147483647`,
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
// Only browser credentials belong here. Google authorization stays in the editor.
catalog.get("/admin/images/drive-config", (_req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const appId = clientId?.match(/^(\d+)-[\w-]+\.apps\.googleusercontent\.com$/)?.[1];
  const apiKey = process.env.GOOGLE_PICKER_API_KEY?.trim();
  res.json(appId && apiKey ? { clientId, appId, apiKey } : null);
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024, files: 1 },
});
catalog.post("/admin/images", upload.single("image"), async (req, res) => {
  if (!req.file) throw new HttpError(400, "Chọn một ảnh PNG/JPEG/WebP.");
  const metadata = await sharp(req.file.buffer, {
    limitInputPixels: 40000000,
  }).metadata().catch(() => { throw new HttpError(400, "Không đọc được ảnh. Hãy xuất lại PNG/JPEG/WebP; ảnh tối đa 40 triệu điểm ảnh."); });
  if (!["png", "jpeg", "webp"].includes(metadata.format || ""))
    throw new HttpError(400, "Chỉ chấp nhận PNG/JPEG/WebP.");
  const file = randomUUID() + ".webp";
  await mkdir("uploads", { recursive: true });
  await sharp(req.file.buffer, { limitInputPixels: 40000000 })
    .rotate()
    .webp({ quality: 90 })
    .toFile("uploads/" + file)
    .catch(() => { throw new HttpError(400, "Không xử lý được ảnh. Hãy xuất lại PNG/JPEG/WebP rồi tải lại."); });
  await transaction(async (db) => {
    await authorizeWrite(db, req, ["owner", "seller"]);
    await audit(db, req.user!, "image.upload", file, "Tải ảnh sản phẩm");
  });
  res.status(201).json({ url: "/uploads/" + file });
});
