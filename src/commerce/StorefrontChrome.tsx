import { AccountHeader } from "../account/AccountHeader";
import { Footer } from "../page3/Chrome";
import "../page3/figma.css";
import "../page3/page3.css";

/** Keep Figma assets at readable sizes while the surrounding layout reflows. */
export function StorefrontChrome({ footer = false }: { footer?: boolean }) {
  return (
    <div className={`shop-chrome ${footer ? "shop-chrome-footer" : "shop-chrome-header"}`}>
      <div className="page3">
        {footer ? <Footer className="shop-footer" live /> : <AccountHeader />}
      </div>
    </div>
  );
}
