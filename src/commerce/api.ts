export interface User {
  id: string;
  name: string;
  email: string;
  role: "owner" | "seller" | "customer";
}
export interface ShippingRegion { id: number; name: string; fee: number }
export interface CustomerAddress {
  id: string; recipient: string; phone: string; address: string; ward: string;
  region: string; regionId: number | null; isDefault: boolean;
}
export interface CustomerProfile {
  id: string;
  name: string; email: string; phone: string | null; gender: string | null;
  dateOfBirth: string | null; avatarUrl: string | null; addresses: CustomerAddress[];
}
export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string) { super(message); }
}
export async function api<T = any>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const form = body instanceof FormData;
  const response = await fetch("/api" + path, {
    method,
    credentials: "same-origin",
    headers: {
      "X-Little-Gem": "1",
      ...(form ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : form ? body : JSON.stringify(body),
  }).catch(() => { throw new Error("Không thể kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại."); });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    const fallback = response.status === 429
      ? "Bạn thao tác quá nhiều lần. Vui lòng chờ rồi thử lại."
      : "Không thể xử lý yêu cầu. Vui lòng thử lại.";
    throw new ApiError(response.status, typeof error?.message === "string" ? error.message : fallback, error?.code);
  }
  if (path === "/auth/login" || path === "/auth/logout") {
    // Other tabs share the cookie. The signal carries no account or cart data.
    try { localStorage.setItem("lg-session-change", crypto.randomUUID()); } catch { /* Storage may be disabled. */ }
    window.dispatchEvent(new Event("accountchange"));
  }
  return response.status === 204 ? (undefined as T) : response.json();
}
export const formatMoney = (value: number, currency = "VND") =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency }).format(value);
export interface CartItem {
  productId: string;
  quantity: number;
}
function validProductId(value: unknown): value is string {
  return typeof value === "string" && /^[1-9][0-9]{0,18}$/.test(value) && BigInt(value) <= 9223372036854775807n;
}
// Never fall back to the old shared key. Its contents have no verifiable owner.
const cartKey = (customerId: string) => "little-gem-cart:" + customerId;
export const selectionKey = (customerId: string) => "lg-cart-selected:" + customerId;
export function readSelection(customerId: string | undefined): string[] {
  if (!customerId) return [];
  try {
    const ids: unknown = JSON.parse(sessionStorage.getItem(selectionKey(customerId)) || "[]");
    return Array.isArray(ids) ? ids.filter(validProductId) : [];
  } catch { return []; }
}
function legacyCart(customerId: string): CartItem[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(cartKey(customerId)) || "[]");
    if (!Array.isArray(value)) return [];
    const quantities = new Map<string, number>();
    for (const item of value) {
      if (!item || !validProductId(item.productId) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 999) continue;
      quantities.set(item.productId, Math.min(999, (quantities.get(item.productId) || 0) + item.quantity));
    }
    return [...quantities].map(([productId, quantity]) => ({ productId, quantity }));
  } catch {
    return [];
  }
}
export interface AccountCart { customerId: string; items: CartItem[] }

async function cartRequest(customerId: string, path: string, method = "GET", body?: object) {
  const cart = await api<AccountCart>(path, method, body && { ...body, customerId });
  if (cart.customerId !== customerId)
    throw new ApiError(409, "Tài khoản đã thay đổi. Hãy tải lại trang.", "ACCOUNT_CHANGED");
  return cart;
}

const imports = new Map<string, Promise<AccountCart>>();
function importLegacyCart(customerId: string) {
  const pending = imports.get(customerId);
  if (pending) return pending;
  const items = legacyCart(customerId);
  if (!items.length) return;
  const request = cartRequest(customerId, "/cart/import", "POST", { items }).then(cart => {
    try { localStorage.removeItem(cartKey(customerId)); } catch { /* SQL keeps existing quantities on retry. */ }
    return cart;
  }).finally(() => imports.delete(customerId));
  imports.set(customerId, request);
  return request;
}

export function loadCart(customerId: string) {
  return importLegacyCart(customerId) ?? cartRequest(customerId, "/cart");
}

export function notifyCartChange(cart?: AccountCart) {
  window.dispatchEvent(new CustomEvent("cartchange", { detail: cart }));
  // Only send an invalidation signal across tabs. Each tab rechecks its own session.
  try { localStorage.setItem("lg-cart-change", crypto.randomUUID()); } catch { /* Polling still works. */ }
}

export async function addToCart(customerId: string, productId: string, quantity = 1, stockQuantity = 999) {
  if (!validProductId(productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 999)
    throw new Error("Số lượng phải là số nguyên từ 1 đến 999.");
  if (!Number.isInteger(stockQuantity) || stockQuantity <= 0) throw new Error("Hết hàng.");
  await importLegacyCart(customerId);
  notifyCartChange(await cartRequest(customerId, "/cart", "POST", { productId, quantity }));
}

export async function setCartQuantity(customerId: string, item: CartItem, quantity: number) {
  notifyCartChange(await cartRequest(customerId, "/cart", "PUT", {
    productId: item.productId, expectedQuantity: item.quantity, quantity,
  }));
}
