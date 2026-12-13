import { AdminPrograms } from "./AdminPrograms";
import { useEffect, useState, type FormEvent } from "react";
import { api, formatMoney, type User } from "./api";
import { Link, OrderList } from "./CommerceApp";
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
  images: [] as any[],
  collections: [] as string[],
  story: [] as any[],
};
export function Admin({ user }: { user: User | null }) {
  const [tab, setTab] = useState("products");
  if (!user) return <Link to="/login">Đăng nhập để quản trị</Link>;
  if (user.role === "customer")
    return <p>Bạn không có quyền truy cập trang người bán.</p>;
  const tabs = [
    ["products", "Sản phẩm & kho"],
    ["programs", "Chương trình đặc biệt"],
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
    <>
      <h1>Quản trị Little Gem</h1>
      <p>
        {user.role === "owner" ? "Chủ cửa hàng" : "Nhân viên bán hàng"} · Tiền
        tệ VND
      </p>
      <div className="tabs">
        {tabs.map(([value, label]) => (
          <button
            className={tab === value ? "" : "secondary"}
            key={value}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "products" ? (
        <Products />
      ) : tab === "programs" ? (
        <AdminPrograms />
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
    </>
  );
}
function Products() {
  const [stockEdit, setStockEdit] = useState<any>(null);
  const [rows, setRows] = useState<any[]>([]);
  const [edit, setEdit] = useState<any>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () =>
    api<any[]>("/admin/products")
      .then(setRows)
      .catch((e) => setError(e.message));
  useEffect(() => {
    void load();
  }, []);
  const field = (name: string, value: unknown) =>
    setEdit((old: any) => ({ ...old, [name]: value }));
  async function save(e: FormEvent) {
    e.preventDefault();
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
  async function stock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const quantity = Number(data.quantity);
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > 2147483647) {
      setError("Số lượng phải là số nguyên không âm."); return;
    }
    const delta = quantity - stockEdit.stockQuantity;
    if (!delta) { setError("Số lượng mới chưa thay đổi."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      await api("/admin/products/" + stockEdit.id + "/stock", "POST", {
        delta, reason: String(data.reason).trim(), version: stockEdit.version,
        requestKey: stockEdit.requestKey,
      });
      setStockEdit(null);
      setNotice("Đã cập nhật số lượng tồn kho.");
      await load();
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  return (
    <>
      <p role="alert">{error}</p>
      <p role="status">{notice}</p>
      <button disabled={busy} onClick={() => { setError(""); void load(); }}>Tải lại sản phẩm và kho</button>
      {stockEdit && <form onSubmit={stock} className="stock-editor">
        <h2>Điều chỉnh kho — {stockEdit.name}</h2>
        <p>Tồn kho hiện tại: {stockEdit.stockQuantity}</p>
        <label>Số lượng tồn kho mới<input name="quantity" type="number" min="0" max="2147483647" step="1" required defaultValue={stockEdit.stockQuantity} disabled={busy} /></label>
        <label>Lý do điều chỉnh<input name="reason" required maxLength={1000} disabled={busy} /></label>
        <button type="submit" disabled={busy}>{busy ? 'Đang lưu…' : 'Cập nhật tồn kho'}</button>
        <button type="button" className="secondary" disabled={busy} onClick={() => setStockEdit(null)}>Hủy điều chỉnh</button>
      </form>}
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
          <table>
            <thead>
              <tr>
                <th>Ảnh</th><th>Mã / tên</th>
                <th>Giá</th>
                <th>Kho</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{row.cardPic ? <img className="admin-product-thumbnail" src={row.cardPic} alt={row.name} /> : <span>Chưa có ảnh</span>}</td>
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
                      disabled={busy}
                      onClick={() =>
                        api("/admin/products/" + row.id)
                          .then((p) => {
                            if (p.currency !== "VND") {
                              p.listPrice = 0;
                              p.salePrice = null;
                            }
                            setEdit(p);
                          })
                          .catch((e) => setError(e.message))
                      }
                    >
                      Sửa / ảnh
                    </button>{" "}
                    <button disabled={busy} onClick={() => { setError(""); setNotice(""); setStockEdit({ ...row, requestKey: crypto.randomUUID() }); }}>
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
        <form onSubmit={save}>
          <fieldset disabled={busy}>
          <h2>{edit.id ? "Sửa sản phẩm" : "Sản phẩm mới"}</h2>
          {edit.currency && edit.currency !== "VND" && (
            <p className="notice">
              Sản phẩm cũ dùng USD. Nhập lại giá bán bằng VND; hệ thống không tự
              quy đổi.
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
                onChange={(e) => field("phoneticName", e.target.value || null)}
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
          <fieldset>
            <legend>Ảnh sản phẩm</legend>
            <p>
              Để bán cần đủ: ảnh danh sách, ảnh chính và ảnh nền. Ảnh cũ trong
              đơn hàng vẫn được giữ khi thay ảnh mới.
            </p>
            {edit.images.map((image: any, index: number) => (
              <div className="grid" key={index}>
                <label>
                  Vai trò
                  <select
                    value={image.role}
                    onChange={(e) =>
                      field(
                        "images",
                        edit.images.map((v: any, i: number) =>
                          i === index
                            ? { ...v, role: e.target.value, sort: 0 }
                            : v,
                        ),
                      )
                    }
                  >
                    <option value="default">Ảnh danh sách</option>
                    <option value="main">Ảnh chính tách nền</option>
                    <option value="background">Ảnh nền</option>
                    <option value="detail">Ảnh chi tiết</option>
                  </select>
                </label>
                <label>
                  Đường dẫn ảnh
                  <input
                    value={image.url}
                    required
                    onChange={(e) =>
                      field(
                        "images",
                        edit.images.map((v: any, i: number) =>
                          i === index ? { ...v, url: e.target.value } : v,
                        ),
                      )
                    }
                  />
                </label>
                <label>
                  Mô tả ảnh
                  <input
                    value={image.alt}
                    required
                    onChange={(e) =>
                      field(
                        "images",
                        edit.images.map((v: any, i: number) =>
                          i === index ? { ...v, alt: e.target.value } : v,
                        ),
                      )
                    }
                  />
                </label>
                <label>
                  Thứ tự
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={image.sort}
                    disabled={image.role !== "detail"}
                    onChange={(e) =>
                      field(
                        "images",
                        edit.images.map((v: any, i: number) =>
                          i === index
                            ? { ...v, sort: Number(e.target.value) }
                            : v,
                        ),
                      )
                    }
                  />
                </label>
                <label>
                  Tải ảnh (tối đa 20 MB mỗi ảnh)
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    multiple={image.role === "detail"}
                    disabled={busy}
                    onChange={async (e) => {
                      const files = Array.from(e.target.files || []);
                      if (!files.length) return;
                      // Allow selecting the same file again after a failed upload.
                      e.currentTarget.value = "";
                      const nextSort = Math.max(-1, ...edit.images.filter((v: any) => v.role === "detail").map((v: any) => v.sort)) + 1;
                      if (edit.images.length + files.length - 1 > 103 || (image.role === "detail" && files.length > 1 && nextSort + files.length - 2 > 100)) {
                        setError("Quá nhiều ảnh. Hãy giảm số ảnh chọn hoặc sắp xếp lại thứ tự ảnh chi tiết.");
                        return;
                      }
                      setError("");
                      field("images", edit.images.map((v: any, i: number) => i === index ? { ...v, uploadError: "", uploading: true } : v));
                      setBusy(true);
                      try {
                        const failures: string[] = [];
                        for (const [offset, f] of files.entries()) {
                        try {
                        if (f.size > 20 * 1024 * 1024) throw new Error("Ảnh vượt 20 MB. Hãy giảm dung lượng rồi chọn lại.");
                        const form = new FormData();
                        form.append("image", f);
                        const result = await api("/admin/images", "POST", form);
                        setEdit((old: any) => ({
                          ...old,
                          images: offset === 0 ? old.images.map((v: any, i: number) =>
                            i === index ? { ...v, url: result.url } : v,
                          ) : [...old.images, { role: "detail", url: result.url, alt: old.name || f.name, sort: nextSort + offset - 1 }],
                        }));
                        } catch (error) { failures.push(`${f.name}: ${(error as Error).message}`); }
                        }
                        if (failures.length) throw new Error(failures.join("; "));
                      } catch (e) {
                        setError((e as Error).message);
                        setEdit((old: any) => ({ ...old, images: old.images.map((v: any, i: number) => i === index ? { ...v, uploadError: (e as Error).message } : v) }));
                      } finally {
                        setEdit((old: any) => old && ({ ...old, images: old.images.map((v: any, i: number) => i === index ? { ...v, uploading: false } : v) }));
                        setBusy(false);
                      }
                    }}
                  />
                  {image.uploading && <span role="status">Đang tải ảnh…</span>}
                  {image.uploadError && <span role="alert">{image.uploadError}</span>}
                  {image.role === "detail" && <small>Có thể chọn nhiều ảnh. Ảnh đầu thay hàng này; các ảnh tiếp theo được thêm thành hàng mới. Ảnh tải thành công được giữ nếu có tệp khác lỗi.</small>}
                </label>
                <button
                  type="button"
                  onClick={() =>
                    field(
                      "images",
                      edit.images.filter((_: any, i: number) => i !== index),
                    )
                  }
                >
                  Bỏ ảnh khỏi sản phẩm
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                field("images", [
                  ...edit.images,
                  {
                    role: "detail",
                    url: "",
                    alt: edit.name,
                    sort: edit.images.filter((i: any) => i.role === "detail")
                      .length,
                  },
                ])
              }
            >
              Thêm ảnh
            </button>
          </fieldset>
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
          <button disabled={busy}>{busy ? "Đang lưu…" : "Lưu sản phẩm"}</button>{" "}
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={() => setEdit(null)}
          >
            Hủy chỉnh sửa
          </button>
          </fieldset>
        </form>
      )}
    </>
  );
}
function Accounts() {
  const [rows, setRows] = useState<(User & { active: boolean; deletedAt: string | null })[]>([]);
  const [accountType, setAccountType] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () => {
    setLoading(true);
    return api<typeof rows>("/admin/accounts")
      .then(setRows)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };
  const filteredRows = rows.filter(row => accountType === "all" || row.role === accountType);
  useEffect(() => {
    void load();
  }, []);
  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setError("");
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
    setError("");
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
      <p className="notice">
        Tài khoản vô hiệu hoá có thể kích hoạt lại. Xóa là vĩnh viễn; lịch sử vẫn giữ và có nhãn “Tài
        khoản đã xóa”.
      </p>
      <p role="alert">{error}</p>
      <form className="narrow" onSubmit={create}>
        <fieldset disabled={busy}>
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
        </fieldset>
      </form>
      <div className="actions">
        <div><label htmlFor="account-type">Loại tài khoản</label><select id="account-type" value={accountType} onChange={event => setAccountType(event.target.value)}>
          <option value="all">Tất cả tài khoản</option>
          <option value="customer">Khách hàng</option>
          <option value="seller">Nhân viên</option>
          <option value="owner">Chủ cửa hàng</option>
        </select></div>
        <button disabled={busy || loading} onClick={() => { setError(""); void load(); }}>Tải lại tài khoản</button>
      </div>
      <p role="status">{loading ? "Đang tải tài khoản…" : `${filteredRows.length} tài khoản`}</p>
      <table aria-label="Danh sách tài khoản" aria-busy={loading}>
        <thead>
          <tr>
            <th>Tài khoản</th>
            <th>Loại tài khoản</th>
            <th>Trạng thái</th>
            <th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {filteredRows.map((r) => (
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
                  "Đã vô hiệu hoá"
                )}
              </td>
              <td>
                {r.role !== "owner" && !r.deletedAt && (
                  <>
                    <button
                      disabled={busy || loading}
                      onClick={() => action(r, r.active ? "lock" : "unlock")}
                    >
                      {r.active ? "Vô hiệu hoá tài khoản" : "Kích hoạt lại tài khoản"}
                    </button>{" "}
                    {r.role === "seller" && <button
                      disabled={busy || loading}
                      onClick={() => action(r, "revoke-seller")}
                    >
                      Thu hồi quyền bán hàng
                    </button>}{" "}
                    <button disabled={busy || loading} onClick={() => action(r, "delete")}>
                      Xóa tài khoản
                    </button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!loading && !error && !filteredRows.length && <p>Không có tài khoản thuộc loại này.</p>}
    </>
  );
}
function Shipping() {
  const [rows, setRows] = useState<any[]>([]);
  const [edit, setEdit] = useState<any>({ name: "", fee: 0, active: true });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () =>
    api<any[]>("/admin/shipping-regions")
      .then(setRows)
      .catch((e) => setError(e.message));
  useEffect(() => {
    void load();
  }, []);
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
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
      <p>
        Đặt tên khu vực rõ ràng để khách chọn đúng nơi nhận. Khu vực chưa được
        bật sẽ không nhận đơn. Phí mới không thay đổi đơn đã đặt.
      </p>
      <p role="alert">{error}</p>
      <button disabled={busy} onClick={() => { setError(""); void load(); }}>Tải lại khu vực</button>
      <form className="narrow" onSubmit={save}>
        <fieldset disabled={busy}>
        <legend>{edit.id ? "Sửa khu vực" : "Thêm khu vực"}</legend>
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
        <button type="button" onClick={() => { setEdit({ name: "", fee: 0, active: true }); setError(""); }}>Thêm khu vực mới</button>
        </fieldset>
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
                <button disabled={busy} onClick={() => { setEdit(r); setError(""); }}>Sửa</button>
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
  const [data, setData] = useState<any>();
  const [error, setError] = useState("");
  useEffect(() => {
    api("/admin/statistics")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);
  return (
    <>
      <h2>Thống kê tồn kho & bán hàng</h2>
      <p role="alert">{error}</p>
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
