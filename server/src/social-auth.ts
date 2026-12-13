import { randomBytes } from "node:crypto";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { query, transaction, type Connection } from "./db.js";
import { HttpError } from "./domain.js";
import { issueSession } from "./security.js";
import {
  authorizeUrl,
  configuration,
  identify,
  MissingEmail,
  type Flow,
  type Identity,
  type Provider,
} from "./social-providers.js";

const ttl = 10 * 60 * 1000;
const cookiePath = "/api/auth/oauth";
const random = () => randomBytes(32).toString("base64url");
const start = z.object({
  register: z.boolean(),
  remember: z.boolean(),
  returnTo: z.string().regex(/^\/(checkout|products\/[a-z0-9-]{1,160})?$/),
});
interface Attempt extends Flow, z.infer<typeof start> {
  expires: number;
  browser: string;
}

class AccountError extends Error {}

async function customer(db: Connection, provider: Provider, identity: Identity) {
  const { sub, name, email } = identity;
  const linked = (
    await query(
      db,
      `
    SELECT CONVERT(varchar(20),c.CustomerId) id, c.IsActive active, c.DeletedAt deleted, c.AccountRole role
    FROM dbo.CustomerIdentities i WITH (UPDLOCK,HOLDLOCK)
    JOIN dbo.Customers c WITH (UPDLOCK,HOLDLOCK) ON i.CustomerId=c.CustomerId
    WHERE i.Provider=@provider AND i.Subject=@sub`,
      { provider, sub },
    )
  ).recordset[0];
  if (linked) {
    if (!linked.active || linked.deleted || linked.role !== "customer") throw new AccountError("blocked");
    return linked.id;
  }

  // An email match alone cannot authorize access to an existing account.
  const existing = await query(
    db,
    "SELECT CustomerId FROM dbo.Customers WITH (UPDLOCK,HOLDLOCK) WHERE Email=@email",
    { email },
  );
  if (existing.recordset.length) throw new AccountError("exists");
  const result = await query(
    db,
    `
    INSERT dbo.Customers(FullName,Email,AccountRole,EmailVerifiedAt)
    OUTPUT CONVERT(varchar(20),inserted.CustomerId) id
    VALUES(@name,@email,'customer',CASE WHEN @provider='google' THEN SYSUTCDATETIME() END)`,
    { name, email, provider },
  );
  const id = result.recordset[0].id;
  await query(db, "INSERT dbo.CustomerIdentities(Provider,Subject,CustomerId) VALUES(@provider,@sub,@id)", {
    provider,
    sub,
    id,
  });
  return id;
}

function allowedOrigin(origin: string, host: string | undefined) {
  const configured = new URL(process.env.APP_ORIGIN || "http://localhost:5173");
  if (origin === configured.origin)
    return (
      configured.protocol === "https:" ||
      (process.env.NODE_ENV !== "production" && ["localhost", "127.0.0.1"].includes(configured.hostname))
    );
  // Development can use localhost instead of the numeric loopback address.
  return (
    process.env.NODE_ENV !== "production" &&
    ["localhost", "127.0.0.1"].includes(configured.hostname) &&
    ["localhost", "127.0.0.1"].some((name) => {
      const alias = new URL(configured);
      alias.hostname = name;
      return alias.origin === origin && alias.host === host;
    })
  );
}

export function socialAuth() {
  const router = Router();
  // The local API runs in one process. A restart invalidates unfinished attempts.
  const attempts = new Map<string, Attempt>();
  router.post("/auth/oauth/:provider/start", rateLimit({ windowMs: 60000, limit: 20 }), (req, res) => {
    const provider = z.enum(["google", "facebook"]).parse(req.params.provider);
    const client = configuration(provider);
    if (!client) throw new HttpError(503, "Dịch vụ chưa khả dụng.", "OAUTH_DISABLED");
    const origin = req.get("Origin") || "";
    if (!allowedOrigin(origin, req.get("Host")))
      throw new HttpError(403, "Hãy mở đúng địa chỉ cửa hàng đã cấu hình.");
    // Meta's HTTP development exception applies to localhost, not its numeric alias.
    if (provider === "facebook" && origin.startsWith("http://") && new URL(origin).hostname === "127.0.0.1")
      throw new HttpError(400, "Facebook cần địa chỉ localhost.", "FACEBOOK_LOCALHOST");
    const data = start.parse(req.body);
    const now = Date.now();
    for (const [key, attempt] of attempts) if (attempt.expires <= now) attempts.delete(key);
    if (attempts.size >= 1000) throw new HttpError(429, "Vui lòng thử lại sau.");
    const state = random();
    const flow = {
      ...data,
      provider,
      redirect: origin + cookiePath + "/" + provider + "/callback",
      verifier: random(),
      browser: random(),
      expires: now + ttl,
    };
    attempts.set(state, flow);
    res.cookie("lg_oauth", flow.browser, {
      httpOnly: true,
      sameSite: "lax",
      path: cookiePath,
      maxAge: ttl,
      secure: origin.startsWith("https:"),
    });
    res.json({ url: authorizeUrl(flow, client.id, state) });
  });

  router.get("/auth/oauth/:provider/callback", async (req, res) => {
    const state = typeof req.query.state === "string" ? req.query.state : "";
    const flow = attempts.get(state);
    if (
      !flow ||
      flow.expires <= Date.now() ||
      flow.provider !== req.params.provider ||
      flow.browser !== req.cookies.lg_oauth ||
      new URL(flow.redirect).host !== req.get("Host")
    ) {
      return res.redirect(303, "/login?oauthError=expired");
    }
    attempts.delete(state);
    res.clearCookie("lg_oauth", { path: cookiePath });
    const fail = (reason: string) => {
      const params = new URLSearchParams({ oauthError: reason });
      if (flow.returnTo !== "/") params.set("returnTo", flow.returnTo);
      res.redirect(303, (flow.register ? "/register?" : "/login?") + params);
    };
    const { code, error } = req.query;
    if (error === "access_denied") return fail("cancelled");
    if (error || typeof code !== "string" || !code || code.length > 4096) return fail("failed");
    try {
      const identity = await identify(flow, code);
      await transaction(async (db) => {
        const id = await customer(db, flow.provider, identity);
        await issueSession(db, id, res, flow.remember);
      });
      res.redirect(303, flow.returnTo);
    } catch (err) {
      if (err instanceof MissingEmail) return fail("email");
      if (err instanceof AccountError) return fail(err.message);
      // Never return OAuth payloads or a session cookie from a failed commit.
      res.removeHeader("Set-Cookie");
      res.clearCookie("lg_oauth", { path: cookiePath });
      console.error("OAuth sign-in failed", flow.provider, err instanceof Error ? err.name : "unknown");
      fail("failed");
    }
  });
  return router;
}
