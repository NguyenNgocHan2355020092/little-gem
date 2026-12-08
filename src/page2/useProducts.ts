import { useEffect, useState } from 'react';
import { productRepository, type Product, type ProductCategory, type ProductCollection } from './product-data';

export function useProducts(filter: { category?: ProductCategory; collection?: ProductCollection }) {
  const [state, setState] = useState<{ products: Product[]; loading: boolean; error: boolean }>({ products: [], loading: true, error: false });
  useEffect(() => {
    let active = true;
    setState({ products: [], loading: true, error: false });
    productRepository.list(filter).then(products => {
      if (active) setState({ products, loading: false, error: false });
    }).catch(() => { if (active) setState({ products: [], loading: false, error: true }); });
    return () => { active = false; };
  }, [filter.category, filter.collection]);
  return state;
}
