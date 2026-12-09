import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { api, ApiError, formatMoney, readCart, saveCart, type User } from "./api";
import { AccountPaper } from "./AccountPaper";
import { useRemote, RemoteState } from "./useRemote";
import { navigate } from "../page2/navigation";
import { Cart } from "./Cart";
import { StorefrontChrome } from "./StorefrontChrome";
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
  const [accountError, setAccountError] = useState("");
  const [attempt, setAttempt] = useState(0);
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
    setLoading(true);
    setAccountError("");
    api<User>("/auth/me")
      .then((u) => {
        if (alive) setUser(u);
      })
      .catch((e) => {
        if (alive) {
          setUser(null);
          if (!(e instanceof ApiError && e.status === 401)) setAccountError(e.message);
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [path, attempt]);
  const [error, setError] = useState("");
  const shopping = path === "/cart" || path === "/checkout";
  const accountDesign = path.startsWith("/admin") || path === "/login" || path === "/register" || (path === "/account" && !user);
  return (
    <div className={"commerce" + (shopping ? " commerce-shop" : "") + (accountDesign ? " commerce-account" : "")}>
      {shopping || accountDesign ? <StorefrontChrome /> : <header>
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
      </header>}
      {error && <p role="alert">{error}</p>}
      <main>
        {loading ? (
          <p role="status">Đang tải tài khoản…</p>
        ) : path === "/login" ||
          path === "/register" ||
          (path === "/account" && !user) ? (
          <Auth key={path} register={path === "/register"} onLogin={setUser} />
        ) : accountError ? (
          <div className="request-state" role="alert"><p>{accountError}</p><button onClick={() => setAttempt(n => n + 1)}>Thử lại</button></div>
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
      {shopping && <StorefrontChrome footer />}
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
  const [revealed, setRevealed] = useState(false);
  const [rememberEmail, setRememberEmail] = useState(() => !!localStorage.getItem("lg-login-email"));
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
        if (rememberEmail) localStorage.setItem("lg-login-email", String(data.email));
        else localStorage.removeItem("lg-login-email");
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
    <AccountPaper className="auth-paper">
      <div className="auth-layout">
      <div className="auth-art"><img src="/assets/figma/bracelet-login.svg" alt="" /></div>
      <div className="auth-form">
      <h1>{register ? "Tạo tài khoản" : "Đăng nhập"}</h1>
      <form onSubmit={submit} key={String(register)}>
        <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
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
            defaultValue={register ? "" : localStorage.getItem("lg-login-email") || ""}
            required
            maxLength={254}
            autoComplete="username"
          />
        </label>
        <label className="auth-password">
          Mật khẩu (ít nhất 12 ký tự)
          <input
            type={revealed ? "text" : "password"}
            name="password"
            aria-label="Mật khẩu (ít nhất 12 ký tự)"
            required
            minLength={12}
            maxLength={128}
            autoComplete={register ? "new-password" : "current-password"}
          />
          <button className="auth-eye" type="button" aria-label={revealed ? "Ẩn mật khẩu" : "Hiện mật khẩu"} onClick={() => setRevealed(v => !v)}><img src={"/assets/figma/" + (revealed ? "eye.svg" : "eye-off.svg")} alt="" /></button>
        </label>
        {!register && <button type="button" className="auth-forgot" onClick={() => setNotice("Vui lòng liên hệ chủ cửa hàng để được hỗ trợ tài khoản. Chức năng khôi phục mật khẩu tự động chưa được cung cấp.")}>Quên mật khẩu?</button>}
        {!register && <label className="check"><input type="checkbox" checked={rememberEmail} onChange={e => setRememberEmail(e.target.checked)} />Ghi nhớ email</label>}
        <button className="auth-submit" disabled={busy}>
          {busy ? "Đang xử lý…" : register ? "Đăng ký" : "Đăng nhập"}
        </button>
        </fieldset>
      </form>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      <div className="auth-links">
      <p>Hoặc đăng nhập với</p>
      <div className="auth-social">{["google", "facebook", "apple"].map(provider => <button key={provider} type="button" aria-label={`Đăng nhập bằng ${provider}`} onClick={() => setNotice("Đăng nhập mạng xã hội chưa được hỗ trợ. Vui lòng dùng email và mật khẩu.")}><img src={`/assets/figma/${provider}.svg`} alt="" /></button>)}</div>
      <Link to={register ? "/login" : "/register"}>
        {register ? "Đã có tài khoản" : "Tạo tài khoản mới"}
      </Link>
      </div></div></div>
    </AccountPaper>
  );
}
export function OrderList({
  user,
  admin = false,
}: {
  user: User | null;
  admin?: boolean;
}) {
  const { data: rows, loading, error, load } = useRemote<any[]>(admin ? "/admin/orders" : "/orders", []);
  if (!user) return <Link to="/login">Đăng nhập để xem đơn hàng</Link>;
  return (
    <>
      <h1>{admin ? "Quản lý đơn hàng" : "Đơn hàng của tôi"}</h1>
      <RemoteState loading={loading} error={error} empty={!rows.length} retry={load} />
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
