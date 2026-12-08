import { useEffect, useState, type MouseEvent, type KeyboardEvent } from 'react';
import { navigate } from '../page2/navigation';
import CartPage from './CartPage';
import CheckoutPage from './CheckoutPage';
import OnlinePaymentPage from './OnlinePaymentPage';
import ConfirmationPage from './ConfirmationPage';
import PaymentForm from './PaymentForm';
import { PrototypeState, useSelection } from './PrototypeState';
import './figma.css';
import './updated.css';
import './page3.css';
// Confirm purchase branches by payment method; other prototype links remain unchanged.
const edges: Record<string, string> = {
 '2037:541': '/checkout', '2043:765': '/cart', '2043:980': '/checkout',
 '2089:640': '/order-confirmation', '2095:517': '/order-confirmation', '2094:1874': '/checkout', '2095:520': '/checkout',
 '2094:1881': '/payment/paypal', '2094:1883': '/payment/card',
};
function Scene({ path }: { path: string }) {
 const [width, setWidth] = useState(document.documentElement.clientWidth);
 const [checked, setChecked] = useState<Record<string, boolean>>({ '2093:1704': true, '2093:1728': true });
 const { selection, select } = useSelection();
 const form = path === '/payment/card' || path === '/payment/paypal';
 const height = form ? 733 : ['/checkout','/order-confirmation'].includes(path) ? 1720 : 1470;
 const artWidth = form ? 820 : 1728;
 const scale = Math.min(1, width / artWidth);
 useEffect(() => {
  document.body.classList.add('page3-body'); const resize = () => setWidth(document.documentElement.clientWidth);
  window.addEventListener('resize', resize); return () => { document.body.classList.remove('page3-body'); window.removeEventListener('resize', resize); };
 }, []);
 function click(event: MouseEvent<HTMLElement>) {
  const target = event.target as HTMLElement;
  const node = target.closest<HTMLElement>('[data-node-id]'); const id = node?.dataset.nodeId || '';
  const hotspot = target.closest<HTMLElement>('a,button,[data-name="little gems"],[data-name="Shopping bag"]');
  const key = hotspot?.dataset.nodeId || id;
  if (key === '2043:763') { event.preventDefault(); navigate(selection.payment === 'cash' ? '/order-confirmation' : '/payment'); return; }
  if (edges[key]) { event.preventDefault(); navigate(edges[key]); return; }
  if (hotspot?.dataset.name === 'little gems' && hotspot.closest('[data-name="header"]')) navigate('/');
  if (hotspot?.dataset.name === 'Shopping bag' && ['/checkout','/payment'].includes(path)) navigate('/cart');
  if (key === '2043:705') select({ delivery: 'standard' });
  if (key === '2043:712') select({ delivery: 'express' });
  if (key === '2043:722') select({ payment: 'card' });
  if (key === '2043:728') select({ payment: 'cash' });
  if (key in checked) setChecked(old => ({ ...old, [key]: !old[key] }));
 }
 function keyboard(event: KeyboardEvent<HTMLElement>) {
  if (event.target instanceof HTMLAnchorElement && event.key === ' ') { event.preventDefault(); event.target.click(); }
 }
 return <main className="page3" onClick={click} onKeyDown={keyboard} data-delivery={selection.delivery} data-payment={selection.payment}
  data-tick-one={checked['2093:1704']} data-tick-two={checked['2093:1728']}>
  <div className="page3-spacer" style={{ width: artWidth * scale, height: height * scale }}>
   <div className="page3-artboard" style={{ width: artWidth, height, background: form ? '#ddd' : undefined, transform: `scale(${scale})` }}>
    {path === '/cart' ? <CartPage /> : path === '/checkout' ? <CheckoutPage /> : path === '/payment' ? <OnlinePaymentPage /> : path === '/order-confirmation' ? <ConfirmationPage /> : <PaymentForm property1={path.endsWith('/paypal') ? 'PayPal payment form' : 'Card payment form'} />}
   </div>
  </div>
 </main>;
}
export function Page3App({ path }: { path: string }) { return <PrototypeState><Scene path={path} /></PrototypeState>; }
