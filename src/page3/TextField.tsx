import { useState } from 'react';
export function TextField({ initial, className, multiline = false, label, placeholder }: { initial: string; className: string; multiline?: boolean; label: string; placeholder?: string }) {
 const [value, setValue] = useState(initial);
 return multiline ? <textarea aria-label={label} className={className} value={value} onChange={e => setValue(e.target.value)} spellCheck={false} /> : <input placeholder={placeholder} autoComplete="off" aria-label={label} className={className} value={value} onChange={e => setValue(e.target.value)} spellCheck={false} />;
}
