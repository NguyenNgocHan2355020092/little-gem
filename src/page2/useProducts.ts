import { useEffect, useState } from 'react';
import { productRepository, type Product, type ProductFilter } from './product-data';

export function useProducts(filter: ProductFilter | null) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ products: Product[]; loading: boolean; error: boolean }>({ products: [], loading: true, error: false });
  useEffect(() => {
    if (!filter) return;
    let active = true;
    setState({ products: [], loading: true, error: false });
    productRepository.list(filter).then(products => {
      if (active) setState({ products, loading: false, error: false });
    }).catch(() => { if (active) setState({ products: [], loading: false, error: true }); });
    return () => { active = false; };
  }, [filter !== null, filter?.category, filter?.collection, filter?.element, attempt]);
  return { ...state, retry: () => setAttempt(value => value + 1) };
}
