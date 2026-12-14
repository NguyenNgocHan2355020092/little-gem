import type { Product, ProductElement } from './product-data';
export function matchesProductSearch(product: Product, query: string): boolean;
export function relatedProducts(products: Product[], source: Product | undefined, elementFilter?: ProductElement): Product[];
