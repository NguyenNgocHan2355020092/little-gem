import { useEffect, useState } from 'react';
import { productRepository, type Product, type ProductCategory, type ProductCollection } from './product-data';

export function useProducts(filter: { category?: ProductCategory; collection?: ProductCollection }) {
  const [state, setState] = useState<{ products: Product[]; loading: boolean; error: string }>({ products: [], loading: true, error: "" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setState({ products: [], loading: true, error: "" });
    productRepository.list(filter).then(products => {
      if (active) setState({ products, loading: false, error: "" });
    }).catch((error) => { if (active) setState({ products: [], loading: false, error: error.message || "Không tải được sản phẩm." }); });
    return () => { active = false; };
  }, [filter.category, filter.collection, attempt]);
  return { ...state, retry: () => setAttempt(value => value + 1) };
}
