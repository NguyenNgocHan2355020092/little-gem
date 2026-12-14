import { createHash, createHmac } from "node:crypto";
import { z } from "zod";
import { registration } from "./domain.js";

export type Provider = "google" | "facebook";
const graph = "https://graph.facebook.com/v26.0";

export function configuration(provider: Provider) {
  const google = provider === "google";
  const id = (google ? process.env.GOOGLE_CLIENT_ID : process.env.FACEBOOK_APP_ID)?.trim();
  const secret = (google ? process.env.GOOGLE_CLIENT_SECRET : process.env.FACEBOOK_APP_SECRET)?.trim();
  return id && secret ? { id, secret } : null;
}

export interface Flow {
  provider: Provider;
  redirect: string;
  verifier: string;
}

export function authorizeUrl(flow: Flow, id: string, state: string) {
  const google = flow.provider === "google";
  const url = new URL(
    google ? "https://accounts.google.com/o/oauth2/v2/auth" : "https://www.facebook.com/v26.0/dialog/oauth",
  );
  url.search = new URLSearchParams({
    client_id: id,
    redirect_uri: flow.redirect,
    state,
    response_type: "code",
    scope: google ? "openid email profile" : "public_profile,email",
  }).toString();
  if (google) {
    url.searchParams.set("code_challenge_method", "S256");
    url.searchParams.set("code_challenge", createHash("sha256").update(flow.verifier).digest("base64url"));
  }
  return url.href;
}

async function json(url: string, options: RequestInit) {
  const response = await fetch(url, { ...options, redirect: "error", signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error("OAuth request failed");
  return response.json();
}

const profile = z.object({
  sub: z.string().regex(/^[!-~]{1,255}$/),
  email: registration.shape.email,
  name: registration.shape.name,
});

export type Identity = z.infer<typeof profile>;

// Only use the access token obtained directly from the provider for this code.
export async function identify(flow: Flow, code: string): Promise<Identity> {
  const client = configuration(flow.provider);
  if (!client) throw new Error("Provider disabled");
  const google = flow.provider === "google";
  const body = new URLSearchParams({
    client_id: client.id,
    client_secret: client.secret,
    redirect_uri: flow.redirect,
    code,
    grant_type: "authorization_code",
  });
  if (google) body.set("code_verifier", flow.verifier);
  const tokens = await json(google ? "https://oauth2.googleapis.com/token" : graph + "/oauth/access_token", {
    method: "POST",
    body,
  });
  const token = z.string().min(1).parse(tokens.access_token);
  const headers = { Authorization: "Bearer " + token };
  if (google) {
    const info = await json("https://openidconnect.googleapis.com/v1/userinfo", { headers });
    if (info.email_verified !== true) throw new MissingEmail();
    return readProfile(info.sub, info.email, info.name);
  }
  const proof = createHmac("sha256", client.secret).update(token).digest("hex");
  const info = await json(graph + "/me?fields=id,name,email&appsecret_proof=" + proof, { headers });
  return readProfile(info.id, info.email, info.name);
}

export class MissingEmail extends Error {}

function readProfile(sub: unknown, email: unknown, name: unknown) {
  if (!registration.shape.email.safeParse(email).success) throw new MissingEmail();
  return profile.parse({ sub, email, name: name || "Khách hàng" });
}
