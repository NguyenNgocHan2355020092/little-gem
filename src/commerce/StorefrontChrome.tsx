import { useEffect, useState } from "react";
import { AccountHeader } from "../account/AccountHeader";
import { Footer } from "../page3/Chrome";
import "../page3/figma.css";
import "../page3/page3.css";

/** Reuse the existing Figma assets and geometry without putting live forms on a scaled artboard. */
export function StorefrontChrome({ footer = false }: { footer?: boolean }) {
  const [width, setWidth] = useState(document.documentElement.clientWidth);
  useEffect(() => {
    const resize = () => setWidth(document.documentElement.clientWidth);
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  const scale = Math.min(1, width / 1728);
  return (
    <div
      className="shop-chrome"
      style={{ height: (footer ? 358 : 66) * scale }}
    >
      <div
        className="page3"
        style={{
          width: 1728 * scale,
          height: "100%",
          margin: "auto",
          position: "relative",
        }}
      >
        <div
          style={{
            width: 1728,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        >
          {footer ? <Footer className="shop-footer" live /> : <AccountHeader />}
        </div>
      </div>
    </div>
  );
}
