import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { api, formatMoney, readCart, saveCart, type User } from "./api";
import { navigate } from "../page2/navigation";
import { Admin } from "./Admin";
import "./commerce.css";
export function Link({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a
      href={to}
      onClick={(e) => {
        e.preventDefault();
        navigate(to);
      }}
    >
      {children}
    </a>
  );
}
export function CommerceApp({ path }: { path: string }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    document.body.classList.add("commerce-mode");
    document.documentElement.classList.add("commerce-mode");

    return () => {
      document.body.classList.remove("commerce-mode");
      document.documentElement.classList.remove("commerce-mode");
    };
  }, []);
  
  useEffect(() => {
    let alive = true;
    api<User>("/auth/me")
      .then((u) => {
        if (alive) setUser(u);
      })
      .catch(() => {
        if (alive) setUser(null);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [path]);
  const [error, setError] = useState("");
  return (
    <div className="commerce">
      <header>
        <Link to="/">LITTLE GEM</Link>
        <nav>
          <Link to="/cart">Giỏ hàng</Link>
          <Link to="/orders">Đơn hàng của tôi</Link>
          {user?.role !== "customer" && user && (
            <Link to="/admin">Quản trị</Link>
          )}
          {user ? (
            <>
              <span>{user.name}</span>
              <button
                onClick={() =>
                  api("/auth/logout", "POST")
                    .then(() => {
                      setUser(null);
                      navigate("/login");
                    })
                    .catch((e) => setError(e.message))
                }
              >
                Đăng xuất
              </button>
            </>
          ) : (
            <Link to="/login">Đăng nhập</Link>
          )}
        </nav>
      </header>
      {error && <p role="alert">{error}</p>}
      <main>
        {loading ? (
          <p>Đang tải tài khoản…</p>
        ) : path === "/login" ||
          path === "/register" ||
          (path === "/account" && !user) ? (
          <Auth register={path === "/register"} onLogin={setUser} />
        ) : path.startsWith("/admin") ? (
          <Admin user={user} />
        ) : path === "/cart" || path === "/checkout" ? (
          <Cart user={user} checkout={path === "/checkout"} />
        ) : path.startsWith("/orders/") ? (
          <OrderDetail key={path} id={path.split("/")[2]} user={user} />
        ) : path === "/orders" || path === "/order-confirmation" ? (
          <OrderList user={user} />
        ) : path === "/account/profile" || path === "/account" ? (
          <Profile user={user} />
        ) : (
          <>
            <h1>Thanh toán khi nhận hàng</h1>
            <p>Little Gem hiện hỗ trợ COD.</p>
            <Link to="/checkout">Trở về đặt hàng</Link>
          </>
        )}
      </main>
    </div>
  );
}
function Auth({
  register,
  onLogin,
}: {
  register: boolean;
  onLogin: (user: User) => void;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    try {
      if (register) {
        await api("/auth/register", "POST", data);
        setNotice("Tạo tài khoản thành công. Bạn có thể đăng nhập.");
        navigate("/login");
      } else {
        const user = await api<User>("/auth/login", "POST", data);
        onLogin(user);
        navigate(user.role === "customer" ? "/cart" : "/admin");
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="narrow">
      <h1>{register ? "Tạo tài khoản" : "Đăng nhập"}</h1>
      <p>Đăng nhập để mua hàng và theo dõi đơn của bạn.</p>
      <form onSubmit={submit} key={String(register)}>
        {register && (
          <label>
            Họ tên
            <input name="name" required maxLength={200} autoComplete="name" />
          </label>
        )}
        <label>
          Email
          <input
            type="email"
            name="email"
            required
            maxLength={254}
            autoComplete="username"
          />
        </label>
        <label>
          Mật khẩu (ít nhất 12 ký tự)
          <input
            type="password"
            name="password"
            required
            minLength={12}
            maxLength={128}
            autoComplete={register ? "new-password" : "current-password"}
          />
        </label>
        <button disabled={busy}>
          {busy ? "Đang xử lý…" : register ? "Đăng ký" : "Đăng nhập"}
        </button>
      </form>
      <p role="alert">{error}</p>
      <p role="status">{notice}</p>
      <Link to={register ? "/login" : "/register"}>
        {register ? "Đã có tài khoản" : "Tạo tài khoản mới"}
      </Link>
    </section>
  );
}
function Cart({ user, checkout }: { user: User | null; checkout: boolean }) {
  const [items, setItems] = useState(readCart);
  const [products, setProducts] = useState<any[]>([]);
  const [regions, setRegions] = useState<any[]>([]);
  const [regionId, setRegionId] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    Promise.all([api<any[]>("/products"), api<any[]>("/shipping-regions")])
      .then(([p, r]) => {
        setProducts(p);
        setRegions(r);
        setLoaded(true);
      })
      .catch((e) => setError(e.message));
  }, []);
  const lines = items.map((item) => ({
    ...item,
    product: products.find((p) => p.id === item.productId),
  }));
  const invalid = lines.some(
    (i) => !i.product || i.quantity > i.product.stockQuantity,
  );
  const subtotal = lines.reduce(
    (sum, i) => sum + (i.product?.salePrice || 0) * i.quantity,
    0,
  );
  const region = regions.find((r) => r.id === Number(regionId));
  const total = subtotal + (region?.fee || 0);
  function change(id: string, value: number) {
    const next = items
      .map((i) => (i.productId === id ? { ...i, quantity: value } : i))
      .filter((i) => i.quantity > 0);
    setItems(next);
    saveCart(next);
  }
  async function place(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const form = Object.fromEntries(new FormData(e.currentTarget));
    const body = {
      ...form,
      items,
      regionId: Number(regionId),
      expectedTotal: total,
    };
    // Persist the exact payload's idempotency key across network failures and page reloads.
    const serialized = JSON.stringify(body);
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
    try {
      const order = await api("/orders", "POST", { ...body, requestKey });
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
  return (
    <>
      <h1>{checkout ? "Đặt hàng" : "Giỏ hàng"}</h1>
      <p role="alert">{error}</p>
      {!loaded ? (
        <p>Đang tải giỏ hàng…</p>
      ) : !items.length ? (
        <p>
          Giỏ hàng trống. <Link to="/">Xem sản phẩm</Link>
        </p>
      ) : (
        <>
          <div className="cards">
            {lines.map((i) => (
              <article key={i.productId}>
                {i.product && (
                  <img src={i.product.cardPic} alt={i.product.name} />
                )}
                <h2>{i.product?.name || "Sản phẩm không còn bán"}</h2>
                <p>{i.product && formatMoney(i.product.salePrice)}</p>
                <label>
                  Số lượng
                  <input
                    type="number"
                    min={1}
                    max={Math.min(999, i.product?.stockQuantity || 999)}
                    value={i.quantity}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      if (Number.isInteger(n) && n > 0 && n <= 999)
                        change(i.productId, n);
                    }}
                  />
                </label>
                <button onClick={() => change(i.productId, 0)}>
                  Bỏ khỏi giỏ
                </button>
                {i.product && i.quantity > i.product.stockQuantity && (
                  <p role="alert">
                    Chỉ còn {i.product.stockQuantity} sản phẩm.
                  </p>
                )}
              </article>
            ))}
          </div>
          <p>
            Tiền hàng: <strong>{formatMoney(subtotal)}</strong>
          </p>
          {!checkout ? (
            <Link to="/checkout">Tiến hành đặt hàng</Link>
          ) : !user ? (
            <p>
              <Link to="/login">Đăng nhập để đặt hàng</Link>
            </p>
          ) : (
            <form className="narrow" onSubmit={place}>
              <label>
                Người nhận
                <input
                  name="recipient"
                  required
                  maxLength={200}
                  defaultValue={user.name}
                />
              </label>
              <label>
                Số điện thoại
                <input
                  name="phone"
                  type="tel"
                  required
                  pattern="(0|\+84)[0-9]{9,10}"
                />
              </label>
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
                <p>Chưa có khu vực được cấu hình. Hiện chưa thể đặt hàng.</p>
              )}
              <label>
                Phường/xã
                <input name="ward" required maxLength={100} />
              </label>
              <label>
                Số nhà, đường và địa chỉ chi tiết
                <input name="address" required minLength={5} maxLength={300} />
              </label>
              <label>
                Ghi chú
                <textarea name="note" maxLength={2000} />
              </label>
              <p>
                Phí giao hàng:{" "}
                {region ? formatMoney(region.fee) : "Chọn khu vực để tính phí"}
              </p>
              <p>
                Tổng thanh toán COD: <strong>{formatMoney(total)}</strong>
              </p>
              <p>
                Thanh toán khi nhận hàng. Bạn được hủy trước khi giao cho đơn vị
                vận chuyển.
              </p>
              <button disabled={busy || invalid || !region}>
                {busy ? "Đang đặt hàng…" : "Xác nhận đặt hàng COD"}
              </button>
            </form>
          )}
        </>
      )}
    </>
  );
}
export function OrderList({
  user,
  admin = false,
}: {
  user: User | null;
  admin?: boolean;
}) {
  const [rows, setRows] = useState<any[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    if (user)
      api<any[]>(admin ? "/admin/orders" : "/orders")
        .then(setRows)
        .catch((e) => setError(e.message));
  }, [user, admin]);
  if (!user) return <Link to="/login">Đăng nhập để xem đơn hàng</Link>;
  return (
    <>
      <h1>{admin ? "Quản lý đơn hàng" : "Đơn hàng của tôi"}</h1>
      <p role="alert">{error}</p>
      <table>
        <thead>
          <tr>
            <th>Mã đơn</th>
            <th>Trạng thái</th>
            <th>Tổng tiền</th>
            <th>Thu tiền</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((o) => (
            <tr key={o.id}>
              <td>
                <Link to={"/orders/" + o.id}>{o.number}</Link>
              </td>
              <td>{statusName[o.status]}</td>
              <td>{formatMoney(o.total, o.currency)}</td>
              <td>
                {o.paymentStatus === "succeeded"
                  ? "Đã thu"
                  : o.paymentStatus || "Xem chi tiết"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && !error && <p>Chưa có đơn hàng.</p>}
    </>
  );
}
export const statusName: Record<string, string> = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  processing: "Đang chuẩn bị",
  shipped: "Đã giao cho đơn vị vận chuyển",
  delivered: "Giao thành công",
  cancelled: "Đã hủy",
};
function OrderDetail({ id, user }: { id: string; user: User | null }) {
  const [order, setOrder] = useState<any>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () =>
    api("/orders/" + id)
      .then(setOrder)
      .catch((e) => setError(e.message));
  useEffect(() => {
    if (user) void load();
  }, [id, user]);
  async function update(status: string) {
    const reason = prompt("Lý do / ghi chú thay đổi trạng thái");
    if (!reason?.trim()) return;
    setBusy(true);
    try {
      await api("/orders/" + id + "/status", "PATCH", {
        status,
        version: order.version,
        reason,
      });
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (!user) return <Link to="/login">Đăng nhập để xem đơn hàng</Link>;
  const staff = user.role !== "customer";
  return (
    <>
      <p role="alert">{error}</p>
      {order && (
        <>
          <h1>Đơn hàng {order.number}</h1>
          <p>{statusName[order.status]}</p>
          <p>
            {order.recipient} — {order.phone}
          </p>
          <p>
            {order.address}, {order.ward}, {order.region}
          </p>
          <table>
            <thead>
              <tr>
                <th>Sản phẩm</th>
                <th>Số lượng</th>
                <th>Đơn giá</th>
                <th>Thành tiền</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((i: any, index: number) => (
                <tr key={index}>
                  <td>{i.name}</td>
                  <td>{i.quantity}</td>
                  <td>{formatMoney(i.price, order.currency)}</td>
                  <td>{formatMoney(i.total, order.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>Phí giao hàng: {formatMoney(order.shipping, order.currency)}</p>
          <p>
            Tổng: <strong>{formatMoney(order.total, order.currency)}</strong>
          </p>
          <p>
            COD:{" "}
            {order.payments.some((p: any) => p.status === "succeeded")
              ? "Đã thu tiền"
              : "Chưa ghi nhận thu tiền"}
          </p>
          <p>{order.invoice.message}</p>
          <button onClick={() => window.print()}>
            In phiếu đơn hàng nội bộ
          </button>
          <div className="actions">
            {["pending", "confirmed", "processing"].includes(order.status) && (
              <button disabled={busy} onClick={() => update("cancelled")}>
                Hủy đơn
              </button>
            )}
            {staff &&
              (
                {
                  pending: "confirmed",
                  confirmed: "processing",
                  processing: "shipped",
                  shipped: "delivered",
                } as Record<string, string>
              )[order.status] && (
                <button
                  disabled={busy}
                  onClick={() =>
                    update(
                      (
                        {
                          pending: "confirmed",
                          confirmed: "processing",
                          processing: "shipped",
                          shipped: "delivered",
                        } as Record<string, string>
                      )[order.status],
                    )
                  }
                >
                  {
                    statusName[
                      (
                        {
                          pending: "confirmed",
                          confirmed: "processing",
                          processing: "shipped",
                          shipped: "delivered",
                        } as Record<string, string>
                      )[order.status]
                    ]
                  }
                </button>
              )}
            {staff &&
              order.status === "delivered" &&
              order.payments.some((p: any) => p.status === "pending") && (
                <button
                  disabled={busy}
                  onClick={async () => {
                    if (
                      !confirm(
                        "Bạn xác nhận đã thực nhận tiền COD của đơn này?",
                      )
                    )
                      return;
                    setBusy(true);
                    try {
                      await api("/admin/orders/" + id + "/collect-cod", "POST");
                      await load();
                    } catch (e) {
                      setError((e as Error).message);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Xác nhận đã nhận tiền COD
                </button>
              )}
          </div>
          <h2>Lịch sử đơn hàng</h2>
          <ul>
            {order.history.map((h: any, index: number) => (
              <li key={index}>
                {new Date(h.at).toLocaleString("vi-VN")} —{" "}
                {statusName[h.toStatus]} — {h.actorName || "Tác nhân cũ"}{" "}
                {h.actorDeleted && (
                  <strong className="deleted">Tài khoản đã xóa</strong>
                )}{" "}
                — {h.reason}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function Profile({ user }: { user: User | null }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!user) return <Link to="/login">Đăng nhập để tiếp tục</Link>;
  return (
    <>
      <h1>Tài khoản</h1>
      <p>
        {user.name} — {user.email}
      </p>
      <h2>Đổi mật khẩu</h2>
      <form
        className="narrow"
        onSubmit={async (e) => {
          e.preventDefault();
          const body = Object.fromEntries(new FormData(e.currentTarget));
          setBusy(true);
          try {
            await api("/auth/password", "POST", body);
            navigate("/login");
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Mật khẩu hiện tại
          <input
            name="currentPassword"
            type="password"
            required
            autoComplete="current-password"
          />
        </label>
        <label>
          Mật khẩu mới (ít nhất 12 ký tự)
          <input
            name="newPassword"
            type="password"
            minLength={12}
            maxLength={128}
            required
            autoComplete="new-password"
          />
        </label>
        <p>Sau khi đổi mật khẩu, bạn cần đăng nhập lại trên các thiết bị.</p>
        <button disabled={busy}>Đổi mật khẩu</button>
      </form>
      <p role="alert">{error}</p>
    </>
  );
}
