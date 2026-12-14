import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { promisify } from "node:util";
import type { Request, Response, NextFunction } from "express";
import { database, query, type Connection } from "./db.js";
import { HttpError } from "./domain.js";
const scrypt = promisify(scryptCallback);
export const tokenHash = (token: string) =>
  createHash("sha256").update(token).digest();
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return (
    salt + ":" + ((await scrypt(password, salt, 64)) as Buffer).toString("hex")
  );
}
export async function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const actual = (await scrypt(password, salt, 64)) as Buffer;
  const expected = Buffer.from(hash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
export interface User {
  id: string;
  name: string;
  email: string;
  role: "owner" | "seller" | "customer";
}
declare global {
  namespace Express {
    interface Request {
      user?: User;
      sessionHash?: Buffer;
    }
  }
}
export async function sessionUser(req: Request): Promise<User | undefined> {
  const token = req.cookies?.lg_session;
  if (typeof token !== "string" || token.length !== 64) return;
  req.sessionHash = tokenHash(token);
  const result = await query(
    await database(),
    `SELECT CONVERT(varchar(20),c.CustomerId) id,c.FullName name,c.Email email,c.AccountRole role FROM dbo.CustomerSessions s JOIN dbo.Customers c ON c.CustomerId=s.CustomerId WHERE s.TokenHash=@hash AND s.RevokedAt IS NULL AND s.ExpiresAt>SYSUTCDATETIME() AND c.IsActive=1 AND c.DeletedAt IS NULL`,
    { hash: req.sessionHash },
  );
  return result.recordset[0];
}
export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const user = await sessionUser(req);
  if (!req.sessionHash) throw new HttpError(401, "Vui lòng đăng nhập.");
  if (!user)
    throw new HttpError(401, "Phiên đăng nhập đã hết hạn hoặc bị thu hồi.");
  req.user = user;
  next();
}
export const requireRole =
  (...roles: string[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role))
      throw new HttpError(403, "Bạn không có quyền thực hiện thao tác này.");
    next();
  };
// Recheck inside each write transaction. The shared lock blocks concurrent account revocation.
export async function authorizeWrite(
  db: Connection,
  req: Request,
  roles = ["owner", "seller", "customer"],
) {
  const row = (
    await query(
      db,
      `SELECT c.AccountRole FROM dbo.Customers c WITH (HOLDLOCK) JOIN dbo.CustomerSessions s WITH (HOLDLOCK) ON s.CustomerId=c.CustomerId WHERE c.CustomerId=@id AND c.IsActive=1 AND c.DeletedAt IS NULL AND s.TokenHash=@hash AND s.RevokedAt IS NULL AND s.ExpiresAt>SYSUTCDATETIME()`,
      { id: req.user!.id, hash: req.sessionHash },
    )
  ).recordset[0];
  if (!row || !roles.includes(row.AccountRole))
    throw new HttpError(
      403,
      "Quyền truy cập đã thay đổi. Vui lòng đăng nhập lại.",
    );
}
export async function audit(
  db: Connection,
  user: User,
  action: string,
  entityId: string,
  details: string,
) {
  await query(
    db,
    `INSERT dbo.AuditEvents(ActorId,ActorName,Action,EntityId,Details) VALUES(@id,@name,@action,@entityId,@details)`,
    { id: user.id, name: user.name, action, entityId, details },
  );
}
export async function issueSession(
  db: Connection,
  customerId: string,
  res: Response,
  remember = true,
) {
  const token = randomBytes(32).toString("hex");
  await query(
    db,
    `INSERT dbo.CustomerSessions(CustomerId,TokenHash,ExpiresAt) VALUES(@id,@hash,DATEADD(hour,12,SYSUTCDATETIME()))`,
    { id: customerId, hash: tokenHash(token) },
  );
  res.cookie("lg_session", token, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === "true",
    sameSite: "strict",
    ...(remember ? { maxAge: 12 * 3600000 } : {}),
    path: "/api",
  });
}
