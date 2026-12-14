import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import { api, type CustomerProfile } from "../commerce/api";
import { useCart } from "../commerce/useCart";
import Header from "./Header";
import { navigate } from "../page2/navigation";
import "./account.css";
export function AccountHeader({
  className = "",
  bagCount = 0,
}: {
  className?: string;
  bagCount?: number;
}) {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [customerId, setCustomerId] = useState<string>();
  const { items } = useCart(customerId);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  useEffect(() => {
    let active = true;
    let request = 0;
    const update = async () => {
      const current = ++request;
      setCustomerId(undefined);
      setAvatarUrl(null);
      try {
        const profile = await api<CustomerProfile>("/account/profile");
        if (!active || current !== request) return;
        setCustomerId(profile.id);
        setAvatarUrl(profile.avatarUrl || null);
      } catch { /* Signed-out and unavailable profiles have an empty badge. */ }
    };
    const sync = (event: StorageEvent) => {
      if (event.key === "lg-session-change") void update();
    };
    void update();
    window.addEventListener("accountchange", update);
    window.addEventListener("popstate", update);
    window.addEventListener("storage", sync);
    return () => {
      active = false;
      window.removeEventListener("accountchange", update);
      window.removeEventListener("popstate", update);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return (
    <>
    <div className={`account-header-placeholder ${className}`} aria-hidden="true" />
    {createPortal(<div
      className="account-design account-header fixed-store-header"
      onClick={(event) => {
        const target = (event.target as HTMLElement).closest<HTMLAnchorElement>(
          "a[href]",
        );
        if (target) event.stopPropagation();
        if (
          !target ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return;
        event.preventDefault();
        navigate(target.getAttribute("href")!);
      }}
    >
      <Header bagCount={count} avatarUrl={avatarUrl} />
    </div>, document.body)}
    </>
  );
}
