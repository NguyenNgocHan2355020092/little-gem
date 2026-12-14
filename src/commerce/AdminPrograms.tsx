import { useEffect, useState, type FormEvent } from 'react';
import { api } from './api';

type ProductOption = { id: string; code: string; name: string; status: string; currency: string; slug: string };
type Program = {
  id?: string; version?: string; bannerUrl: string; productId: string; sortOrder: number; active: boolean;
};
type SavedProgram = Required<Program>;
const path = '/admin/special-programs';
const available = (product: ProductOption) => product.status === 'active' && product.currency === 'VND';

export function AdminPrograms() {
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [rows, setRows] = useState<SavedProgram[]>([]);
  const [edit, setEdit] = useState<Program | null>(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const selected = products.find(p => p.id === edit?.productId);

  async function load() {
    setBusy('Đang tải chương trình…');
    setError('');
    try {
      const [programs, options] = await Promise.all([api<SavedProgram[]>(path), api<ProductOption[]>('/admin/products')]);
      setRows(programs);
      setProducts(options);
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(''); }
  }
  useEffect(() => { void load(); }, []);

  function open(program: Program | null) {
    setEdit(program);
    setError('');
    setNotice('');
  }

  async function upload(file: File) {
    if (!edit) return;
    setBusy('Đang tải ảnh…');
    setError('');
    try {
      const data = new FormData();
      data.set('image', file);
      const { url } = await api<{ url: string }>('/admin/images', 'POST', data);
      setEdit({ ...edit, bannerUrl: url });
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(''); }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!edit || busy) return;
    setBusy('Đang lưu…');
    setError('');
    try {
      await api(edit.id ? path + '/' + edit.id : path, edit.id ? 'PUT' : 'POST', edit);
      setEdit(null);
      setNotice('Đã lưu banner.');
      await load();
    } catch (e) { setError((e as Error).message); setBusy(''); }
  }

  async function removeBanner(row: SavedProgram, label: string) {
    if (busy || !confirm(`Xóa banner ở vị trí ${row.sortOrder} (${label})?\nSản phẩm liên kết vẫn được giữ. Bạn không thể hoàn tác trên trang quản trị.`)) return;
    setBusy('Đang xóa banner…');
    setError('');
    setNotice('');
    try {
      await api(path + '/' + row.id, 'DELETE', { version: row.version });
      setRows(current => current.filter(item => item.id !== row.id));
      setNotice(`Đã xóa banner ở vị trí ${row.sortOrder}.`);
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(''); }
  }

  return <section>
    <h2>Chương trình đặc biệt</h2>
    {error && <p role="alert">{error}</p>}
    {(busy || notice) && <p role="status">{busy || notice}</p>}
    {edit ? <form onSubmit={save}>
      <fieldset disabled={!!busy}>
        <legend>{edit.id ? 'Sửa banner' : 'Thêm banner'}</legend>
        <label>Sản phẩm quảng bá
          <select required value={edit.productId} onChange={e => setEdit({ ...edit, productId: e.target.value })}>
            <option value="">Chọn mã sản phẩm</option>
            {products.filter(p => available(p) || p.id === edit.productId).map(p =>
              <option key={p.id} value={p.id}>{p.code} — {p.name}{available(p) ? '' : ' (ngừng hiển thị)'}</option>)}
          </select>
        </label>
        {selected && available(selected) && <a href={'/products/' + selected.slug} target="_blank" rel="noreferrer">Xem trang sản phẩm</a>}
        <label>Ảnh banner (PNG, JPEG hoặc WebP, gợi ý 1728 × 786 px)
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void upload(file);
          }} />
        </label>
        {edit.bannerUrl && <img className="program-preview" src={edit.bannerUrl} alt="Xem trước banner" />}
        <label>Thứ tự hiển thị
          <input type="number" required min="0" max="2147483647" value={edit.sortOrder}
            onChange={e => setEdit({ ...edit, sortOrder: Number(e.target.value) })} />
        </label>
        <label className="check"><input type="checkbox" checked={edit.active}
          onChange={e => setEdit({ ...edit, active: e.target.checked })} />Hiện trên trang chủ</label>
        <div className="actions">
          <button disabled={!edit.bannerUrl}>Lưu banner</button>
          <button type="button" className="secondary" onClick={() => open(null)}>Hủy</button>
        </div>
      </fieldset>
    </form> : <>
      <div className="actions">
        <button disabled={!!busy} onClick={() => open({ bannerUrl: '', productId: '', sortOrder: (rows.at(-1)?.sortOrder ?? 0) + 1, active: true })}>Thêm banner</button>
        <button className="secondary" disabled={!!busy} onClick={() => { setNotice(''); void load(); }}>Tải lại</button>
      </div>
      {!busy && !error && !rows.length && <p>Chưa có banner trang chủ.</p>}
      <div className="cards">{rows.map(row => {
        const product = products.find(p => p.id === row.productId);
        const label = product ? `${product.code} — ${product.name}` : `Sản phẩm đã xóa (#${row.productId})`;
        return <article key={row.id}>
          <img className="program-preview" src={row.bannerUrl} alt={label} />
          <h3>{label}</h3>
          <p>Vị trí {row.sortOrder} · {!row.active ? 'Đã ẩn' : product && available(product) ? 'Đang hiện' : 'Sản phẩm không hiển thị'}</p>
          <div className="catalog-actions">
            <button disabled={!!busy} onClick={() => open(product ? row : { ...row, productId: '' })}>Sửa banner</button>
            <button className="danger" disabled={!!busy} onClick={() => removeBanner(row, label)}>Xóa banner</button>
          </div>
        </article>;
      })}</div>
    </>}
  </section>;
}
