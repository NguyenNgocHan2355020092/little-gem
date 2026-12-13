import { CategorySelector, categoryOptions } from './CategorySelector';
import { ProductListing } from './ProductListing';
import { navigate } from './navigation';
import type { ProductCategory } from './product-data';

export default function ProductList2({ category }: { category: ProductCategory }) {
  return <ProductListing category={category} nodeId="280:1583">
    <CategorySelector value={category} options={categoryOptions} kind="category"
      onChange={value => navigate('/collections/' + value + window.location.search)} />
  </ProductListing>;
}
