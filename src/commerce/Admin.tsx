import { useEffect, useState, type FormEvent } from "react";
import { api, formatMoney, type User } from "./api";
import { ProductImages, type ProductImage } from "./ProductImages";
import { Link, OrderList } from "./CommerceApp";
import { AccountPaper } from "./AccountPaper";
import { useRemote, RemoteState } from "./useRemote";
const emptyProduct = {
  code: "",
  slug: "",
  name: "",
  phoneticName: null as string | null,
  category: "bracelet",
  element: "thuy",
  material: "",
  listPrice: 0,
  salePrice: null as number | null,
  status: "draft",
  images: [] as ProductImage[],
  collections: [] as string[],
  story: [] as any[],
};
export function Admin({ user }: { user: User | null }) {
  const [tab, setTab] = useState("products");
  const [sessionError, setSessionError] = useState("");
  if (!user) return <Link to="/login">Đăng nhập để quản trị</Link>;
  if (user.role === "customer")
    return <p>Bạn không có quyền truy cập trang người bán.</p>;
  const tabs = [
    ["products", "Sản phẩm & kho"],
    ["orders", "Đơn hàng"],
    ["statistics", "Thống kê"],
    ["audit", "Lịch sử thao tác"],
    ["invoices", "Hóa đơn điện tử"],
    ...(user.role === "owner"
      ? [
          ["accounts", "Tài khoản"],
          ["shipping", "Phí giao hàng"],
        ]
      : []),
  ];
  return (
    <AccountPaper className="admin-paper">
      <h1>Quản trị Little Gem</h1>
      <div className="admin-identity">
        <dl><dt>HỌ TÊN</dt><dd>{user.name}</dd><dt>EMAIL</dt><dd>{user.email}</dd>
          <dt>VAI TRÒ</dt><dd>{user.role === "owner" ? "Chủ cửa hàng" : "Nhân viên bán hàng"} · VND</dd></dl>
        <img src="/assets/account/Profile-imgProfilePicture.png" alt="Ảnh đại diện mặc định" width="175" height="175" />
      </div>
      <button className="secondary" onClick={async () => {
        try { await api("/auth/logout", "POST"); window.location.assign("/login"); }
        catch (e) { setSessionError((e as Error).message); }
      }}>Đăng xuất</button>
      {sessionError && <p role="alert">{sessionError}</p>}
      <div className="tabs">
        {tabs.map(([value, label]) => (
          <button
            className={tab === value ? "" : "secondary"}
            key={value}
            aria-pressed={tab === value}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="admin-panel" key={tab}>
      {tab === "products" ? (
        <Products />
      ) : tab === "accounts" ? (
        <Accounts />
      ) : tab === "shipping" ? (
        <Shipping />
      ) : tab === "orders" ? (
        <OrderList user={user} admin />
      ) : tab === "audit" ? (
        <Audit />
      ) : tab === "statistics" ? (
        <Statistics />
      ) : (
        <>
          <h2>Hóa đơn điện tử</h2>
          <p className="notice">
            Chưa cấu hình nhà cung cấp. Chức năng phát hành đang khóa.
          </p>
          <p>
            Có thể xem và in phiếu nội bộ ở chi tiết đơn hàng. Phiếu này không
            phải hóa đơn điện tử chính thức.
          </p>
          <button disabled>Phát hành hóa đơn điện tử</button>
        </>
      )}
      </div>
    </AccountPaper>
  );
}
function Products() {
  const [rows, setRows] = useState<any[]>([]);
  const [edit, setEdit] = useState<any>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const load = async () => {
    setLoading(true);
    setError("");
    try {
      setRows(await api<any[]>("/admin/products"));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void load();
  }, []);
  const field = (name: string, value: unknown) =>
    setEdit((old: any) => ({ ...old, [name]: value }));
  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (edit.salePrice !== null && edit.salePrice >= edit.listPrice) {
      setError("Giá giảm phải nhỏ hơn giá niêm yết.");
      return;
    }
    if (
      edit.status === "active" &&
      ["default", "main", "background"].some(
        (role) =>
          !edit.images.some(
            (image: ProductImage) =>
              image.role === role && image.url && image.alt.trim(),
          ),
      )
    ) {
      setError(
        "Để bán cần đủ ảnh danh sách, ảnh chính tách nền và ảnh nền, kèm mô tả.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api(
        "/admin/products" + (edit.id ? "/" + edit.id : ""),
        edit.id ? "PUT" : "POST",
        edit,
      );
      setEdit(null);
      setNotice("Đã lưu sản phẩm. Tồn kho được cập nhật riêng và có lịch sử.");
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function stock(row: any) {
    const raw = prompt("Nhập số lượng tăng (+) hoặc giảm (-), ví dụ 5 hoặc -2");
    if (raw === null) return;
    const delta = Number(raw);
    if (!Number.isInteger(delta) || !delta) {
      setError("Số lượng thay đổi phải là số nguyên khác 0.");
      return;
    }
    const reason = prompt("Lý do điều chỉnh kho");
    if (!reason?.trim()) return;
    setBusy(true);
    try {
      await api("/admin/products/" + row.id + "/stock", "POST", {
        delta,
        reason,
        version: row.version,
        requestKey: crypto.randomUUID(),
      });
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {error && <p role="alert">{error}</p>}
      <p role="status">{notice}</p>
      {!edit ? (
        <>
          <button
            onClick={() => {
              setError("");
              setEdit(structuredClone(emptyProduct));
            }}
          >
            Thêm sản phẩm
          </button>
          <button
            type="button"
            className="secondary"
            disabled={loading || busy}
            onClick={() => void load()}
          >
            Tải lại sản phẩm
          </button>
          {loading && <p role="status">Đang tải sản phẩm…</p>}
          {!loading && !error && !rows.length && (
            <p role="status">
              Chưa có sản phẩm. Chọn Thêm sản phẩm để bắt đầu.
            </p>
          )}
          <table aria-busy={loading}>
            <thead>
              <tr>
                <th>Mã / tên</th>
                <th>Giá</th>
                <th>Kho</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    {row.code}
                    <br />
                    {row.name}
                  </td>
                  <td>
                    {formatMoney(row.salePrice ?? row.listPrice, row.currency)}
                  </td>
                  <td>{row.stockQuantity}</td>
                  <td>
                    {(
                      {
                        draft: "Nháp",
                        active: "Đang bán",
                        archived: "Ngừng bán",
                      } as Record<string, string>
                    )[row.status] || row.status}
                  </td>
                  <td>
                    <button
                      disabled={busy || loading}
                      onClick={() => {
                        setBusy(true);
                        setError("");
                        setNotice("");
                        api("/admin/products/" + row.id)
                          .then((p) => {
                            if (p.currency !== "VND") {
                              p.listPrice = 0;
                              p.salePrice = null;
                            }
                            setEdit(p);
                          })
                          .catch((e) => setError(e.message))
                          .finally(() => setBusy(false));
                      }}
                    >
                      Sửa / ảnh
                    </button>{" "}
                    <button
                      disabled={busy || loading}
                      onClick={() => stock(row)}
                    >
                      Điều chỉnh kho
                    </button>{" "}
                    <button
                      disabled={busy || row.status === "archived"}
                      onClick={async () => {
                        if (
                          !confirm(
                            "Ngừng bán sản phẩm? Lịch sử đơn vẫn được giữ.",
                          )
                        )
                          return;
                        setBusy(true);
                        try {
                          await api("/admin/products/" + row.id, "DELETE", {
                            version: row.version,
                          });
                          await load();
                        } catch (e) {
                          setError((e as Error).message);
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      Ngừng bán
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <form onSubmit={save} aria-busy={busy}>
          <fieldset disabled={busy} className="product-fields">
            <h2>{edit.id ? "Sửa sản phẩm" : "Sản phẩm mới"}</h2>
            {edit.currency && edit.currency !== "VND" && (
              <p className="notice">
                Sản phẩm cũ dùng USD. Nhập lại giá bán bằng VND; hệ thống không
                tự quy đổi.
              </p>
            )}
            <div className="grid">
              {[
                ["code", "Mã quản lý (SKU)"],
                ["slug", "Đường dẫn (chữ thường, số, dấu -)"],
                ["name", "Tên sản phẩm"],
                ["material", "Chất liệu"],
              ].map(([key, label]) => (
                <label key={key}>
                  {label}
                  <input
                    value={edit[key]}
                    onChange={(e) => field(key, e.target.value)}
                    required
                  />
                </label>
              ))}
              <label>
                Phiên âm (nếu có)
                <input
                  value={edit.phoneticName || ""}
                  onChange={(e) =>
                    field("phoneticName", e.target.value || null)
                  }
                />
              </label>
              <label>
                Giá niêm yết VND
                <input
                  type="number"
                  min={1}
                  step={1}
                  max={9999999999}
                  required
                  value={edit.listPrice}
                  onChange={(e) => field("listPrice", Number(e.target.value))}
                />
              </label>
              <label>
                Giá giảm VND (để trống nếu không giảm)
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={edit.salePrice ?? ""}
                  onChange={(e) =>
                    field(
                      "salePrice",
                      e.target.value ? Number(e.target.value) : null,
                    )
                  }
                />
              </label>
              <label>
                Phân loại
                <select
                  aria-label="Phân loại"
                  value={edit.category}
                  onChange={(e) => field("category", e.target.value)}
                >
                  <option value="necklace">Dây chuyền</option>
                  <option value="bracelet">Vòng tay</option>
                  <option value="earrings">Hoa tai</option>
                </select>
              </label>
              <label>
                Mệnh
                <select
                  aria-label="Mệnh"
                  value={edit.element}
                  onChange={(e) => field("element", e.target.value)}
                >
                  {["kim", "moc", "thuy", "hoa", "tho"].map((v) => (
                    <option key={v} value={v}>
                      {
                        (
                          {
                            kim: "Kim",
                            moc: "Mộc",
                            thuy: "Thủy",
                            hoa: "Hỏa",
                            tho: "Thổ",
                          } as Record<string, string>
                        )[v]
                      }
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Trạng thái
                <select
                  aria-label="Trạng thái"
                  value={edit.status}
                  onChange={(e) => field("status", e.target.value)}
                >
                  <option value="draft">Nháp</option>
                  <option value="active">Đang bán</option>
                  <option value="archived">Ngừng bán</option>
                </select>
              </label>
            </div>
            <fieldset>
              <legend>Nhóm hiển thị (chọn thủ công)</legend>
              {["bestSelling", "justArrived"].map((c) => (
                <label className="check" key={c}>
                  <input
                    type="checkbox"
                    checked={edit.collections.includes(c)}
                    onChange={(e) =>
                      field(
                        "collections",
                        e.target.checked
                          ? [...edit.collections, c]
                          : edit.collections.filter((v: string) => v !== c),
                      )
                    }
                  />
                  {c === "bestSelling" ? "Best-selling" : "Just arrived"}
                </label>
              ))}
            </fieldset>
            <ProductImages
              images={edit.images}
              name={edit.name}
              busy={busy}
              onChange={(images) => field("images", images)}
              setBusy={setBusy}
              onError={setError}
            />
            <fieldset>
              <legend>Câu chuyện sản phẩm</legend>
              {edit.story.map((block: any, index: number) => (
                <div key={index}>
                  <label>
                    Tiêu đề
                    <input
                      value={block.heading || ""}
                      onChange={(e) =>
                        field(
                          "story",
                          edit.story.map((v: any, i: number) =>
                            i === index ? { ...v, heading: e.target.value } : v,
                          ),
                        )
                      }
                    />
                  </label>
                  <label>
                    Nội dung
                    <textarea
                      value={block.body}
                      onChange={(e) =>
                        field(
                          "story",
                          edit.story.map((v: any, i: number) =>
                            i === index ? { ...v, body: e.target.value } : v,
                          ),
                        )
                      }
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      field(
                        "story",
                        edit.story.filter((_: any, i: number) => i !== index),
                      )
                    }
                  >
                    Bỏ đoạn
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  field("story", [...edit.story, { heading: "", body: "" }])
                }
              >
                Thêm đoạn
              </button>
            </fieldset>
          </fieldset>
          <button disabled={busy || loading}>
            {busy ? "Đang lưu…" : "Lưu sản phẩm"}
          </button>{" "}
          <button
            type="button"
            className="secondary"
            disabled={busy || loading}
            onClick={() => setEdit(null)}
          >
            Hủy chỉnh sửa
          </button>
        </form>
      )}
    </>
  );
}
function Accounts() {
  const { data: rows, loading, error: loadError, load } = useRemote<any[]>("/admin/accounts", []);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    try {
      await api(
        "/admin/accounts",
        "POST",
        Object.fromEntries(new FormData(form)),
      );
      form.reset();
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function action(row: any, action: string) {
    if (
      action === "delete" &&
      !confirm(
        "Xóa quyền đăng nhập vĩnh viễn? Lịch sử vẫn giữ và được đánh dấu Tài khoản đã xóa.",
      )
    )
      return;
    setBusy(true);
    try {
      await api("/admin/accounts/" + row.id, "PATCH", { action });
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h2>Tài khoản</h2>
      <RemoteState loading={loading} error={loadError} empty={!rows.length} retry={load} />
      <p className="notice">
        Khóa có thể mở lại. Xóa là vĩnh viễn; lịch sử vẫn giữ và có nhãn “Tài
        khoản đã xóa”.
      </p>
      <p role="alert">{error}</p>
      <form className="narrow" onSubmit={create}>
        <h3>Tạo nhân viên</h3>
        <label>
          Họ tên
          <input name="name" required maxLength={200} />
        </label>
        <label>
          Email
          <input type="email" name="email" required />
        </label>
        <label>
          Mật khẩu ban đầu
          <input
            type="password"
            name="password"
            minLength={12}
            maxLength={128}
            required
            autoComplete="new-password"
          />
        </label>
        <button disabled={busy}>Tạo nhân viên bán hàng</button>
      </form>
      <table>
        <thead>
          <tr>
            <th>Tài khoản</th>
            <th>Vai trò</th>
            <th>Trạng thái</th>
            <th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>
                {r.name}
                <br />
                {r.email}
              </td>
              <td>
                {
                  (
                    {
                      owner: "Chủ cửa hàng",
                      seller: "Nhân viên bán hàng",
                      customer: "Khách hàng",
                    } as Record<string, string>
                  )[r.role]
                }
              </td>
              <td>
                {r.deletedAt ? (
                  <strong className="deleted">Tài khoản đã xóa</strong>
                ) : r.active ? (
                  "Hoạt động"
                ) : (
                  "Đã khóa"
                )}
              </td>
              <td>
                {r.role !== "owner" && !r.deletedAt && (
                  <>
                    <button
                      disabled={busy}
                      onClick={() => action(r, r.active ? "lock" : "unlock")}
                    >
                      {r.active ? "Khóa" : "Mở khóa"}
                    </button>{" "}
                    <button
                      disabled={busy}
                      onClick={() =>
                        action(
                          r,
                          r.role === "seller"
                            ? "revoke-seller"
                            : "grant-seller",
                        )
                      }
                    >
                      {r.role === "seller"
                        ? "Thu hồi quyền bán hàng"
                        : "Cấp quyền bán hàng"}
                    </button>{" "}
                    <button disabled={busy} onClick={() => action(r, "delete")}>
                      Xóa tài khoản
                    </button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
function Shipping() {
  const { data: rows, loading, error: loadError, load } = useRemote<any[]>("/admin/shipping-regions", []);
  const [edit, setEdit] = useState<any>({ name: "", fee: 0, active: true });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api(
        "/admin/shipping-regions" + (edit.id ? "/" + edit.id : ""),
        edit.id ? "PUT" : "POST",
        edit,
      );
      setEdit({ name: "", fee: 0, active: true });
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h2>Phí giao hàng theo khu vực</h2>
      <RemoteState loading={loading} error={loadError} empty={!rows.length} retry={load} />
      <p>
        Đặt tên khu vực rõ ràng để khách chọn đúng nơi nhận. Khu vực chưa được
        bật sẽ không nhận đơn. Phí mới không thay đổi đơn đã đặt.
      </p>
      <p role="alert">{error}</p>
      <form className="narrow" onSubmit={save}>
        <label>
          Tên khu vực
          <input
            required
            maxLength={100}
            value={edit.name}
            onChange={(e) => setEdit({ ...edit, name: e.target.value })}
          />
        </label>
        <label>
          Phí giao hàng VND
          <input
            type="number"
            min={0}
            max={9999999999}
            step={1}
            required
            value={edit.fee}
            onChange={(e) => setEdit({ ...edit, fee: Number(e.target.value) })}
          />
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={edit.active}
            onChange={(e) => setEdit({ ...edit, active: e.target.checked })}
          />
          Nhận đơn tại khu vực này
        </label>
        <button disabled={busy}>Lưu khu vực</button>
      </form>
      <table>
        <thead>
          <tr>
            <th>Khu vực</th>
            <th>Phí</th>
            <th>Nhận đơn</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>{r.name}</td>
              <td>{formatMoney(r.fee)}</td>
              <td>{r.active ? "Có" : "Không"}</td>
              <td>
                <button onClick={() => setEdit(r)}>Sửa</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
function Audit() {
  const [rows, setRows] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [more, setMore] = useState(true);
  const [busy, setBusy] = useState(false);
  async function load(before?: string) {
    setBusy(true);
    setError("");
    try {
      const next = await api<any[]>(
        "/admin/audit" + (before ? "?before=" + before : ""),
      );
      setRows((old) => (before ? [...old, ...next] : next));
      setMore(next.length === 100);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  return (
    <>
      <h2>Lịch sử thao tác</h2>
      <RemoteState loading={busy} error={error} empty={!rows.length} retry={() => load()} />
      <p>
        Trạng thái tài khoản được tra cứu hiện tại: các thao tác cũ cũng được
        đánh dấu sau khi tài khoản bị xóa.
      </p>
      <p role="alert">{error}</p>
      <button disabled={busy} onClick={() => load()}>
        Làm mới
      </button>
      <table>
        <thead>
          <tr>
            <th>Thời gian</th>
            <th>Người thực hiện</th>
            <th>Thao tác</th>
            <th>Đối tượng</th>
            <th>Chi tiết</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>{new Date(r.createdAt).toLocaleString("vi-VN")}</td>
              <td>
                {r.actor.name}{" "}
                {r.actor.deleted && (
                  <strong className="deleted">Tài khoản đã xóa</strong>
                )}
              </td>
              <td>{r.action}</td>
              <td>{r.entityId}</td>
              <td>{r.details}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {more && rows.length > 0 && (
        <button disabled={busy} onClick={() => load(rows.at(-1).id)}>
          Xem lịch sử cũ hơn
        </button>
      )}
    </>
  );
}
function Statistics() {
  const { data, loading, error, load } = useRemote<any>("/admin/statistics", null);
  return (
    <>
      <h2>Thống kê tồn kho & bán hàng</h2>
      <RemoteState loading={loading} error={error} empty={data && !data.sales.length && !data.stock.length} retry={load} />
      {data && (
        <>
          <h3>Tiền thực nhận theo ngày (VND, ngày UTC)</h3>
          <p>
            Chỉ tính khoản đã xác nhận thu, trừ khoản hoàn tiền thành công;
            không tính đơn COD chưa thu.
          </p>
          <table>
            <thead>
              <tr>
                <th>Ngày</th>
                <th>Thực nhận</th>
              </tr>
            </thead>
            <tbody>
              {data.sales.map((r: any) => (
                <tr key={r.day}>
                  <td>{r.day}</td>
                  <td>{formatMoney(r.received)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3>Tồn kho hiện tại</h3>
          <table>
            <thead>
              <tr>
                <th>Sản phẩm</th>
                <th>Còn lại</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {data.stock.map((r: any) => (
                <tr key={r.id}>
                  <td>{r.name}</td>
                  <td>{r.quantity}</td>
                  <td>
                    {(
                      {
                        draft: "Nháp",
                        active: "Đang bán",
                        archived: "Ngừng bán",
                      } as Record<string, string>
                    )[r.status] || r.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </>
  );
}
