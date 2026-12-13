import { CategorySelector, collectionOptions } from './CategorySelector';
import { ProductListing } from './ProductListing';
import { navigate } from './navigation';
import type { ProductCollection } from './product-data';

export default function ProductList1({ collection }: { collection: ProductCollection }) {
  return <ProductListing collection={collection} allowDetail nodeId="244:115">
    <CategorySelector value={collection} options={collectionOptions} kind="collection"
      onChange={value => { const params = new URLSearchParams(window.location.search); params.set('collection', value); navigate('/collections/featured?' + params); }} />
  </ProductListing>;
}
