import { useEffect, useRef, useState } from 'react';
import { addToCart, api, ApiError, type User } from '../commerce/api';
import { navigate } from './navigation';
import type { Product } from './product-data';

export function useAddToCart(product: Product) {
  const [cartError, setCartError] = useState('');
  const [added, setAdded] = useState(false);
  const [busy, setBusy] = useState(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  async function add(quantity: number) {
    if (busy) return;
    setBusy(true);
    setCartError('');
    setAdded(false);
    try {
      const user = await api<User>('/auth/me');
      if (!mounted.current) return;
      await addToCart(user.id, product.id, quantity, product.stockQuantity || 0);
      if (mounted.current) setAdded(true);
    } catch (error) {
      if (!mounted.current) return;
      if (error instanceof ApiError && error.status === 401) {
        navigate('/login?returnTo=' + encodeURIComponent('/products/' + product.slug));
      } else {
        setCartError((error as Error).message);
      }
    } finally {
      if (mounted.current) setBusy(false);
    }
  }
  return { add, busy, added, cartError };
}
