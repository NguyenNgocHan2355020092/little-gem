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
export function readCart(): CartItem[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem("little-gem-cart") || "[]");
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
export function saveCart(items: CartItem[]) {
  try {
    localStorage.setItem("little-gem-cart", JSON.stringify(items));
  } catch {
    throw new Error("Không thể lưu giỏ hàng. Hãy cho phép lưu dữ liệu trình duyệt và thử lại.");
  }
  window.dispatchEvent(new Event("cartchange"));
}
export function addToCart(productId: string, quantity = 1, stockQuantity = 999) {
  if (!validProductId(productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 999)
    throw new Error("Số lượng phải là số nguyên từ 1 đến 999.");
  if (!Number.isInteger(stockQuantity) || stockQuantity <= 0) throw new Error("Hết hàng.");
  const cart = readCart();
  const existing = cart.find(i => i.productId === productId);
  const total = (existing?.quantity || 0) + quantity;
  if (total > Math.min(999, stockQuantity))
    throw new Error(stockQuantity < 999 ? `Chỉ còn ${stockQuantity} sản phẩm. Giỏ đã có ${existing?.quantity || 0} sản phẩm này.` : "Mỗi sản phẩm tối đa 999 trong giỏ.");
  if (existing) existing.quantity = total;
  else cart.push({ productId, quantity });
  saveCart(cart);
}
