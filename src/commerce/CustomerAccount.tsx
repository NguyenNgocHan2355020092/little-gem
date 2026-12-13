import { useEffect, useState, type FormEvent, type MouseEvent } from 'react';
import Profile from '../account/Profile';
import ChangeInfo from '../account/ChangeInfo';
import AddAddress from '../account/AddAddress';
import { api, type CustomerProfile, type ShippingRegion, type User } from './api';
import { navigate } from '../page2/navigation';
import '../account/account.css';
import './customer.css';

export function CustomerAccount({ user, path, onUpdated }: { user: User; path: string; onUpdated: (user: User) => void }) {
  const [profile, setProfile] = useState<CustomerProfile>();
  const [regions, setRegions] = useState<ShippingRegion[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [width, setWidth] = useState(innerWidth);
  useEffect(() => { const resize = () => setWidth(innerWidth); window.addEventListener('resize', resize); return () => window.removeEventListener('resize', resize); }, []);
  useEffect(() => {
    let active = true; setError(''); setProfile(undefined);
    Promise.all([api<CustomerProfile>('/account/profile'), path === '/account/address' ? api<ShippingRegion[]>('/shipping-regions') : Promise.resolve([])])
      .then(([profile, regions]) => { if (active) { setProfile(profile); setRegions(regions); } })
      .catch(error => { if (active) setError(error.message); });
    return () => { active = false; };
  }, [path, user.id, attempt]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true); setError('');
    try {
      if (path === '/account/address') await api('/account/addresses', 'POST', { ...body, regionId: Number(body.regionId), isDefault: body.isDefault === 'true' });
      else { await api('/account/profile', 'PATCH', body); onUpdated({ ...user, name: String(body.name), email: String(body.email) }); }
      navigate('/account/profile');
    } catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }
  async function avatar(file: File) {
    if (file.size > 5 * 1024 * 1024) { setError('Ảnh đại diện tối đa 5 MB.'); return; }
    const body = new FormData(); body.set('image', file); setBusy(true); setError('');
    try { const result = await api<{ url: string }>('/account/avatar', 'POST', body); setProfile(current => current && { ...current, avatarUrl: result.url }); window.dispatchEvent(new Event("accountchange")); }
    catch (error) { setError((error as Error).message); } finally { setBusy(false); }
  }
  async function click(event: MouseEvent) {
    const target = event.target as HTMLElement;
    const address = target.closest<HTMLElement>('[data-default-address]')?.dataset.defaultAddress;
    if (address && !busy) {
      setBusy(true); setError('');
      try { await api('/account/addresses/' + address + '/default', 'PATCH'); setAttempt(value => value + 1); }
      catch (error) { setError((error as Error).message); } finally { setBusy(false); }
    }
    const link = target.closest<HTMLAnchorElement>('a[href]');
    if (link && !event.ctrlKey && !event.metaKey) { event.preventDefault(); if (!busy) navigate(link.getAttribute('href')!); }
  }
  const scale = 1;
  return <section data-account-ready={profile || error ? true : undefined} className="customer-account">
    <div className="account-message" role="alert">{error}{error && !profile && <button onClick={() => setAttempt(value => value + 1)}>Thử lại</button>}</div>
    {!profile ? !error && <p role="status">Đang tải hồ sơ…</p> : <div className="live-account-space" style={{ height: width < 768 ? 'auto' : 1030 * scale }}>
      <form className="account-design live-account" style={{ transform: `scale(${scale})` }} onSubmit={submit} onClick={click} aria-busy={busy}>
        {path === '/account/edit' ? <ChangeInfo profile={profile} busy={busy} onAvatar={avatar} /> : path === '/account/address' ? <AddAddress profile={profile} regions={regions} busy={busy} /> : <Profile profile={profile} busy={busy} onLogout={async () => {
          setBusy(true); setError('');
          try { await api('/auth/logout', 'POST'); window.dispatchEvent(new Event('accountchange')); navigate('/login'); }
          catch (error) { setError((error as Error).message); } finally { setBusy(false); }
        }} />}
      </form>
    </div>}
  </section>;
}
