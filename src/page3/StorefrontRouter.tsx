import { useEffect, useState } from 'react';
import { Page2App } from '../page2/Page2App';
import { Page3App } from './Page3App';
export const PAGE3_PATHS = ['/cart', '/checkout', '/payment', '/order-confirmation', '/payment/card', '/payment/paypal'];
export function StorefrontRouter() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => { const update = () => setPath(window.location.pathname); window.addEventListener('popstate', update); return () => window.removeEventListener('popstate', update); }, []);
  return PAGE3_PATHS.includes(path) ? <Page3App path={path} /> : <Page2App />;
}
