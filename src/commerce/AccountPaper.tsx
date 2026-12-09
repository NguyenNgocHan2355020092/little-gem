import type { ReactNode } from "react";
import "./account-paper.css";

export function AccountPaper({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`account-paper ${className}`}>
    <div className="account-paper-sheet">{children}</div>
    <img className="paper-roller paper-roller-left" src="/assets/account/Profile-imgRollerLeft.svg" alt="" />
    <img className="paper-roller paper-roller-right" src="/assets/account/Profile-imgRollerRight.svg" alt="" />
  </section>;
}
