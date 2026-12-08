export interface User {
  id: string;
  name: string;
  email: string;
  role: "owner" | "seller" | "customer";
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
  });
  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ message: `Lỗi ${response.status}` }));
    throw new Error(error.message || `Lỗi ${response.status}`);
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
