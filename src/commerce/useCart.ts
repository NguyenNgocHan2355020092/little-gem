import { useEffect, useState } from "react";
import { loadCart, type AccountCart } from "./api";

type CartState = AccountCart & { error?: string };

// Share a single refresh loop between the header and cart page. Stop when both unmount.
function watchCart(customerId: string) {
  const listeners = new Set<(state: CartState) => void>();
  let version = 0;
  let loading = false;
  function publish(cart: CartState) {
    for (const listener of listeners) listener(cart);
  }
  async function refresh(force = false) {
    if (loading && !force) return;
    const current = ++version;
    loading = true;
    try {
      const cart = await loadCart(customerId);
      if (current === version) publish(cart);
    } catch (error) {
      if (current === version) publish({ customerId, items: [], error: (error as Error).message });
    } finally {
      if (current === version) loading = false;
    }
  }
  function changed(event: Event) {
    const cart = (event as CustomEvent<AccountCart>).detail;
    if (!cart) return void refresh(true);
    if (cart.customerId !== customerId) return;
    ++version;
    loading = false;
    publish(cart);
  }
  function sync(event: StorageEvent) {
    if (event.key === "lg-cart-change") void refresh(true);
  }
  function visible() {
    if (!document.hidden) void refresh();
  }
  window.addEventListener("cartchange", changed);
  window.addEventListener("storage", sync);
  window.addEventListener("focus", visible);
  window.addEventListener("online", visible);
  document.addEventListener("visibilitychange", visible);
  const timer = window.setInterval(visible, 8000);
  return {
    listeners, refresh,
    stop() {
      window.clearInterval(timer);
      window.removeEventListener("cartchange", changed);
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", visible);
      window.removeEventListener("online", visible);
      document.removeEventListener("visibilitychange", visible);
    },
  };
}

const watchers = new Map<string, ReturnType<typeof watchCart>>();

export function useCart(customerId?: string, attempt = 0, checkout = false) {
  const [state, setState] = useState<CartState>();
  useEffect(() => {
    setState(undefined);
    if (!customerId) return;
    const watcher = watchers.get(customerId) ?? watchCart(customerId);
    watchers.set(customerId, watcher);
    // Keep the quantities being confirmed stable. SQL rechecks them on submission.
    const receive = (cart: CartState) => setState(previous =>
      checkout && previous && !previous.error && !cart.error ? previous : cart);
    watcher.listeners.add(receive);
    void watcher.refresh();
    return () => {
      watcher.listeners.delete(receive);
      if (!watcher.listeners.size) {
        watcher.stop();
        watchers.delete(customerId);
      }
    };
  }, [customerId, attempt, checkout]);
  const current = state?.customerId === customerId ? state : undefined;
  return { loaded: !customerId || !!current, items: current?.items ?? [], error: current?.error };
}
