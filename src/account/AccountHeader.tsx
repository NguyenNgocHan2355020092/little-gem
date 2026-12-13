import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import { api, readCart, type CustomerProfile } from "../commerce/api";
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
  useEffect(() => {
    let active = true;
    let request = 0;
    const update = async () => {
      const current = ++request;
      try {
        const profile = await api<CustomerProfile>("/account/profile");
        if (active && current === request) setAvatarUrl(profile.avatarUrl || null);
      } catch { if (active && current === request) setAvatarUrl(null); }
    };
    void update();
    window.addEventListener("accountchange", update);
    window.addEventListener("popstate", update);
    return () => { active = false; window.removeEventListener("accountchange", update); window.removeEventListener("popstate", update); };
  }, []);
  const [count, setCount] = useState(() =>
    readCart().reduce((n, i) => n + i.quantity, 0),
  );
  useEffect(() => {
    const update = () =>
      setCount(readCart().reduce((n, i) => n + i.quantity, 0));
    window.addEventListener("cartchange", update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("cartchange", update);
      window.removeEventListener("storage", update);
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
