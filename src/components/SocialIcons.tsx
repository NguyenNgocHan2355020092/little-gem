import { useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import './social-icons.css';

type Connect = (provider: 'google' | 'facebook') => Promise<'handled' | 'unavailable'>;
type Props = { register?: boolean; left?: number; top?: number; connect?: Connect; busy?: boolean };

export function SocialIcons({ register, left, top, connect, busy }: Props) {
  const action = register ? 'Đăng ký' : 'Đăng nhập';
  return (
    <div className="social-icons" style={left == null ? undefined : { position: 'absolute', left, top }}>
      {(['Google', 'Facebook', 'Apple'] as const).map(provider => (
        <SocialButton key={provider} provider={provider} label={`${action} bằng ${provider}`}
          disabled={busy} connect={provider === 'Apple' ? undefined : connect} />
      ))}
    </div>
  );
}

function SocialButton({ provider, label, connect, disabled }: {
  provider: string; label: string; connect?: Connect; disabled?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <>
      <button type="button" className="social-icon" aria-label={label} aria-disabled={disabled}
        aria-haspopup={connect ? undefined : 'dialog'}
        onClick={async () => {
          if (disabled) return;
          if (connect && await connect(provider === 'Google' ? 'google' : 'facebook') === 'handled') return;
          dialog.current?.showModal();
        }}>
        <img src={`/assets/figma/${provider.toLowerCase()}.svg`} alt="" />
      </button>
      {createPortal(
        <dialog className="social-notice" ref={dialog}
          aria-labelledby={titleId} aria-describedby={titleId + '-hint'}>
          <p id={titleId}><strong>{label} chưa khả dụng.</strong></p>
          <p id={titleId + '-hint'}>Vui lòng dùng email và mật khẩu để tiếp tục.</p>
          <form method="dialog"><button type="submit">Đóng</button></form>
        </dialog>,
        document.body
      )}
    </>
  );
}
