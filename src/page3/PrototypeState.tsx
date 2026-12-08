import { createContext, useContext, useState, type ReactNode } from 'react';
type Selection = { delivery: 'standard' | 'express'; payment: 'card' | 'cash' };
const Context = createContext<{ selection: Selection; select: (value: Partial<Selection>) => void }>({ selection: { delivery: 'standard', payment: 'card' }, select: () => {} });
export function PrototypeState({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState<Selection>({ delivery: 'standard', payment: 'card' });
  return <Context.Provider value={{ selection, select: value => setSelection(old => ({ ...old, ...value })) }}>{children}</Context.Provider>;
}
export const useSelection = () => useContext(Context);
