export interface User {
  id: string;
  name: string;
  email: string;
  role: "owner" | "seller" | "customer";
}
export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}
export async function api<T = any>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const form = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch("/api" + path, {
      signal: AbortSignal.timeout(30000),
      method,
      credentials: "same-origin",
      headers: {
        "X-Little-Gem": "1",
        ...(form ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : form ? body : JSON.stringify(body),
    });
  } catch {
    throw new Error(
      "Không kết nối được máy chủ hoặc yêu cầu quá thời gian. Kiểm tra kết nối rồi thử lại.",
    );
  }
  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({}));
    const fallback = response.status >= 500
      ? "Máy chủ tạm thời không sẵn sàng. Vui lòng thử lại sau."
      : response.status === 401 ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
      : response.status === 403 ? "Bạn không có quyền thực hiện thao tác này."
      : response.status === 429 ? "Bạn thao tác quá nhanh. Vui lòng đợi một lát rồi thử lại."
      : "Không thể xử lý yêu cầu. Kiểm tra thông tin và thử lại.";
    throw new ApiError(
      (error.message || fallback) +
        (error.requestId ? ` (Mã hỗ trợ: ${error.requestId})` : ""),
      response.status,
    );
  }
  return response.status === 204 ? (undefined as T) : response.json();
}
export const formatMoney = (value: number, currency = "VND") =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency }).format(value);
export interface CartItem {
  productId: string;
  quantity: number;
}
export function readCart(): CartItem[] {
  try {
    const value = JSON.parse(localStorage.getItem("little-gem-cart") || "[]");
    return Array.isArray(value)
      ? value.filter(
          (i) =>
            typeof i.productId === "string" &&
            Number.isInteger(i.quantity) &&
            i.quantity > 0 &&
            i.quantity <= 999,
        )
      : [];
  } catch {
    return [];
  }
}
export function saveCart(items: CartItem[]) {
  localStorage.setItem("little-gem-cart", JSON.stringify(items));
  window.dispatchEvent(new Event("cartchange"));
}
export function addToCart(productId: string, quantity = 1) {
  const cart = readCart();
  const existing = cart.find((i) => i.productId === productId);
  if (existing) existing.quantity = Math.min(999, existing.quantity + quantity);
  else cart.push({ productId, quantity });
  saveCart(cart);
}
