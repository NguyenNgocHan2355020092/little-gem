import { useRef, type CSSProperties } from 'react';
import '../styles/passcode.css';

// Centers follow the six original strokes in passcode.svg (their gaps are unequal).
const positions = [0, 49.0273, 99.0273, 148.027, 195.027, 242.027];
export function PasscodeInput({ value, onChange, style }: { value: string; onChange: (value: string) => void; style?: CSSProperties }) {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  function focus(index: number) { inputs.current[index]?.focus(); inputs.current[index]?.select(); }
  function insert(index: number, text: string) {
    const digits = text.replace(/\D/g, '').slice(0, 6 - index);
    const next = value.padEnd(6, ' ').split('');
    if (!text) next[index] = ' ';
    else if (!digits) return;
    else [...digits].forEach((digit, offset) => { next[index + offset] = digit; });
    onChange(next.join('').trimEnd());
    if (digits) focus(Math.min(index + digits.length, 5));
  }
  return <div className="passcode-entry" role="group" aria-label="Mã xác nhận" style={style}>
    <img src="/assets/figma/passcode.svg" alt="" />
    {positions.map((left, index) => <input key={index} ref={node => { inputs.current[index] = node; }}
      aria-label={`Chữ số ${index + 1}`} inputMode="numeric" autoComplete={index === 0 ? 'one-time-code' : 'off'}
      required pattern="[0-9]" maxLength={6} value={value[index]?.trim() || ''}
      style={{ left: `${left / 279 * 100}%` }} onFocus={event => event.currentTarget.select()}
      onChange={event => insert(index, event.target.value)}
      onPaste={event => { event.preventDefault(); insert(index, event.clipboardData.getData('text')); }}
      onKeyDown={event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault(); focus(Math.max(0, Math.min(5, index + (event.key === 'ArrowLeft' ? -1 : 1))));
        } else if (event.key === 'Backspace' && !value[index]?.trim() && index > 0) {
          event.preventDefault(); insert(index - 1, ''); focus(index - 1);
        }
      }} />)}
  </div>;
}
