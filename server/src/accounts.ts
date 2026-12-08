import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { database, query, transaction } from "./db.js";
import {
  credentials,
  registration,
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
      `SELECT CONVERT(varchar(20),c.CustomerId) id,c.FullName name,c.Email email,c.AccountRole role,k.PasswordHash FROM dbo.Customers c JOIN dbo.CustomerCredentials k ON k.CustomerId=c.CustomerId WHERE c.Email=@email AND c.IsActive=1 AND c.DeletedAt IS NULL`,
      { email: input.email },
    )
  ).recordset[0];
  // Compute a real scrypt hash even when the address does not exist.
  if (!found) {
    await hashPassword(input.password);
    throw new HttpError(401, "Email hoặc mật khẩu không đúng.");
  }
  if (!(await checkPassword(input.password, found.PasswordHash)))
    throw new HttpError(401, "Email hoặc mật khẩu không đúng.");
  await transaction(async (db) => {
    const current = (
      await query(
        db,
        `SELECT CustomerId FROM dbo.Customers WITH (UPDLOCK,HOLDLOCK) WHERE CustomerId=@id AND IsActive=1 AND DeletedAt IS NULL`,
        { id: found.id },
      )
    ).recordset[0];
    if (!current) throw new HttpError(401, "Tài khoản không còn hoạt động.");
    await issueSession(db, found.id, res);
  });
  delete found.PasswordHash;
  res.json(found);
});
accounts.get("/auth/me", authenticate, (req, res) => res.json(req.user));
accounts.post("/auth/logout", authenticate, async (req, res) => {
  await query(
    await database(),
    `UPDATE dbo.CustomerSessions SET RevokedAt=SYSUTCDATETIME() WHERE TokenHash=@hash`,
    { hash: req.sessionHash },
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
    if (!row || !(await checkPassword(input.currentPassword, row.PasswordHash)))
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
