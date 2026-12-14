import { api } from './api';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { navigate } from '../page2/navigation';
import { PasscodeInput } from '../components/PasscodeInput';

const frames = ['41:2044', '48:3203', '48:3318', '48:3422'];
const names = ['mail', 'code', 'newpass', 'done'];
const titles = ['Khôi phục mật khẩu', 'Vui lòng nhập mã xác nhận', 'Tạo mật khẩu mới', 'Đổi mật khẩu thành công!'];
export function PasswordRecovery({ step, onStep }: { step: number; onStep: (step: number) => void }) {
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [confirmationRevealed, setConfirmationRevealed] = useState(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    setBusy(true); setMessage('');
    try {
      if (step === 1 && !/^\d{6}$/.test(code)) throw new Error('Vui lòng nhập đủ 6 chữ số.');
      if (step === 2 && data.get('password') !== data.get('confirm')) throw new Error('Mật khẩu xác nhận không khớp.');
      await api('/auth/demo-recovery', 'POST', {
        identifier,
        ...(step >= 1 ? { code } : {}),
        ...(step === 2 ? { password: data.get('password') } : {}),
      });
      if (mounted.current) onStep(step + 1);
    } catch (error) { if (mounted.current) setMessage((error as Error).message); }
    finally { if (mounted.current) setBusy(false); }
  }
  function back() {
    setMessage('');
    if (step === 0) navigate('/login');
    else { setCode(''); onStep(0); }
  }
  return <section data-account-ready className="auth-space">
    <div className={'live-auth recovery recovery-' + names[step]} data-node-id={frames[step]}>
      <div className="auth-paper">
        {step < 3 && <button className="recovery-back" onClick={back} aria-label={step === 0 ? 'Quay lại đăng nhập' : 'Quay lại nhập email'}><img src="/assets/figma/return.svg" alt="" /></button>}
        <h1>{titles[step]}</h1>
        {step === 1 && <p className="recovery-code-copy">Nhập mã xác nhận để tiếp tục đặt lại mật khẩu.</p>}
        <form onSubmit={submit} key={step}>
          {step === 0 && <label><span>Email/số điện thoại</span><input aria-label="Email/số điện thoại" placeholder="Email/số điện thoại" required value={identifier} onChange={e => setIdentifier(e.target.value)} /></label>}
          {step === 1 && <PasscodeInput value={code} onChange={value => { setCode(value); setMessage(''); }} />}
          {step === 2 && <>
            <label className="auth-password"><span>Mật khẩu mới</span><input aria-label="Mật khẩu mới" name="password" type={revealed ? 'text' : 'password'} placeholder="Mật khẩu mới" required minLength={12} maxLength={128} autoComplete="new-password" /><button type="button" aria-label={revealed ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'} onClick={() => setRevealed(value => !value)}><img src={'/assets/figma/' + (revealed ? 'eye.svg' : 'eye-off.svg')} alt="" /></button></label>
            <label className="auth-password"><span>Xác nhận mật khẩu</span><input aria-label="Xác nhận mật khẩu" name="confirm" type={confirmationRevealed ? 'text' : 'password'} placeholder="Xác nhận mật khẩu" required minLength={12} maxLength={128} autoComplete="new-password" /><button type="button" aria-label={confirmationRevealed ? 'Ẩn xác nhận mật khẩu' : 'Hiện xác nhận mật khẩu'} onClick={() => setConfirmationRevealed(value => !value)}><img src={'/assets/figma/' + (confirmationRevealed ? 'eye.svg' : 'eye-off.svg')} alt="" /></button></label>
          </>}
          {step < 3 ? <button className="auth-submit" disabled={busy}>{busy ? 'Đang xử lý…' : step === 2 ? 'Đổi mật khẩu' : 'Tiếp tục'}</button> : <button type="button" className="auth-submit" onClick={() => navigate('/login')}>Đăng nhập</button>}
        </form>
        <p className="recovery-notice" role="status">{message}</p>
      </div>
    </div>
  </section>;
}
