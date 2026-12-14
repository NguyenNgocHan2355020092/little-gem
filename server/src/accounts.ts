import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import multer from 'multer';
import sharp from 'sharp';
import { mkdir, unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { database, query, transaction } from "./db.js";
import {
  credentials,
  registration,
  profileInput,
  addressInput,
  id,
  HttpError,
  auditActor,
} from "./domain.js";
import {
  authenticate,
  requireRole,
  hashPassword,
  checkPassword,
  issueSession,
  tokenHash,
  authorizeWrite,
  audit,
  type User,
} from "./security.js";
export const accounts = Router();
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});
const disabledAccountMessage = "Xin lỗi, tài khoản của quý khách hiện đã bị vô hiệu hoá.";
accounts.post("/auth/account-status", rateLimit({ windowMs: 60000, limit: 30, standardHeaders: "draft-8", legacyHeaders: false }), async (req, res) => {
  const { email } = credentials.pick({ email: true }).parse(req.body);
  const disabled = (await query(await database(),
    "SELECT CustomerId FROM dbo.Customers WHERE Email=@email AND IsActive=0 AND DeletedAt IS NULL", { email })).recordset.length > 0;
  // Only disclose the disabled state requested by the login UI, never profile or role data.
  res.set("Cache-Control", "no-store").json({ message: disabled ? disabledAccountMessage : null });
});
// Local demo recovery only; never expose the shared code in production.
accounts.post("/auth/demo-recovery", limiter, async (req, res) => {
  if (process.env.NODE_ENV === "production" || process.env.DEMO_PASSWORD_RECOVERY !== "true")
    throw new HttpError(404, "Khôi phục thử nghiệm chưa được bật.");
  const input = z.object({ identifier: z.string().trim().min(1).max(254), code: z.literal("123456").optional(), password: z.string().min(12).max(128).optional() }).parse(req.body);
  await transaction(async db => {
    const rows = (await query(db, `SELECT c.CustomerId id, k.CustomerId credentialId
      FROM dbo.Customers c WITH (UPDLOCK,HOLDLOCK)
      LEFT JOIN dbo.CustomerCredentials k ON k.CustomerId=c.CustomerId
      WHERE (c.Email=@identifier OR c.Phone=@identifier) AND c.IsActive=1 AND c.DeletedAt IS NULL`, { identifier: input.identifier })).recordset;
    if (rows.length !== 1) throw new HttpError(400, "Không tìm thấy tài khoản duy nhất. Hãy dùng email đã đăng ký.");
    if (!rows[0].credentialId) throw new HttpError(400, "Hãy đăng nhập lại bằng Google hoặc Facebook như lần đầu.");
    if (input.password) {
      if (!input.code) throw new HttpError(400, "Vui lòng nhập passcode.");
      const hash = await hashPassword(input.password);
      await query(db, "UPDATE dbo.CustomerCredentials SET PasswordHash=@hash,PasswordChangedAt=SYSUTCDATETIME() WHERE CustomerId=@id; UPDATE dbo.CustomerSessions SET RevokedAt=SYSUTCDATETIME() WHERE CustomerId=@id AND RevokedAt IS NULL", { id: rows[0].id, hash });
    }
  });
  res.json({ ok: true });
});
accounts.post("/auth/register", limiter, async (req, res) => {
  const input = registration.parse(req.body);
  const hash = await hashPassword(input.password);
  const user = await transaction(async (db) => {
    const result = await query(
      db,
      `INSERT dbo.Customers(Email,FullName) OUTPUT CONVERT(varchar(20),inserted.CustomerId) id VALUES(@email,@name)`,
      input,
    );
    const id = result.recordset[0].id;
    await query(
      db,
      `INSERT dbo.CustomerCredentials(CustomerId,PasswordHash) VALUES(@id,@hash)`,
      { id, hash },
    );
    return {
      id,
      name: input.name,
      email: input.email,
      role: "customer",
    } as User;
  });
  res.status(201).json(user);
});
accounts.post("/auth/login", limiter, async (req, res) => {
  const input = credentials.parse(req.body);
  const found = (
    await query(
      await database(),
      `SELECT CONVERT(varchar(20),c.CustomerId) id,c.FullName name,c.Email email,c.AccountRole role,c.IsActive active,k.PasswordHash FROM dbo.Customers c JOIN dbo.CustomerCredentials k ON k.CustomerId=c.CustomerId WHERE c.Email=@email AND c.DeletedAt IS NULL`,
      { email: input.email },
    )
  ).recordset[0];
  // Compute a real scrypt hash even when the address does not exist.
  if (!found) {
    await hashPassword(input.password);
    throw new HttpError(401, "Email hoặc mật khẩu không đúng.");
  }
  if (!found.active) throw new HttpError(403, disabledAccountMessage);
  if (!(await checkPassword(input.password, found.PasswordHash)))
    throw new HttpError(401, "Email hoặc mật khẩu không đúng.");
  await transaction(async (db) => {
    const current = (
      await query(
        db,
        `SELECT IsActive active FROM dbo.Customers WITH (UPDLOCK,HOLDLOCK) WHERE CustomerId=@id AND DeletedAt IS NULL`,
        { id: found.id },
      )
    ).recordset[0];
    if (!current) throw new HttpError(401, "Tài khoản không còn hoạt động.");
    if (!current.active) throw new HttpError(403, disabledAccountMessage);
    await issueSession(db, found.id, res, req.body.remember !== false);
  });
  delete found.PasswordHash;
  delete found.active;
  res.json(found);
});
accounts.get("/auth/me", authenticate, (req, res) => res.json(req.user));
accounts.get('/account/profile', authenticate, async (req, res) => {
  const db = await database();
  const profile = (await query(db, `SELECT FullName name,Email email,Phone phone,AvatarUrl avatarUrl,
    Gender gender,CONVERT(varchar(10),DateOfBirth,23) dateOfBirth FROM dbo.Customers WHERE CustomerId=@id`, { id: req.user!.id })).recordset[0];
  profile.addresses = (await query(db, `SELECT CONVERT(varchar(20),a.AddressId) id,a.RecipientName recipient,a.Phone phone,
    a.AddressLine1 address,a.City ward,a.Region region,a.IsDefault isDefault,r.RegionId regionId
    FROM dbo.CustomerAddresses a LEFT JOIN dbo.ShippingRegions r ON r.RegionName=a.Region
    WHERE a.CustomerId=@id ORDER BY a.IsDefault DESC,a.AddressId DESC`, { id: req.user!.id })).recordset;
  res.json({ ...profile, id: req.user!.id });
});
accounts.patch('/account/profile', authenticate, async (req, res) => {
  const input = profileInput.parse(req.body);
  await transaction(async db => {
    await authorizeWrite(db, req);
    await query(db, `UPDATE dbo.Customers SET FullName=@name,EmailVerifiedAt=CASE WHEN Email=@email THEN EmailVerifiedAt ELSE NULL END,Email=@email,Phone=NULLIF(@phone,''),
      Gender=NULLIF(@gender,''),DateOfBirth=CONVERT(date,NULLIF(@dateOfBirth,'')),UpdatedAt=SYSUTCDATETIME()
      WHERE CustomerId=@id`, { ...input, id: req.user!.id });
    await audit(db, req.user!, 'account.profile-update', req.user!.id, 'Cập nhật hồ sơ cá nhân');
  });
  res.sendStatus(204);
});
accounts.post('/account/addresses', authenticate, async (req, res) => {
  const input = addressInput.parse(req.body);
  const result = await transaction(async db => {
    await authorizeWrite(db, req);
    const region = (await query(db, 'SELECT RegionName name FROM dbo.ShippingRegions WHERE RegionId=@id AND IsActive=1', { id: input.regionId })).recordset[0];
    if (!region) throw new HttpError(400, 'Khu vực chưa hỗ trợ giao hàng.');
    const existing = (await query(db, 'SELECT AddressId FROM dbo.CustomerAddresses WITH (UPDLOCK,HOLDLOCK) WHERE CustomerId=@id', { id: req.user!.id })).recordset;
    const isDefault = input.isDefault || existing.length === 0;
    if (isDefault) await query(db, 'UPDATE dbo.CustomerAddresses SET IsDefault=0 WHERE CustomerId=@id', { id: req.user!.id });
    return (await query(db, `INSERT dbo.CustomerAddresses(CustomerId,RecipientName,Phone,AddressLine1,City,Region,CountryCode,IsDefault)
      OUTPUT CONVERT(varchar(20),inserted.AddressId) id VALUES(@customer,@recipient,@phone,@address,@ward,@region,'VN',@isDefault)`,
      { ...input, customer: req.user!.id, region: region.name, isDefault })).recordset[0];
  });
  res.status(201).json(result);
});
accounts.patch('/account/addresses/:id/default', authenticate, async (req, res) => {
  const address = id.parse(req.params.id);
  await transaction(async db => {
    await authorizeWrite(db, req);
    const row = (await query(db, 'SELECT AddressId FROM dbo.CustomerAddresses WITH (UPDLOCK,HOLDLOCK) WHERE AddressId=@address AND CustomerId=@customer', { address, customer: req.user!.id })).recordset[0];
    if (!row) throw new HttpError(404, 'Không tìm thấy địa chỉ.');
    await query(db, 'UPDATE dbo.CustomerAddresses SET IsDefault=0 WHERE CustomerId=@customer; UPDATE dbo.CustomerAddresses SET IsDefault=1,UpdatedAt=SYSUTCDATETIME() WHERE AddressId=@address AND CustomerId=@customer', { address, customer: req.user!.id });
  });
  res.sendStatus(204);
});
const avatarUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });
accounts.post('/account/avatar', authenticate, limiter, avatarUpload.single('image'), async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Chọn ảnh PNG/JPEG/WebP.');
  const picture = sharp(req.file.buffer, { limitInputPixels: 16000000 });
  const metadata = await picture.metadata().catch(() => { throw new HttpError(400, 'Ảnh không hợp lệ.'); });
  if (!['png', 'jpeg', 'webp'].includes(metadata.format || '')) throw new HttpError(400, 'Chỉ chấp nhận PNG/JPEG/WebP.');
  const file = 'avatar-' + randomUUID() + '.webp';
  await mkdir('uploads', { recursive: true });
  await picture.rotate().resize(384, 384, { fit: 'cover' }).webp({ quality: 85 }).toFile('uploads/' + file);
  try {
    await transaction(async db => {
      await authorizeWrite(db, req);
      await query(db, 'UPDATE dbo.Customers SET AvatarUrl=@url,UpdatedAt=SYSUTCDATETIME() WHERE CustomerId=@id', { url: '/uploads/' + file, id: req.user!.id });
    });
  } catch (error) { await unlink('uploads/' + file).catch(() => {}); throw error; }
  res.status(201).json({ url: '/uploads/' + file });
});
accounts.post("/auth/logout", async (req, res) => {
  // Logging out is safe to repeat after expiry, locking or another tab's logout.
  const token = req.cookies?.lg_session;
  if (typeof token === "string" && /^[a-f0-9]{64}$/.test(token)) await query(
    await database(),
    `UPDATE dbo.CustomerSessions SET RevokedAt=SYSUTCDATETIME() WHERE TokenHash=@hash`,
    { hash: tokenHash(token) },
  );
  res.clearCookie("lg_session", { path: "/api" });
  res.sendStatus(204);
});
accounts.get(
  "/admin/accounts",
  authenticate,
  requireRole("owner"),
  async (_req, res) =>
    res.json(
      (
        await query(
          await database(),
          `SELECT CONVERT(varchar(20),CustomerId) id,FullName name,Email email,AccountRole role,IsActive active,DeletedAt deletedAt FROM dbo.Customers ORDER BY CustomerId DESC`,
        )
      ).recordset,
    ),
);
accounts.post(
  "/admin/accounts",
  authenticate,
  requireRole("owner"),
  async (req, res) => {
    const input = registration.parse(req.body);
    const hash = await hashPassword(input.password);
    const result = await transaction(async (db) => {
      await authorizeWrite(db, req, ["owner"]);
      const id = (
        await query(
          db,
          `INSERT dbo.Customers(Email,FullName,AccountRole) OUTPUT CONVERT(varchar(20),inserted.CustomerId) id VALUES(@email,@name,'seller')`,
          { email: input.email, name: input.name },
        )
      ).recordset[0].id;
      await query(
        db,
        `INSERT dbo.CustomerCredentials(CustomerId,PasswordHash) VALUES(@id,@hash)`,
        { id, hash },
      );
      await audit(
        db,
        req.user!,
        "account.create",
        id,
        "Tạo nhân viên bán hàng",
      );
      return { id };
    });
    res.status(201).json(result);
  },
);
accounts.patch(
  "/admin/accounts/:id",
  authenticate,
  requireRole("owner"),
  async (req, res) => {
    const target = id.parse(req.params.id);
    const { action } = z
      .object({
        action: z.enum([
          "lock",
          "unlock",
          "delete",
          "grant-seller",
          "revoke-seller",
        ]),
      })
      .parse(req.body);
    await transaction(async (db) => {
      await authorizeWrite(db, req, ["owner"]);
      const row = (
        await query(
          db,
          `SELECT AccountRole,DeletedAt FROM dbo.Customers WITH (UPDLOCK,HOLDLOCK) WHERE CustomerId=@id`,
          { id: target },
        )
      ).recordset[0];
      if (!row) throw new HttpError(404, "Không tìm thấy tài khoản.");
      if (row.AccountRole === "owner" || target === req.user!.id)
        throw new HttpError(
          409,
          "Không thể khóa, xóa hoặc đổi quyền chủ cửa hàng.",
        );
      if (row.DeletedAt)
        throw new HttpError(409, "Tài khoản đã xóa không thể khôi phục.");
      const changes = {
        lock: "IsActive=0",
        unlock: "IsActive=1",
        delete: "IsActive=0,DeletedAt=SYSUTCDATETIME()",
        "grant-seller": "AccountRole='seller'",
        "revoke-seller": "AccountRole='customer'",
      };
      await query(
        db,
        `UPDATE dbo.Customers SET ${changes[action]},UpdatedAt=SYSUTCDATETIME() WHERE CustomerId=@id; UPDATE dbo.CustomerSessions SET RevokedAt=SYSUTCDATETIME() WHERE CustomerId=@id AND RevokedAt IS NULL;`,
        { id: target },
      );
      if (action === "delete")
        await query(
          db,
          `DELETE dbo.CustomerCredentials WHERE CustomerId=@id; UPDATE dbo.PasswordResetTokens SET ConsumedAt=SYSUTCDATETIME() WHERE CustomerId=@id AND ConsumedAt IS NULL`,
          { id: target },
        );
      await audit(
        db,
        req.user!,
        "account." + action,
        target,
        "Thay đổi tài khoản: " + action,
      );
    });
    res.sendStatus(204);
  },
);
accounts.get(
  "/admin/audit",
  authenticate,
  requireRole("owner", "seller"),
  async (req, res) => {
    const before = req.query.before
      ? id.parse(req.query.before)
      : "9223372036854775807";
    const rows = (
      await query(
        await database(),
        `SELECT TOP (100) CONVERT(varchar(20),a.AuditId) id,a.ActorName name,c.DeletedAt deletedAt,a.Action action,a.EntityId entityId,a.Details details,a.CreatedAt createdAt FROM dbo.AuditEvents a JOIN dbo.Customers c ON c.CustomerId=a.ActorId WHERE a.AuditId<@before ORDER BY a.AuditId DESC`,
        { before },
      )
    ).recordset;
    res.json(
      rows.map((row) => ({
        ...row,
        actor: auditActor(row.name, row.deletedAt),
      })),
    );
  },
);
accounts.post("/auth/password", authenticate, limiter, async (req, res) => {
  const input = z
    .object({
      currentPassword: z.string().min(1).max(128),
      newPassword: z.string().min(12).max(128),
    })
    .parse(req.body);
  const hash = await hashPassword(input.newPassword);
  await transaction(async (db) => {
    await authorizeWrite(db, req);
    const row = (
      await query(
        db,
        "SELECT PasswordHash FROM dbo.CustomerCredentials WITH (UPDLOCK,HOLDLOCK) WHERE CustomerId=@id",
        { id: req.user!.id },
      )
    ).recordset[0];
    if (!row) throw new HttpError(400, "Tài khoản này dùng Google hoặc Facebook và chưa có mật khẩu riêng.");
    if (!(await checkPassword(input.currentPassword, row.PasswordHash)))
      throw new HttpError(400, "Mật khẩu hiện tại không đúng.");
    await query(
      db,
      "UPDATE dbo.CustomerCredentials SET PasswordHash=@hash,PasswordChangedAt=SYSUTCDATETIME() WHERE CustomerId=@id; UPDATE dbo.CustomerSessions SET RevokedAt=SYSUTCDATETIME() WHERE CustomerId=@id AND RevokedAt IS NULL;",
      { id: req.user!.id, hash },
    );
    await audit(
      db,
      req.user!,
      "account.password-change",
      req.user!.id,
      "Đổi mật khẩu và thu hồi mọi phiên đăng nhập.",
    );
  });
  res.clearCookie("lg_session", { path: "/api" });
  res.sendStatus(204);
});
