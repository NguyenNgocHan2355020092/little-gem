import { useEffect, useState, type FormEvent } from "react";
import { api, formatMoney, readCart, saveCart, type User } from "./api";
import type { Product } from "../page2/product-data";
import { navigate } from "../page2/navigation";
import { Link } from "./CommerceApp";

type Region = { id: number; name: string; fee: number };
const categories = {
  necklace: "Dây chuyền",
  bracelet: "Vòng tay",
  earrings: "Hoa tai",
};

export function Cart({
  user,
  checkout,
}: {
  user: User | null;
  checkout: boolean;
}) {
  const [items, setItems] = useState(readCart);
  const [products, setProducts] = useState<Product[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [regionId, setRegionId] = useState("");
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    Promise.all([
      api<Product[]>("/products"),
      checkout ? api<Region[]>("/shipping-regions") : Promise.resolve([]),
    ])
      .then(([p, r]) => {
        if (active) {
          setProducts(p);
          setRegions(r);
        }
      })
      .catch((e) => {
        if (active) setLoadError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [checkout, attempt]);
  useEffect(() => {
    const update = () => setItems(readCart());
    window.addEventListener("cartchange", update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("cartchange", update);
      window.removeEventListener("storage", update);
    };
  }, []);
  const lines = items.map((item) => ({
    ...item,
    product: products.find((p) => p.id === item.productId),
  }));
  const invalid = lines.some(
    (i) =>
      !i.product ||
      i.product.currency !== "VND" ||
      i.quantity > (i.product.stockQuantity || 0),
  );
  const subtotal = lines.reduce(
    (sum, i) => sum + (i.product?.salePrice || 0) * i.quantity,
    0,
  );
  const savings = lines.reduce(
    (sum, i) =>
      sum +
      Math.max(
        0,
        (i.product?.originalPrice || i.product?.salePrice || 0) -
          (i.product?.salePrice || 0),
      ) *
        i.quantity,
    0,
  );
  const region = regions.find((r) => r.id === Number(regionId));
  const total = subtotal + (region?.fee || 0);
  function change(id: string, value: number) {
    if (busy || !Number.isInteger(value) || value < 0 || value > 999) return;
    const next = items
      .map((i) => (i.productId === id ? { ...i, quantity: value } : i))
      .filter((i) => i.quantity > 0);
    setItems(next);
    saveCart(next);
  }
  async function place(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || invalid || loading || loadError || !region || !items.length)
      return;
    setError("");
    setBusy(true);
    const body = {
      ...Object.fromEntries(new FormData(e.currentTarget)),
      items,
      regionId: Number(regionId),
      expectedTotal: total,
    };
    const serialized = JSON.stringify(body);
    try {
      let pending;
      try {
        pending = JSON.parse(sessionStorage.getItem("lg-checkout") || "null");
      } catch {}
      const requestKey =
        pending?.payload === serialized ? pending.key : crypto.randomUUID();
      sessionStorage.setItem(
        "lg-checkout",
        JSON.stringify({ payload: serialized, key: requestKey }),
      );
      const order = await api<{ id: string }>("/orders", "POST", {
        ...body,
        requestKey,
      });
      saveCart([]);
      setItems([]);
      sessionStorage.removeItem("lg-checkout");
      navigate("/orders/" + order.id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function productLines(compact = false) {
    return (
      <div className={compact ? "shop-lines compact" : "shop-lines"}>
        {lines.map((i) => (
          <article
            className="shop-line"
            key={i.productId}
            data-product-id={i.productId}
          >
            {i.product && (
              <Link to={"/products/" + i.product.slug}>
                <img
                  src={i.product.cardPic || i.product.mainPic}
                  alt={i.product.cardAlt || i.product.name}
                />
              </Link>
            )}
            <div className="shop-line-info">
              {i.product && (
                <p className="shop-category">
                  {categories[i.product.category]}
                </p>
              )}
              <h2>{i.product?.name || "Sản phẩm không còn bán"}</h2>
              {i.product && (
                <>
                  <p>{i.product.material}</p>
                  <p className="shop-element">
                    <span style={{ backgroundColor: i.product.menh.color }} />
                    {i.product.menh.label}
                  </p>
                  <p className="shop-price">
                    {formatMoney(i.product.salePrice)}{" "}
                    {i.product.originalPrice && (
                      <del>{formatMoney(i.product.originalPrice)}</del>
                    )}
                  </p>
                </>
              )}
              {compact ? (
                <p>Số lượng: {i.quantity}</p>
              ) : (
                <div className="shop-quantity">
                  <label>
                    Số lượng
                    <input
                      type="number"
                      min={1}
                      max={Math.min(999, i.product?.stockQuantity || 1)}
                      value={i.quantity}
                      disabled={busy}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        if (n > 0) change(i.productId, n);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    className="secondary"
                    disabled={busy}
                    onClick={() => change(i.productId, 0)}
                  >
                    Bỏ khỏi giỏ
                  </button>
                </div>
              )}
              {i.product && i.quantity > (i.product.stockQuantity || 0) && (
                <p role="alert">
                  Chỉ còn {i.product.stockQuantity || 0} sản phẩm.
                </p>
              )}
            </div>
          </article>
        ))}
      </div>
    );
  }
  return (
    <section
      className={checkout ? "shop-checkout" : "shop-cart"}
      data-node-id={checkout ? "2038:948" : "2028:616"}
    >
      <div className="shop-heading">
        <h1>{checkout ? "Đặt hàng" : "Giỏ hàng"}</h1>
        <Link to="/">Tiếp tục mua sắm</Link>
      </div>
      {loading ? (
        <p role="status">Đang tải giỏ hàng…</p>
      ) : loadError ? (
        <div role="alert">
          <p>{loadError}</p>
          <button onClick={() => setAttempt((n) => n + 1)}>Thử tải lại</button>
        </div>
      ) : !items.length ? (
        <p>
          Giỏ hàng trống. <Link to="/">Xem sản phẩm</Link>
        </p>
      ) : (
        <>
          {error && (
            <div role="alert">
              <p>{error}</p>
              <button disabled={busy} onClick={() => setAttempt((n) => n + 1)}>
                Cập nhật giá và tồn kho
              </button>
            </div>
          )}
          {invalid && (
            <p role="alert">
              Có sản phẩm ngừng bán, không dùng VND hoặc không đủ tồn kho. Vui
              lòng cập nhật giỏ hàng.
            </p>
          )}
          <div className="shop-columns">
            {checkout ? (
              <form id="checkout-form" onSubmit={place} className="shop-form">
                <fieldset disabled={busy}>
                  <legend>
                    <small>01</small> Thông tin người nhận
                  </legend>
                  {!user && (
                    <p>
                      <Link to="/login">Đăng nhập để đặt hàng</Link>
                    </p>
                  )}
                  <div className="grid">
                    <label>
                      Người nhận
                      <input
                        name="recipient"
                        required
                        maxLength={200}
                        defaultValue={user?.name || ""}
                        autoComplete="shipping name"
                      />
                    </label>
                    <label>
                      Số điện thoại
                      <input
                        name="phone"
                        type="tel"
                        required
                        pattern="(0|\+84)[0-9]{9,10}"
                        autoComplete="shipping tel"
                      />
                    </label>
                  </div>
                  <label>
                    Số nhà, đường và địa chỉ chi tiết
                    <input
                      name="address"
                      required
                      minLength={5}
                      maxLength={300}
                      autoComplete="shipping street-address"
                    />
                  </label>
                  <label>
                    Phường/xã
                    <input
                      name="ward"
                      required
                      maxLength={100}
                      autoComplete="shipping address-level3"
                    />
                  </label>
                </fieldset>
                <fieldset disabled={busy}>
                  <legend>
                    <small>02</small> Giao hàng
                  </legend>
                  <label>
                    Khu vực giao hàng
                    <select
                      required
                      value={regionId}
                      onChange={(e) => setRegionId(e.target.value)}
                    >
                      <option value="">Chọn khu vực</option>
                      {regions.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} — {formatMoney(r.fee)}
                        </option>
                      ))}
                    </select>
                  </label>
                  {!regions.length && (
                    <p role="status">
                      Chưa có khu vực được cấu hình. Hiện chưa thể đặt hàng.
                    </p>
                  )}
                  <label>
                    Ghi chú
                    <textarea name="note" maxLength={2000} />
                  </label>
                </fieldset>
                <fieldset>
                  <legend>
                    <small>03</small> Thanh toán
                  </legend>
                  <div className="shop-payment">
                    Thanh toán khi nhận hàng (COD)
                    <p>Bạn được hủy trước khi giao cho đơn vị vận chuyển.</p>
                  </div>
                </fieldset>
              </form>
            ) : (
              <div>
                <p className="shop-eyebrow">
                  Sản phẩm đã chọn · {items.reduce((n, i) => n + i.quantity, 0)}
                </p>
                {productLines()}
              </div>
            )}
            <aside className="shop-summary" aria-label="Tóm tắt đơn hàng">
              <h2>{checkout ? "Trang sức của bạn" : "Tóm tắt đơn hàng"}</h2>
              {checkout && productLines(true)}
              <dl>
                <div>
                  <dt>Tiền hàng</dt>
                  <dd>{formatMoney(subtotal + savings)}</dd>
                </div>
                {savings > 0 && (
                  <div className="shop-savings">
                    <dt>Giảm giá</dt>
                    <dd>−{formatMoney(savings)}</dd>
                  </div>
                )}
                <div>
                  <dt>Phí giao hàng</dt>
                  <dd>
                    {checkout
                      ? region
                        ? formatMoney(region.fee)
                        : "Chọn khu vực"
                      : "Tính khi đặt hàng"}
                  </dd>
                </div>
                <div className="shop-total">
                  <dt>{checkout ? "Tổng thanh toán COD" : "Tạm tính"}</dt>
                  <dd>{formatMoney(total)}</dd>
                </div>
              </dl>
              {checkout ? (
                <>
                  <button
                    form="checkout-form"
                    disabled={busy || invalid || !region || !user}
                  >
                    {busy ? "Đang đặt hàng…" : "Xác nhận đặt hàng COD"}
                  </button>
                  <Link to="/cart">Quay lại giỏ hàng</Link>
                </>
              ) : invalid ? (
                <button disabled>Tiến hành đặt hàng</button>
              ) : (
                <Link to="/checkout">Tiến hành đặt hàng</Link>
              )}
            </aside>
          </div>
        </>
      )}
    </section>
  );
}
