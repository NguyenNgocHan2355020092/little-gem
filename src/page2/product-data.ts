export type ProductCategory = "necklace" | "bracelet" | "earrings";
export type ProductCollection = "bestSelling" | "justArrived";

export interface Product {
  id: string;
  slug: string;
  mainPic: string;
  cardPic?: string;
  cardAlt?: string;
  mainAlt?: string;
  backgroundAlt?: string;
  detailImages?: { url: string; alt: string }[];
  badge?: string;
  background: string;
  name: string;
  phoneticName?: string;
  currency?: string;
  stockQuantity?: number;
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
  list(filter?: {
    category?: ProductCategory;
    collection?: ProductCollection;
  }): Promise<Product[]>;
  getBySlug(slug: string): Promise<Product | null>;
}

/** Same-origin /api is the default. SQL credentials never belong in the browser. */
export function createApiProductRepository(baseUrl: string): ProductRepository {
  const base = baseUrl.replace(/\/$/, "");
  async function request<T>(path: string, missingIsNull = false): Promise<T> {
    let response: Response;
    try {
      response = await fetch(base + path, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(30000),
      });
    } catch {
      throw new Error(
        "Không kết nối được máy chủ sản phẩm. Kiểm tra kết nối rồi thử lại.",
      );
    }
    if (response.status === 404 && missingIsNull) return null as T;
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(
        error.message || "Không tải được sản phẩm. Vui lòng thử lại.",
      );
    }
    return response.json() as Promise<T>;
  }
  return {
    list(filter) {
      const query = new URLSearchParams();
      if (filter?.category) query.set("category", filter.category);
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
