import { SocialIcons } from "../components/SocialIcons";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { api, ApiError, formatMoney, notifyCartChange, readSelection, setCartQuantity, selectionKey, type User, type CustomerProfile } from "./api";
import { useCart } from "./useCart";
import { navigate } from "../page2/navigation";
import { ElementDot } from "../page2/ElementDot";
import { Admin } from "./Admin";
import { OrderDetail, OrderList } from "./Orders";
import "./commerce.css";
import { OrderConfirmation, OnlinePayment } from "./PurchasePages";
import { AccountScene } from "./AccountScene";
import { PasswordRecovery } from "./PasswordRecovery";
import { CustomerAccount } from "./CustomerAccount";
import { AccountHeader } from "../account/AccountHeader";
import { Footer } from "../page3/Chrome";
import "../page3/figma.css";
import "./customer.css";
const categoryName = (category?: string) => ({ necklace: 'Dây chuyền', bracelet: 'Vòng tay', earrings: 'Bông tai' }[category || ''] || 'Trang sức');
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
  const [authPath, setAuthPath] = useState("");
  const [authError, setAuthError] = useState("");
  const [authAttempt, setAuthAttempt] = useState(0);
  const [notice, setNotice] = useState("");
  const [recoveryStep, setRecoveryStep] = useState(0);
  useEffect(() => { if (path !== "/account/recovery") setRecoveryStep(0); }, [path]);
  const [loggingOut, setLoggingOut] = useState(false);
  useEffect(() => {
    const refresh = () => setAuthAttempt(value => value + 1);
    const sync = (event: StorageEvent) => {
      if (event.key === "lg-session-change") refresh();
    };
    const restored = (event: PageTransitionEvent) => { if (event.persisted) refresh(); };
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", restored);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", restored);
    };
  }, []);
  useLayoutEffect(() => {
    document.body.classList.add("commerce-mode");
    document.documentElement.classList.add("commerce-mode");
    // The search header is portalled to body, outside the scaled account page.
    const resize = () => document.body.style.setProperty("--store-scale", String(Math.min(1, document.documentElement.clientWidth / 1728)));
    resize();
    window.addEventListener("resize", resize);

    return () => {
      window.removeEventListener("resize", resize);
      document.body.style.removeProperty("--store-scale");
      document.body.classList.remove("commerce-mode");
      document.documentElement.classList.remove("commerce-mode");
    };
  }, []);
  
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setAuthError("");
    setError("");
    if (path !== "/login") setNotice("");
    api<User>("/auth/me")
      .then((u) => {
        if (alive) setUser(u);
      })
      .catch((error) => {
        if (!alive) return;
        setUser(null);
        if (!(error instanceof ApiError && error.status === 401)) setAuthError(error.message);
      })
      .finally(() => {
        if (alive) { setLoading(false); setAuthPath(path); }
      });
    return () => {
      alive = false;
    };
  }, [path, authAttempt]);
  const [error, setError] = useState("");
  const accountScene = path === "/login" || path === "/register" || path.startsWith("/account");
  const content = (loading || authPath !== path ? (
          <p className="account-scene-status" role="status">Đang tải tài khoản…</p>
        ) : authError ? (
          <div data-account-ready className="account-scene-status"><p role="alert">{authError}</p><button onClick={() => setAuthAttempt(value => value + 1)}>Thử lại</button></div>
        ) : path === "/login" ||
          path === "/register" ||
          (path === "/account" && !user) ? (
          <Auth key={path} register={path === "/register"} onLogin={setUser} notice={notice}
            onRegistered={() => setNotice("Tạo tài khoản thành công. Bạn có thể đăng nhập.")} />
        ) : path === "/account/recovery" ? (
          <PasswordRecovery step={recoveryStep} onStep={step => { if (location.pathname === '/account/recovery') setRecoveryStep(step); }} />
        ) : path.startsWith("/admin") ? (
          <Admin user={user} />
        ) : path === "/cart" || path === "/checkout" ? (
          <Cart key={user?.id || "guest"} user={user} checkout={path === "/checkout"} />
        ) : path.startsWith("/orders/") ? (
          <OrderDetail key={path} id={path.split("/")[2]} user={user} />
        ) : path === "/order-confirmation" ? (
          <OrderConfirmation user={user} />
        ) : path === "/orders" ? (
          <OrderList user={user} />
        ) : path === "/account/password" ? (
          <Profile user={user} />
        ) : path.startsWith("/account") ? (
          user ? <CustomerAccount user={user} path={path} onUpdated={setUser} /> : <Auth register={false} onLogin={setUser} notice={notice} onRegistered={() => {}} />
        ) : (
          <OnlinePayment user={user} />
        ));
  return (
    <div className={path.startsWith("/admin") ? "commerce" : "customer-store"}>
      {path.startsWith("/admin") ? <header>
        <Link to="/">LITTLE GEM</Link>
        <nav>
          {user?.role !== "customer" && user && (
            <Link to="/admin">Quản trị cửa hàng</Link>
          )}
          {user ? (
            <>
              <button
                disabled={loggingOut}
                onClick={() => {
                  setError("");
                  setLoggingOut(true);
                  api("/auth/logout", "POST")
                    .then(() => {
                      setUser(null);
                      navigate("/login");
                    })
                    .catch((e) => setError(e.message))
                    .finally(() => setLoggingOut(false));
                }}
              >
                Đăng xuất
              </button>
            </>
          ) : (
            <Link to="/login">Đăng nhập</Link>
          )}
        </nav>
      </header> : <AccountHeader />}
      {error && <p role="alert">{error}</p>}
      <main>
        {accountScene ? <AccountScene sceneKey={path + (path === "/account/recovery" ? ":" + recoveryStep : "")}>{content}</AccountScene> : content}
      </main>
      {!path.startsWith("/admin") && <Footer className="customer-footer" />}
    </div>
  );
}
function socialError() {
  switch (new URLSearchParams(location.search).get("oauthError")) {
    case "expired": return "Phiên xác thực đã hết hạn hoặc không hợp lệ. Vui lòng thử lại.";
    case "cancelled": return "Bạn đã hủy xác thực. Hãy chọn lại khi sẵn sàng.";
    case "email": return "Không nhận được email hợp lệ. Hãy cho phép chia sẻ email hoặc dùng cách khác.";
    case "exists": return "Email này đã có tài khoản. Hãy dùng cách đăng nhập ban đầu.";
    case "blocked": return "Tài khoản này không thể đăng nhập bằng dịch vụ đã chọn.";
    case "failed": return "Không thể hoàn tất xác thực. Vui lòng thử lại hoặc dùng email và mật khẩu.";
    default: return "";
  }
}
function Auth({
  register,
  onLogin,
  onRegistered,
  notice,
}: {
  register: boolean;
  onLogin: (user: User) => void;
  onRegistered: () => void;
  notice: string;
}) {
  const [error, setError] = useState<ReactNode>(socialError);
  const [busy, setBusy] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [confirmationRevealed, setConfirmationRevealed] = useState(false);
  const [remember, setRemember] = useState(true);
  const [emailNotice, setEmailNotice] = useState("");
  const emailCheck = useRef(0);
  const authForm = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (register) return;
    // Leave no credentials in a login page restored from the browser's back/forward cache.
    const clearLogin = () => {
      authForm.current?.reset();
      setRevealed(false);
    };
    window.addEventListener("pagehide", clearLogin);
    return () => window.removeEventListener("pagehide", clearLogin);
  }, [register]);
  const [width, setWidth] = useState(innerWidth);
  useEffect(() => { const resize = () => setWidth(innerWidth); window.addEventListener("resize", resize); return () => window.removeEventListener("resize", resize); }, []);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  async function checkEmail(input: HTMLInputElement) {
    if (register || !input.value || !input.validity.valid) return;
    const current = ++emailCheck.current;
    try {
      const result = await api<{ message: string | null }>("/auth/account-status", "POST", { email: input.value });
      if (mounted.current && current === emailCheck.current) setEmailNotice(result.message || "");
    } catch {
      // This is an early hint; login still checks account status if this request fails.
    }
  }
  const returnTo = new URLSearchParams(location.search).get("returnTo") || "";
  const productPath = /^\/products\/[a-z0-9-]{1,160}$/.test(returnTo) ? returnTo : "";
  const destination = productPath || (returnTo === "/checkout" ? returnTo : "/");
  const productQuery = destination === "/" ? "" : "?returnTo=" + encodeURIComponent(destination);
  async function connect(provider: "google" | "facebook"): Promise<"handled" | "unavailable"> {
    setBusy(true);
    try {
      const { url } = await api<{ url: string }>("/auth/oauth/" + provider + "/start", "POST", {
        register, remember: !register && remember, returnTo: destination,
      });
      if (mounted.current) window.location.assign(url);
    } catch (e) {
      if (e instanceof ApiError && e.code === "OAUTH_DISABLED") return "unavailable";
      if (mounted.current && e instanceof ApiError && e.code === "FACEBOOK_LOCALHOST" && location.hostname === "127.0.0.1") {
        const page = new URL((register ? "/register" : "/login") + productQuery, location.origin);
        page.hostname = "localhost";
        setError(<><a href={page.href}>Mở Little Gem trên localhost</a> để dùng Facebook. Đăng nhập cùng tài khoản để xem giỏ hàng đã lưu.</>);
      } else if (mounted.current) setError((e as Error).message);
    } finally {
      if (mounted.current) setBusy(false);
    }
    return "handled";
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (register && data.password !== data.confirmPassword) { setError("Mật khẩu xác nhận không khớp."); return; }
    setBusy(true);
    setError("");
    emailCheck.current++;
    setEmailNotice("");
    try {
      if (register) {
        await api("/auth/register", "POST", data);
        if (!mounted.current) return;
        onRegistered();
        navigate("/login" + productQuery);
      } else {
        const user = await api<User>("/auth/login", "POST", { ...data, remember });
        if (!mounted.current) return;
        authForm.current?.reset();
        onLogin(user);
        navigate(productPath || (user.role === "customer" ? (returnTo === "/checkout" ? returnTo : "/") : "/admin"));
      }
    } catch (e) {
      if (mounted.current) setError((e as Error).message);
    } finally {
      if (mounted.current) setBusy(false);
    }
  }
  const scale = 1;
  return <section data-account-ready className="auth-space" style={{ height: width < 768 ? 'auto' : 1030 * scale }}>
    <div className={'live-auth ' + (register ? 'register' : 'login')} style={{ transform: `scale(${scale})` }} data-node-id={register ? '41:924' : '1:4'}>
      <div className="auth-paper"><img className="auth-paper-image" src="/assets/figma/paper.svg" alt="" /><img className="auth-divider" src="/assets/figma/divider.svg" alt="" /><img className="auth-jewel" src={'/assets/figma/bracelet-' + (register ? 'register' : 'login') + '.svg'} alt="" />
      <h1>{register ? 'Đăng ký' : 'Đăng nhập'}</h1>
      <form ref={authForm} onSubmit={submit} key={String(register)} autoComplete={register ? "on" : "off"}
        onInputCapture={event => {
          // Some password managers fill saved credentials even with autocomplete off.
          if (!register && event.target instanceof HTMLInputElement && event.target.name && !event.currentTarget.matches(':focus-within')) {
            event.currentTarget.reset();
          }
        }}>
        {register && <label><span>Họ tên</span><input name="name" required maxLength={200} autoComplete="name" placeholder="Họ tên" /></label>}
        <label><span>Email</span><input type="email" name="email" required maxLength={254} autoComplete={register ? 'username' : 'off'} placeholder="Email" aria-describedby="auth-email-notice" onBlur={event => void checkEmail(event.currentTarget)} onChange={() => { emailCheck.current++; setEmailNotice(""); setError(""); }} /></label>
        <label className="auth-password"><span>Mật khẩu (ít nhất 12 ký tự)</span><input type={revealed ? 'text' : 'password'} name="password" required minLength={12} maxLength={128} autoComplete="new-password" placeholder="Mật khẩu" /><button type="button" aria-label={revealed ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} onClick={() => setRevealed(value => !value)}><img src={'/assets/figma/' + (revealed ? 'eye.svg' : 'eye-off.svg')} alt="" /></button></label>
        {register && <label className="auth-password"><span>Xác nhận mật khẩu</span><input name="confirmPassword" type={confirmationRevealed ? 'text' : 'password'} required minLength={12} maxLength={128} autoComplete="new-password" placeholder="Xác nhận mật khẩu" /><button type="button" aria-label={confirmationRevealed ? 'Ẩn xác nhận mật khẩu' : 'Hiện xác nhận mật khẩu'} onClick={() => setConfirmationRevealed(value => !value)}><img src={'/assets/figma/' + (confirmationRevealed ? 'eye.svg' : 'eye-off.svg')} alt="" /></button></label>}
        {!register && <><button type="button" className="auth-forgot" onClick={() => navigate('/account/recovery')}>Quên mật khẩu?</button><label className="remember"><input type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)} />Ghi nhớ đăng nhập</label></>}
        <button className="auth-submit" disabled={busy} aria-label={register ? 'Đăng ký' : 'Đăng nhập'}>{busy ? 'Đang xử lý…' : (register ? 'Đăng ký' : 'Đăng nhập')}</button>
      </form>
      <div className="auth-social">
        <p>Hoặc {register ? 'đăng ký' : 'đăng nhập'} bằng</p>
        <SocialIcons register={register} busy={busy} connect={connect} />
      </div>
      <p className="auth-switch">{register ? 'Đã có tài khoản? ' : 'Chưa có tài khoản? '}<Link to={(register ? '/login' : '/register') + productQuery}>{register ? 'Đăng nhập' : 'Đăng ký'}</Link></p>
      <div className="auth-message"><p id="auth-email-notice" role="alert">{error || emailNotice}</p><p role="status">{notice || (!register && productPath && "Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.")}</p></div>
      </div><img className="auth-roller left" src="/assets/figma/roller-left.svg" alt="" /><img className="auth-roller right" src="/assets/figma/roller-right.svg" alt="" />
    </div>
  </section>;
}

function CartQuantity({ quantity, maximum, disabled, onCommit }: {
  quantity: number; maximum: number; disabled: boolean; onCommit: (quantity: number) => void;
}) {
  const [draft, setDraft] = useState(String(quantity));
  useEffect(() => setDraft(String(quantity)), [quantity]);
  return <label><span className="quantity-label">Số lượng</span>
    <input type="number" min={1} max={maximum} step={1} disabled={disabled} value={draft}
      onChange={event => setDraft(event.target.value)}
      onBlur={() => { onCommit(Number(draft)); setDraft(String(quantity)); }}
      onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); event.currentTarget.blur(); } }} />
  </label>;
}
type PendingCheckout = { key: string; payload: string; customerId: string };
function Cart({ user, checkout }: { user: User | null; checkout: boolean }) {
  const pendingKey = "lg-checkout:" + user?.id;
  const [products, setProducts] = useState<any[]>([]);
  const [regions, setRegions] = useState<any[]>([]);
  const draftKey = 'lg-delivery-' + (user?.id || 'guest');
  const [draft] = useState(() => {
    try {
      const value = JSON.parse(sessionStorage.getItem(draftKey) || 'null');
      if (value && typeof value.regionId === 'string' && value.delivery && typeof value.delivery === 'object' && !Array.isArray(value.delivery) && Object.values(value.delivery).every(item => typeof item === 'string')) return value as { regionId: string; delivery: Record<string, string> };
    } catch { /* The form remains usable when draft storage is unavailable. */ }
    return { regionId: '', delivery: {} as Record<string, string> };
  });
  const [regionId, setRegionId] = useState(draft.regionId);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const { items, loaded: cartLoaded, error: cartError } = useCart(user?.id, attempt, checkout);
  const [delivery, setDelivery] = useState<Record<string, string>>(draft.delivery);
  const [profile, setProfile] = useState<CustomerProfile>();
  const [profileError, setProfileError] = useState("");
  const [payment, setPayment] = useState("cod");
  const [selectedIds, setSelectedIds] = useState<string[]>(() => checkout ? readSelection(user?.id) : []);
  useEffect(() => {
    if (!checkout && user) {
      try { sessionStorage.removeItem(selectionKey(user.id)); } catch { /* Selection starts empty. */ }
    }
  }, [checkout, user?.id]);
  useEffect(() => {
    if (!checkout || !user) return;
    let active = true;
    api<CustomerProfile>("/account/profile").then(profile => {
      if (!active) return;
      if (profile.id !== user.id) throw new Error("Tài khoản đã thay đổi. Hãy tải lại trang.");
      setProfile(profile);
      const address = profile.addresses.find(address => address.isDefault);
      setDelivery(current => ({ recipient: profile.name, phone: profile.phone || "", ...(address ? { recipient: address.recipient, phone: address.phone, address: address.address, ward: address.ward } : {}), ...current }));
      if (address?.regionId && !Object.keys(draft.delivery).length) setRegionId(current => current || String(address.regionId));
    }).catch(error => { if (active) setProfileError(error.message); });
    return () => { active = false; };
  }, [checkout, user?.id]);
  useEffect(() => {
    if (checkout && user) {
      try { sessionStorage.setItem(draftKey, JSON.stringify({ delivery, regionId })); } catch { /* Draft saving is optional; order intent storage is checked before submission. */ }
    }
  }, [checkout, user?.id, delivery, regionId, draftKey]);
  function toggle(id: string) {
    if (!user) return;
    const next = selectedIds.includes(id) ? selectedIds.filter(value => value !== id) : [...selectedIds, id];
    try {
      sessionStorage.setItem(selectionKey(user.id), JSON.stringify(next));
      setSelectedIds(next);
      setError("");
    } catch { setError("Không thể lưu lựa chọn sản phẩm."); }
  }
  const [pending, setPending] = useState<PendingCheckout | null>(null);
  const [pendingError, setPendingError] = useState("");
  const submitting = useRef(false);
  useEffect(() => {
    if (!checkout || !user) return;
    try {
      const saved = JSON.parse(sessionStorage.getItem(pendingKey) || "null");
      if (saved && (saved.customerId !== user.id || typeof saved.payload !== "string" || typeof saved.key !== "string" || !/^[a-f0-9-]{36}$/i.test(saved.key))) throw new Error();
      if (saved) JSON.parse(saved.payload);
      setPending(saved);
    } catch {
      setPendingError("Không thể khôi phục yêu cầu đặt hàng. Hãy kiểm tra đơn hàng của bạn trước khi đặt lại.");
    }
  }, [checkout, pendingKey, user?.id]);
  useEffect(() => {
    if (!user || !cartLoaded || cartError) return;
    const remaining = selectedIds.filter(id => items.some(item => item.productId === id));
    if (remaining.length === selectedIds.length) return;
    setSelectedIds(remaining);
    try { sessionStorage.setItem(selectionKey(user.id), JSON.stringify(remaining)); }
    catch { setError("Không thể lưu lựa chọn sản phẩm."); }
  }, [items, selectedIds, cartLoaded, cartError, user?.id]);
  useEffect(() => {
    let active = true;
    setLoaded(false);
    setLoadError("");
    Promise.all([api<any[]>("/products"), checkout ? api<any[]>("/shipping-regions") : Promise.resolve([])])
      .then(([p, r]) => {
        if (!active) return;
        setProducts(p);
        setRegions(r);
        setLoaded(true);
      })
      .catch(error => { if (active) setLoadError(error.message); });
    return () => { active = false; };
  }, [checkout, attempt]);
  const lines = items.map((item) => ({
    ...item,
    product: products.find((p) => p.id === item.productId),
  }));
  const selected = lines.filter(line => selectedIds.includes(line.productId));
  const invalid = selected.some(
    (i) => !i.product || i.quantity > i.product.stockQuantity,
  );
  const subtotal = selected.reduce(
    (sum, i) => sum + (i.product?.salePrice || 0) * i.quantity,
    0,
  );
  const region = regions.find((r) => r.id === Number(regionId));
  const total = subtotal + (region?.fee || 0);
  async function change(id: string, value: number, remove = false) {
    const item = items.find(item => item.productId === id);
    if (!user || busy || !item || item.quantity === value) return;
    setError("");
    const stock = products.find(product => product.id === id)?.stockQuantity || 0;
    if (!remove && (!Number.isInteger(value) || value < 1 || value > 999)) {
      setError("Số lượng phải là số nguyên từ 1 đến 999."); return;
    }
    if (!remove && value > stock) { setError(`Chỉ còn ${stock} sản phẩm.`); return; }
    setBusy(true);
    try {
      await setCartQuantity(user.id, item, value);
    } catch (error) {
      setError((error as Error).message);
      setAttempt(value => value + 1);
    } finally { setBusy(false); }
  }
  async function sendOrder(intent: PendingCheckout) {
    if (submitting.current || !user || intent.customerId !== user.id) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      const body = JSON.parse(intent.payload);
      const order = await api("/orders", "POST", { ...body, requestKey: intent.key, customerId: user.id });
      // The server removes selected lines in the same transaction as the order.
      notifyCartChange();
      try {
        sessionStorage.removeItem(pendingKey);
        sessionStorage.removeItem(draftKey);
        sessionStorage.removeItem(selectionKey(user.id));
      } catch { /* Order already accepted. */ }
      navigate("/order-confirmation?order=" + order.id);
    } catch (error) {
      const failure = error as Error;
      setError(failure.message);
      // Only discard a key when the server definitively rejected it before creating an order.
      if (error instanceof ApiError && (error.status === 400 || error.code === "CHECKOUT_CHANGED" || error.code === "ACCOUNT_CHANGED")) {
        try {
          sessionStorage.removeItem(pendingKey);
          setPending(null);
          if (error.code === "CHECKOUT_CHANGED") setAttempt(value => value + 1);
        } catch { setPendingError("Không thể cập nhật yêu cầu đã lưu. Hãy kiểm tra đơn hàng trước khi đặt lại."); }
      }
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  async function place(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting.current || pending || pendingError || !user || invalid || !selected.length || !region || payment !== "cod") return;
    const form = Object.fromEntries(new FormData(e.currentTarget));
    const intent: PendingCheckout = {
      key: crypto.randomUUID(), customerId: user.id,
      payload: JSON.stringify({ ...form, items: selected.map(({ productId, quantity }) => ({ productId, quantity })), regionId: Number(regionId), expectedTotal: total, paymentMethod: "cod", deliveryMethod: "standard" }),
    };
    try {
      sessionStorage.setItem(pendingKey, JSON.stringify(intent));
    } catch {
      setError("Không thể lưu yêu cầu đặt hàng. Hãy cho phép lưu dữ liệu trình duyệt rồi thử lại.");
      return;
    }
    setPending(intent);
    await sendOrder(intent);
  }
  const count = selected.reduce((sum, line) => sum + line.quantity, 0);
  const original = selected.reduce((sum, line) => sum + (line.product?.originalPrice || line.product?.salePrice || 0) * line.quantity, 0);
  const field = (name: string, label: string, options: Record<string, any> = {}) => <label>{label}<input name={name} value={delivery[name] ?? (name === 'recipient' ? user?.name || '' : '')} onChange={event => setDelivery(current => ({ ...current, [name]: event.target.value }))} {...options} /></label>;
  const summary = <aside className="order-summary">
    <h2>{checkout ? 'Sản phẩm của bạn' : 'Tóm tắt đơn hàng'}</h2><p className="eyebrow">{count} sản phẩm</p>
    {checkout && <div className="summary-products">{selected.map(line => <div className="summary-product" key={line.productId}>
      {line.product && <img src={line.product.cardPic} alt={line.product.name} />}<div><small>{categoryName(line.product?.category)}</small><h3>{line.product?.name || 'Sản phẩm không còn bán'}</h3><p>{line.product?.material}</p>
        {line.product?.menh && <p className="product-element"><ElementDot product={line.product} />{line.product.menh.label}</p>}
        <p>Số lượng: {line.quantity}</p></div><span>{formatMoney((line.product?.salePrice || 0) * line.quantity)}</span>
    </div>)}</div>}
    <dl><div><dt>Tạm tính</dt><dd>{formatMoney(checkout ? subtotal : original)}</dd></div>{!checkout && <div className="savings"><dt>Tiết kiệm</dt><dd>−{formatMoney(original - subtotal)}</dd></div>}<div><dt>Phí giao hàng</dt><dd>{checkout ? region ? formatMoney(region.fee) : 'Chọn khu vực để tính phí' : 'Khi đặt hàng'}</dd></div></dl>
    <div className="summary-total"><span>Tổng cộng</span><strong>{formatMoney(checkout ? total : subtotal)}</strong></div>
    {checkout ? <><button className="customer-button" form="checkout-form" disabled={busy || invalid || !region || !selected.length || payment !== 'cod' || !user || !!pending || !!pendingError} aria-label="Xác nhận đặt hàng COD">{busy ? 'Đang đặt hàng…' : 'Xác nhận đặt hàng'}</button><Link to="/cart">Quay lại giỏ hàng</Link></> : invalid ? <p role="alert">Hãy sửa số lượng hoặc bỏ sản phẩm không còn hàng trước khi đặt hàng.</p> : busy ? <p role="status">Đang cập nhật giỏ hàng…</p> : selected.length ? <Link to="/checkout">Tiến hành đặt hàng</Link> : <p>Chọn ít nhất một sản phẩm để đặt hàng.</p>}
    <p className="summary-note">{checkout ? 'Kiểm tra thông tin và tổng tiền trước khi xác nhận.' : 'Phí giao hàng được tính khi đặt hàng.'}</p>
  </aside>;
  return <section className={checkout ? 'checkout-page' : 'cart-page'} data-node-id={checkout ? '2038:948' : '2028:616'}>
    {!checkout && <div className="continue-shopping"><Link to="/">Tiếp tục mua sắm</Link></div>}
    <h1>{checkout ? 'Hoàn tất đơn hàng.' : 'Giỏ hàng của bạn'}</h1>
    <p role="alert">{error}</p>
    {checkout && pendingError && <p role="alert">{pendingError} <Link to="/orders">Xem đơn hàng</Link></p>}
    {checkout && pending ? <div className="notice"><p>Có yêu cầu đặt hàng đang chờ xác nhận kết quả. Kiểm tra lại yêu cầu này trước khi đặt đơn mới.</p>
      {user && pending.customerId === user.id ? <button disabled={busy || !!pendingError} onClick={() => sendOrder(pending)}>{busy ? 'Đang kiểm tra…' : 'Kiểm tra lại đơn vừa gửi'}</button> : <Link to="/login">Đăng nhập</Link>}<p><Link to="/orders">Xem đơn hàng của tôi</Link></p></div>
    : loadError || cartError ? <div><p role="alert">{loadError || cartError}</p><button onClick={() => setAttempt(value => value + 1)}>Tải lại giỏ hàng</button></div>
    : !loaded || !cartLoaded ? <p role="status">Đang tải giỏ hàng…</p>
    : !items.length ? <p>Giỏ hàng trống. <Link to="/">Xem sản phẩm</Link></p>
    : !checkout ? <div className="cart-layout"><div className="cart-lines"><div className="cart-caption"><span>SẢN PHẨM ĐÃ CHỌN</span><span>{count} sản phẩm</span></div>{lines.map(line => <article className="cart-line" key={line.productId}>
      {line.product && <img className="cart-image" src={line.product.cardPic} alt={line.product.name} />}
      <div className="cart-product"><small>{categoryName(line.product?.category)}</small><h2>{line.product?.name || 'Sản phẩm không còn bán'}</h2><p>{line.product?.material}</p>
        {line.product?.menh && <p className="product-element"><ElementDot product={line.product} />{line.product.menh.label}</p>}
        <p className="cart-price">{line.product && formatMoney(line.product.salePrice)} {line.product?.originalPrice && <del>{formatMoney(line.product.originalPrice)}</del>}</p>
        <div className="quantity-control"><button type="button" aria-label={'Giảm số lượng ' + line.product?.name} disabled={busy || line.quantity <= 1} onClick={() => change(line.productId, line.quantity - 1)}>−</button><CartQuantity quantity={line.quantity} maximum={Math.min(999, line.product?.stockQuantity || 0)} disabled={!line.product?.stockQuantity || busy} onCommit={value => change(line.productId, value)} /><button type="button" aria-label={'Tăng số lượng ' + line.product?.name} disabled={busy || line.quantity >= Math.min(999, line.product?.stockQuantity || 0)} onClick={() => change(line.productId, line.quantity + 1)}>+</button></div>
        <button className="remove-item" disabled={busy} onClick={() => change(line.productId, 0, true)}>Bỏ khỏi giỏ</button>
        {line.product && line.quantity > line.product.stockQuantity && <p role="alert">Chỉ còn {line.product.stockQuantity} sản phẩm.</p>}
      </div><input className="cart-select" type="checkbox" aria-label={'Chọn ' + (line.product?.name || 'sản phẩm')} checked={selectedIds.includes(line.productId)} onChange={() => toggle(line.productId)} />
    </article>)}</div>{summary}</div>
    : !selected.length ? <p>Chưa chọn sản phẩm. <Link to="/cart">Quay lại giỏ hàng</Link></p>
    : <div className="checkout-layout"><form id="checkout-form" onSubmit={place}>
      {!user ? <p><Link to="/login?returnTo=/checkout">Đăng nhập để đặt hàng</Link></p> : <>
      <fieldset disabled={busy || !!pendingError}><legend><span>01</span> Thông tin khách hàng</legend><p>Kiểm tra thông tin nhận hàng trước khi xác nhận.</p>
      {user.role === "customer" && profile && (!profile.phone || !profile.addresses.length) &&
        <p>Sau khi đặt hàng thành công, hệ thống sẽ bổ sung thông tin còn thiếu vào hồ sơ của bạn{!profile.phone && !profile.addresses.length ? " gồm số điện thoại và địa chỉ giao hàng mặc định" : !profile.phone ? " (số điện thoại)" : " (địa chỉ giao hàng mặc định)"}.</p>}
      {profileError && <p role="alert">Không tải được địa chỉ đã lưu. Bạn có thể nhập bên dưới. {profileError}</p>}
      {!!profile?.addresses.length && <label className="saved-address-picker">Địa chỉ đã lưu<select aria-label="Địa chỉ đã lưu" value={profile.addresses.find(address => address.address === delivery.address && address.ward === delivery.ward && address.recipient === delivery.recipient && address.phone === delivery.phone && String(address.regionId) === regionId)?.id || ''} onChange={event => { const address = profile.addresses.find(address => address.id === event.target.value); if (address) { setDelivery(current => ({ ...current, recipient: address.recipient, phone: address.phone, address: address.address, ward: address.ward })); setRegionId(address.regionId ? String(address.regionId) : ''); } else { setDelivery(current => ({ ...current, address: '', ward: '' })); setRegionId(''); } }}><option value="">Nhập địa chỉ khác</option>{profile.addresses.map(address => <option key={address.id} value={address.id}>{address.address}, {address.ward}, {address.region}</option>)}</select></label>}
      <div className="field-pair">{field('recipient', 'Người nhận', { required: true, maxLength: 200, autoComplete: 'name' })}{field('phone', 'Số điện thoại', { type: 'tel', required: true, pattern: '(0|\\+84)[0-9]{9,10}', autoComplete: 'tel' })}</div>
      {field('address', 'Số nhà, đường và địa chỉ chi tiết', { required: true, minLength: 5, maxLength: 300, autoComplete: 'street-address' })}
      <div className="field-pair"><label>Khu vực giao hàng<select aria-label="Khu vực giao hàng" required value={regionId} onChange={event => setRegionId(event.target.value)}><option value="">Chọn khu vực</option>{regions.map(region => <option key={region.id} value={region.id}>{region.name} — {formatMoney(region.fee)}</option>)}</select></label>{field('ward', 'Phường/xã', { required: true, maxLength: 100 })}</div>
      {!regions.length && <p role="alert">Chưa có khu vực được cấu hình. Hiện chưa thể đặt hàng.</p>}
      <label>Ghi chú<textarea name="note" value={delivery.note || ''} onChange={event => setDelivery(current => ({ ...current, note: event.target.value }))} maxLength={2000} /></label>
      </fieldset>
      <fieldset><legend><span>02</span> Phương thức giao hàng</legend><p>Lựa chọn phương thức giao hàng phù hợp.</p><div className="method-options"><label className="method-option selected"><input type="radio" name="deliveryMethod" value="standard" checked readOnly /><span>Giao hàng tiêu chuẩn<small>Áp dụng toàn quốc</small></span><span>{region ? formatMoney(region.fee) : 'Theo khu vực'}</span></label><label className="method-option unavailable"><input type="radio" name="deliveryMethod" value="express" disabled /><span>Giao hàng nhanh<small>Chưa khả dụng</small></span></label></div></fieldset>
      <fieldset><legend><span>03</span> Phương thức thanh toán</legend><div className="method-options"><label className="method-option unavailable"><input type="radio" name="paymentMethod" value="online" disabled /><span>Thẻ/PayPal<small>Visa, Mastercard, PayPal · Chưa khả dụng</small></span></label><label className="method-option selected"><input type="radio" name="paymentMethod" value="cod" checked={payment === 'cod'} onChange={() => setPayment('cod')} /><span>Thanh toán khi nhận hàng<small>Trả tiền khi nhận sản phẩm</small></span></label></div><p className="method-help"><Link to="/payment">Xem phương thức thanh toán trực tuyến</Link></p></fieldset>
      </>}
    </form>{summary}</div>}
  </section>;
}

function Profile({ user }: { user: User | null }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!user) return <div data-account-ready><Link to="/login">Đăng nhập để tiếp tục</Link></div>;
  return (
    <section data-account-ready className="auth-space"><div className="live-auth recovery password-change"><div className="auth-paper">
      <h1>Đổi mật khẩu</h1>

      <div className="recovery-back"><Link to="/account/profile"><img src="/assets/figma/return.svg" alt="Quay lại hồ sơ" /></Link></div>
      <form
        className="password-change-form"
        onSubmit={async (e) => {
          e.preventDefault();
          const body = Object.fromEntries(new FormData(e.currentTarget));
          if (body.newPassword !== body.confirmPassword) { setError("Mật khẩu xác nhận không khớp."); return; }
          setError("");
          setBusy(true);
          try {
            await api("/auth/password", "POST", { currentPassword: body.currentPassword, newPassword: body.newPassword });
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
        <label>
          Xác nhận mật khẩu mới
          <input name="confirmPassword" type="password" required minLength={12} maxLength={128} autoComplete="new-password" />
        </label>
        <p>Sau khi đổi mật khẩu, bạn cần đăng nhập lại trên các thiết bị.</p>
        <button className="auth-submit" disabled={busy}>Đổi mật khẩu</button>
      </form>
      <p className="recovery-notice" role="alert">{error}</p>
    </div></div></section>
  );
}
