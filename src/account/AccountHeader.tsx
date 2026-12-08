import { useEffect, useState } from "react";
import { readCart } from "../commerce/api";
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
    <div
      className={`account-design account-header ${className}`}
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
      <Header bagCount={count} />
    </div>
  );
}
