import { useEffect, useRef, useState } from "react";
import { navigate } from "../page2/navigation";
const imgSearching = "/assets/account/Header-imgSearching.svg";
const imgShoppingBag = "/assets/account/Header-imgShoppingBag.svg";
const imgOrder = "/assets/account/Header-imgOrder.svg";
const imgLoginbutton = "/assets/account/Header-imgLoginbutton.svg";
const imgGems = "/assets/account/Header-imgGems.svg";
const imgLittle = "/assets/account/Header-imgLittle.svg";

export default function Header({
  className,
  bagCount = 0,
  avatarUrl,
}: {
  className?: string;
  bagCount?: number;
  avatarUrl?: string | null;
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState(() => new URLSearchParams(window.location.search).get("q") || "");
  useEffect(() => {
    const syncQuery = () => setQuery(new URLSearchParams(window.location.search).get("q") || "");
    window.addEventListener("popstate", syncQuery);
    return () => window.removeEventListener("popstate", syncQuery);
  }, []);
  const searchButton = useRef<HTMLButtonElement>(null);
  function closeSearch() { setSearchOpen(false); searchButton.current?.focus(); }
  return (
    <div
      className={`${className || "a2-1c1394b8b"}${searchOpen ? " is-searching" : ""}`}
      data-node-id="170:84"
      data-name="header"
    >
      {searchOpen && <form className="header-search" role="search" onSubmit={event => {
        event.preventDefault();
        if (query.trim()) navigate('/search?q=' + encodeURIComponent(query.trim()));
      }} onKeyDown={event => { if (event.key === 'Escape') closeSearch(); }}>
        <input autoFocus type="text" aria-label="Từ khóa tìm kiếm" placeholder="Tên, chất liệu, phân loại, mệnh…" value={query} onChange={event => setQuery(event.target.value)} />
        <button type="button" aria-label="Đóng tìm kiếm" onClick={closeSearch}>×</button>
      </form>}
      <div className="a2-d1d17f4f1" data-node-id="151:387" />
      <div
        className="a2-bae0195d0"
        data-node-id="165:107"
        data-name="Shopping tools"
      >
        <button
          type="button" ref={searchButton} aria-label="Mở tìm kiếm" aria-expanded={searchOpen}
          onClick={() => setSearchOpen(value => !value)}
          className="a2-b2a182ecf"
          data-node-id="168:19"
          data-name="searching"
        >
          <div className="a2-fceb263d9">
            <img alt="" className="a2-acc3667e9" src={imgSearching} />
          </div>
        </button>
        <a
          className="a2-05a5531db"
          data-node-id="165:114"
          data-name="Shopping bag"
          href="/cart"
          aria-label="Xem giỏ hàng"
        >
          <div
            className="a2-8c682f6d1"
            data-node-id="165:115"
            data-name="shopping-bag"
          >
            <img alt="" className="a2-8faf267d3" src={imgShoppingBag} />
          </div>
          <p className="a2-5d9f80838" data-node-id="165:117">
            {bagCount}
          </p>
        </a>
        <a
          className="a2-63c03dccb"
          data-node-id="2132:1535"
          data-name="order"
          href="/orders"
          aria-label="Đơn hàng của tôi"
        >
          <div className="a2-1827cc84f">
            <img alt="" className="a2-acc3667e9" src={imgOrder} />
          </div>
        </a>
        <a
          className="a2-54697542f"
          data-node-id="165:110"
          data-name="loginbutton"
          href="/account"
          aria-label="Tài khoản"
        >
          {avatarUrl ? <img alt="Ảnh đại diện" className="header-avatar" src={avatarUrl} /> : <img alt="" className="a2-8faf267d3" src={imgLoginbutton} />}
        </a>
      </div>
      <a
        className="a2-323f89a6d"
        data-node-id="168:52"
        data-name="little gems"
        href="/"
        aria-label="Trang chủ Little Gems"
      >
        <div
          className="a2-d7e1b5b67"
          data-node-id="168:53"
          data-name="little gems"
        >
          <div
            className="a2-bb50e6dc1"
            data-node-id="2028:466"
            data-name="gems"
          >
            <img alt="" className="a2-8faf267d3" src={imgGems} />
          </div>
          <div
            className="a2-1f674200e"
            data-node-id="2028:482"
            data-name="little"
          >
            <img alt="" className="a2-8faf267d3" src={imgLittle} />
          </div>
        </div>
      </a>
    </div>
  );
}
