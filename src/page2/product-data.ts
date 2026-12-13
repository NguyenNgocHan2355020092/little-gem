export type ProductCategory = "necklace" | "bracelet" | "earrings";
export type ProductCollection = "bestSelling" | "justArrived";

export type ProductElement = "kim" | "moc" | "thuy" | "hoa" | "tho";
export interface ProductFilter {
  category?: ProductCategory;
  collection?: ProductCollection;
  element?: ProductElement;
}
export const elementOptions: { value: ProductElement; label: string; color: string }[] = [
  { value: "kim", label: "Kim", color: "#FEF6E4" },
  { value: "moc", label: "Mộc", color: "#608F59" },
  { value: "thuy", label: "Thủy", color: "#4360AB" },
  { value: "hoa", label: "Hỏa", color: "#A03030" },
  { value: "tho", label: "Thổ", color: "#896133" },
];

export interface Product {
  id: string;
  slug: string;
  mainPic: string;
  cardPic?: string;
  badge?: string;
  background: string;
  name: string;
  phoneticName?: string;
  currency?: string;
  stockQuantity?: number;
  elementCode?: ProductElement;
  material: string;
  salePrice: number;
  originalPrice?: number;
  menh: { label: string; color: string };
  story: {
    heading?: string;
    body: string;
    runs?: { text: string; emphasis?: string }[];
  }[];
  detailPictures: string[];
  category: ProductCategory;
  collections: ProductCollection[];
}

export interface ProductRepository {
  list(filter?: ProductFilter): Promise<Product[]>;
  getBySlug(slug: string): Promise<Product | null>;
}

/** Same-origin /api is the default. SQL credentials never belong in the browser. */
export function createApiProductRepository(baseUrl: string): ProductRepository {
  const base = baseUrl.replace(/\/$/, "");
  async function request<T>(path: string, missingIsNull = false): Promise<T> {
    const response = await fetch(base + path, {
      headers: { Accept: "application/json" },
    });
    if (response.status === 404 && missingIsNull) return null as T;
    if (!response.ok)
      throw new Error(`Product API returned ${response.status}`);
    return response.json() as Promise<T>;
  }
  return {
    list(filter) {
      const query = new URLSearchParams();
      if (filter?.category) query.set("category", filter.category);
      if (filter?.element) query.set("element", filter.element);
      if (filter?.collection) query.set("collection", filter.collection);
      return request<Product[]>("/products" + (query.size ? "?" + query : ""));
    },
    getBySlug(slug) {
      return request<Product | null>(
        "/products/" + encodeURIComponent(slug),
        true,
      );
    },
  };
}

export const productRepository: ProductRepository = createApiProductRepository(
  import.meta.env.VITE_PRODUCTS_API_BASE_URL || "/api",
);
