import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError, formatMoney, type User } from "./api";
import { Link } from "./CommerceApp";
import { ReviewForm } from "../page2/ProductReviews";
import "./orders.css";

export const statusName = {
  pending: "Chờ duyệt",
  confirmed: "Đã duyệt",
  processing: "Đang chuẩn bị",
  shipped: "Đang giao",
  delivered: "Đã nhận hàng",
  cancelled: "Đã hủy",
};
export type Status = keyof typeof statusName;
type Order = {
  id: string; number: string; status: Status; createdAt: string; version: string;
  currency: string; total: number;
};
type OrderRow = Order & { paymentStatus: string; itemCount: number; reviewedCount: number; sampleCount?: number };
type Item = {
  productId: string; name: string; material: string; image: string;
  quantity: number; price: number; total: number; reviewSlug: string | null;
  reviewed: boolean; sample?: boolean; rating: number | null; reviewedAt: string | null;
};
type Details = Order & {
  items: Item[]; payments: { status: string }[]; invoice: { message: string };
  recipient: string; phone: string; address: string; ward: string; region: string; note: string;
  shipping: number; subtotal: number;
  history: { toStatus: Status; at: string; actorName: string; actorDeleted: boolean; reason: string }[];
};

const date = (value: string) => new Date(value).toLocaleString("vi-VN", {
  hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric",
});
const nextStatus: Partial<Record<Status, Status>> = {
  pending: "confirmed", confirmed: "processing", processing: "shipped", shipped: "delivered",
};
const staffActions: Partial<Record<Status, string>> = {
  confirmed: "Duyệt đơn", processing: "Bắt đầu chuẩn bị", shipped: "Bàn giao vận chuyển", delivered: "Xác nhận đã giao",
};

// Keep an open order current when the shop dispatches it or another tab posts a review.
function useOrders<T>(path: string | null) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const request = useRef(0);
  const load = useCallback(async (background = false) => {
    if (!path) return;
    const current = ++request.current;
    try {
      const result = await api<T>(path);
      if (current === request.current) { setData(result); setError(""); }
      return result;
    } catch (e) {
      if (current === request.current) {
        // A transient refresh failure must not discard an open review draft.
        const transient = !(e instanceof ApiError) || e.status >= 500 || e.status === 429;
        if (!background || !transient) setData(undefined);
        setError((e as Error).message);
      }
    }
  }, [path]);
  useEffect(() => {
    setData(undefined);
    setError("");
    void load();
    return () => { request.current++; };
  }, [load]);
  useEffect(() => {
    if (!data) return;
    const visible = () => { if (!document.hidden) void load(true); };
    const sync = (e: StorageEvent) => {
      if (e.key === "lg-review-change" || e.key === "lg-order-change") void load(true);
    };
    const timer = window.setInterval(visible, 15000);
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("storage", sync);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("storage", sync);
    };
  }, [data, load]);
  return { data, error, load };
}

export function OrderList({ user, admin = false }: { user: User | null; admin?: boolean }) {
  const { data: rows, error, load } = useOrders<OrderRow[]>(user ? admin ? "/admin/orders" : "/orders" : null);
  if (!user) return <Link to="/login">Đăng nhập để xem đơn hàng</Link>;
  return <section className={admin ? "admin-orders" : "my-orders"}>
    <h1>{admin ? "Quản lý đơn hàng" : "Đơn hàng của tôi"}</h1>
    {error && <div role="alert"><p>{error}</p><button onClick={() => void load()}>Tải lại danh sách đơn</button></div>}
    {!rows ? !error && <p role="status">Đang tải đơn hàng…</p>
      : rows.length === 0 ? <p>Chưa có đơn hàng.</p>
      : <table>
          <thead><tr><th>Mã đơn</th><th>Trạng thái</th><th>Tổng tiền</th><th>Thu tiền</th><th>Chi tiết</th></tr></thead>
          <tbody>{rows.map(order => {
            const delivered = order.status === "delivered";
            const reviewed = delivered && order.itemCount > 0 && order.itemCount === order.reviewedCount;
            const path = "/orders/" + order.id;
            return <tr key={order.id}>
              <td><Link to={path}>{order.number}</Link>{order.createdAt && <time dateTime={order.createdAt}>{date(order.createdAt)}</time>}</td>
              <td><strong>{reviewed ? "Đã đánh giá" : admin && delivered ? "Đã giao" : statusName[order.status]}</strong>
                {!!order.sampleCount && <small>{order.sampleCount} đánh giá mẫu</small>}
                {delivered && !reviewed && order.reviewedCount > 0 && <small>Đã đánh giá {order.reviewedCount}/{order.itemCount} sản phẩm</small>}
              </td>
              <td>{formatMoney(order.total, order.currency)}</td>
              <td>{order.paymentStatus === "succeeded" ? "Đã thu" : order.paymentStatus === "cancelled" ? "Đã hủy" : "Chưa thu"}</td>
              <td><Link to={path}>{admin || reviewed || order.status === "cancelled" ? "Xem chi tiết" :
                delivered ? "Đánh giá sản phẩm" : "Theo dõi đơn"}</Link></td>
            </tr>;
          })}</tbody>
        </table>}
  </section>;
}

function Progress({ order, reviewed }: { order: Details; reviewed: number }) {
  if (order.status === "cancelled") return <p className="cancelled-order">Đã hủy</p>;
  const steps = ["pending", "confirmed", "shipped", "delivered", "reviewed"] as const;
  const done = order.status === "delivered" && reviewed > 0 && reviewed === order.items.length;
  const current = done ? 4 : steps.indexOf(order.status === "processing" ? "confirmed" : order.status);
  return <ol className="order-progress" aria-label="Tiến trình đơn hàng">
    {steps.map((step, index) => {
      const at = step === "reviewed" ? done && order.items.map(item => item.reviewedAt).sort().at(-1)
        : order.history.find(h => h.toStatus === step)?.at;
      return <li key={step} className={index <= current ? "reached" : undefined}
        aria-current={index === current ? "step" : undefined}>
        <span aria-hidden="true">{index < current || done ? "✓" : index + 1}</span>
        <strong>{step === "reviewed" ? "Đã đánh giá" : statusName[step]}</strong>
        {at && <time dateTime={at}>{date(at)}</time>}
      </li>;
    })}
  </ol>;
}

function Products({ order, user, onReview }: { order: Details; user: User; onReview: () => void }) {
  const [editing, setEditing] = useState<Item>();
  const [notice, setNotice] = useState("");
  const received = order.status === "delivered" && user.role === "customer";
  const reviewed = order.items.filter(i => i.reviewed).length;
  return <section className="ordered-products" aria-labelledby="ordered-title">
    <div className="ordered-heading">
      <h2 id="ordered-title">{received ? "Sản phẩm đã mua" : "Sản phẩm trong đơn"}</h2>
      {received && <span>Đã đánh giá {reviewed}/{order.items.length} sản phẩm</span>}
    </div>
    {notice && <p role="status">{notice}</p>}
    {order.items.map((item, index) => <article key={item.productId || index}>
      {item.image && <img src={item.image} alt="" />}
      <div className="ordered-description">
        <h3>{item.name}</h3>
        {item.material && <p>Chất liệu: {item.material}</p>}
        <p>{item.quantity} × {formatMoney(item.price, order.currency)}</p>
      </div>
      <div className="ordered-action">
        <strong>{formatMoney(item.total, order.currency)}</strong>
        {received && (item.reviewed ? <>
          <span className="reviewed-item">{item.sample ? "Đánh giá mẫu" : "Đã đánh giá"} {item.rating && <span>{item.rating} ★</span>}</span>
          {item.reviewSlug && <a href={"/products/" + item.reviewSlug + "#reviews"}>Xem đánh giá</a>}
        </> : !item.reviewSlug && <span>Sản phẩm đã ngừng bán</span>)}
        {received && item.reviewSlug && (!item.reviewed || item.sample) &&
          <button className="order-primary" aria-haspopup="dialog" onClick={() => setEditing(item)}>Viết đánh giá</button>}
      </div>
    </article>)}
    {editing && <ReviewForm product={{ id: editing.productId, name: editing.name, mainPic: editing.image }}
      customerId={user.id} close={() => setEditing(undefined)} onSaved={message => {
        setEditing(undefined);
        setNotice(message);
        onReview();
      }} />}
  </section>;
}

export function OrderDetail({ id, user }: { id: string; user: User | null }) {
  const path = "/orders/" + encodeURIComponent(id);
  const { data: order, error, load } = useOrders<Details>(user ? path : null);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const summary = useRef<HTMLDivElement>(null);
  if (!user) return <Link to="/login">Đăng nhập để xem đơn hàng</Link>;
  const warning = error && <div role="alert"><p>{error}</p><button onClick={() => void load(true)}>Tải lại đơn hàng</button></div>;
  if (!order) return warning || <p role="status">Đang tải chi tiết đơn…</p>;

  const staff = user.role !== "customer";
  const received = order.status === "delivered";
  const canReceive = !staff && order.status === "shipped" && order.currency === "VND";
  const paid = order.payments.some(p => p.status === "succeeded");
  const next = nextStatus[order.status];
  const reviewed = order.items.filter(i => i.reviewed).length;
  async function update(action: Status | "cod") {
    if (!order || busy) return;
    const receipt = action === "delivered" && !staff;
    const reason = receipt ? "Khách hàng xác nhận đã nhận hàng." :
      action === "cod" ? null : prompt("Lý do / ghi chú thay đổi trạng thái");
    if (action === "cod" ? !confirm("Bạn xác nhận đã thực nhận tiền COD của đơn này?") : !reason?.trim()) return;
    setBusy(true);
    setProblem("");
    let failure = "";
    try {
      if (action === "cod") await api("/admin/orders/" + id + "/collect-cod", "POST");
      else await api(path + "/status", "PATCH", { status: action, reason, version: order.version });
      try { localStorage.setItem("lg-order-change", String(Date.now())); } catch { /* Polling still works. */ }
    } catch (e) { failure = (e as Error).message; }
    // After a lost response the database may already contain the requested transition.
    const latest = await load();
    if (failure && latest?.status !== action) setProblem(failure);
    setBusy(false);
    if (receipt && latest?.status === "delivered") {
      requestAnimationFrame(() => {
        summary.current?.focus({ preventScroll: true });
        summary.current?.scrollIntoView({ block: "start" });
      });
    }
  }

  return <section className="order-tracking">
    <div className="order-back">{staff
      ? <Link to="/admin?tab=orders">Quản lý đơn hàng</Link>
      : <Link to="/orders">Đơn hàng của tôi</Link>}</div>
    {warning}
    <div className="tracking-heading">
      <h1 className="order-detail-title">Đơn hàng <span>{order.number}</span></h1>
      {order.createdAt && <p>Ngày đặt: {date(order.createdAt)}</p>}
    </div>
    {!staff ? <Progress order={order} reviewed={reviewed} /> :
      <p className="staff-status">{received ? "Đã giao" : statusName[order.status]}</p>}
    {problem && <p role="alert">{problem}</p>}
    {order.status === "processing" && !staff && <p className="tracking-notice">Cửa hàng đang chuẩn bị đơn của bạn.</p>}
    {canReceive && <div className="receive-order">
      <div><h2>Đơn hàng đang được giao</h2><p>Chỉ xác nhận khi bạn đã nhận đủ sản phẩm trong đơn.</p></div>
      <button className="order-primary" disabled={busy} onClick={() => void update("delivered")}>
        {busy ? "Đang xác nhận…" : "Đã nhận được hàng"}
      </button>
    </div>}
    <div className="tracking-body" tabIndex={-1} ref={summary}>
      <Products order={order} user={user} onReview={() => void load()} />
      <aside className="order-receipt">
        <h2>Thông tin nhận hàng</h2>
        <p>{order.recipient} — {order.phone}</p>
        <p>{order.address}, {order.ward}, {order.region}</p>
        {order.note && <p>Ghi chú: {order.note}</p>}
        <hr />
        {order.subtotal != null && <p className="receipt-line"><span>Tạm tính</span>{formatMoney(order.subtotal, order.currency)}</p>}
        <p className="receipt-line"><span>Phí giao hàng</span>{formatMoney(order.shipping, order.currency)}</p>
        <p className="receipt-line receipt-total"><span>Tổng</span><strong>{formatMoney(order.total, order.currency)}</strong></p>
        <p>COD: {paid ? "Đã thu tiền" : order.status === "cancelled" ? "Đã hủy thu COD" : "Chưa ghi nhận thu tiền"}</p>
        <small>{order.invoice.message}</small>
        <div className="order-controls">
          {staff && next && <button className="order-primary" disabled={busy} onClick={() => void update(next)}>{staffActions[next]}</button>}
          {staff && received && order.payments.some(p => p.status === "pending") &&
            <button className="order-primary" disabled={busy} onClick={() => void update("cod")}>Xác nhận đã nhận tiền COD</button>}
          <button onClick={() => window.print()}>In phiếu đơn hàng nội bộ</button>
          {["pending", "confirmed", "processing"].includes(order.status) &&
            <button disabled={busy} onClick={() => void update("cancelled")}>Hủy đơn</button>}
        </div>
      </aside>
    </div>
    <section className="tracking-history">
      <h2>Lịch sử đơn hàng</h2>
      <ul>{order.history.map((event, index) => <li key={index}>
        <time dateTime={event.at}>{date(event.at)}</time>
        <div><strong>{event.toStatus === "delivered" && staff ? "Đã giao" : statusName[event.toStatus]}</strong>
          {" · "}{event.actorName || "Tác nhân cũ"}
          {event.actorDeleted && <strong> (Tài khoản đã xóa)</strong>}
          {event.reason && <p>{event.reason}</p>}
        </div>
      </li>)}</ul>
    </section>
  </section>;
}
