export type ProductCategory = 'necklace' | 'bracelet' | 'earrings';
export type ProductCollection = 'bestSelling' | 'justArrived';

export interface Product {
  id: string;
  slug: string;
  mainPic: string;
  cardPic?: string;
  badge?: string;
  background: string;
  name: string;
  transName?: string;
  material: string;
  salePrice: number;
  originalPrice?: number;
  menh: { label: string; color: string };
  story: { heading?: string; body: string; runs?: { text: string; emphasis?: string }[] }[];
  detailPictures: string[];
  category: ProductCategory;
  collections: ProductCollection[];
}

const asset = (name: string) => '/assets/page2/' + name;
const evergreen: Product = {
  id: 'chang-qing', slug: 'chang-qing',
  mainPic: asset('246-485-imgLiftapp.png'),
  cardPic: asset('244-115-imgProductPhotograph.png'), badge: '40% OFF',
  background: asset('246-485-imgGeminiGeneratedImageZ2Q2O5Z2Q2O5Z2Q21.png'),
  name: 'Cháng Qīng', transName: 'Evergreen',
  material: 'Turquoise and Pearl', salePrice: 68, originalPrice: 85,
  menh: { label: 'Shui', color: '#4360ab' },
  category: 'bracelet', collections: ['bestSelling'],
  story: [
  {
    "heading": "Cháng Qīng (长青) – A Symphony of Time and Life",
    "body": ""
  },
  {
    "body": "Amidst the relentless flow of time, there is a kind of beauty that remains untouched by the passing years. The Cháng Qīng (Evergreen) bracelet was born from this very inspiration—a heartfelt wish for resilient vitality, eternal youth, and endless peace within the soul. Looking at this exquisite piece, you will see not merely an accessory, but a profound story told through the language of nature.",
    "runs": [
      {
        "text": "Amidst the relentless flow of time, there is a kind of beauty that remains untouched by the passing years. The "
      },
      {
        "text": "Cháng Qīng (Evergreen)",
        "emphasis": "bold"
      },
      {
        "text": " bracelet was born from this very inspiration—a heartfelt wish for resilient vitality, eternal youth, and endless peace within the soul. Looking at this exquisite piece, you will see not merely an accessory, but a profound story told through the language of nature."
      }
    ]
  },
  {
    "body": "​"
  },
  {
    "heading": "The Raw Beauty of the Earth’s Pulse",
    "body": ""
  },
  {
    "body": "The soul of Cháng Qīng lies in its Turquoise stones. Originating from deep mineral veins hidden beneath towering mountains for millions of years, Turquoise carries the pure essence of the earth. In ancient cultures, this vivid blue stone was revered as a sacred amulet, believed to heal emotional wounds and shield the wearer from negative energies.",
    "runs": [
      {
        "text": "The soul of Cháng Qīng lies in its "
      },
      {
        "text": "Turquoise",
        "emphasis": "bold"
      },
      {
        "text": " stones. Originating from deep mineral veins hidden beneath towering mountains for millions of years, Turquoise carries the pure essence of the earth. In ancient cultures, this vivid blue stone was revered as a sacred amulet, believed to heal emotional wounds and shield the wearer from negative energies."
      }
    ]
  },
  {
    "body": "Instead of polishing them into lifeless, perfect spheres, the artisan chose to preserve the natural, raw, and angular shapes of each Turquoise stone. This is an act of absolute reverence for Mother Nature. Every single stone pvossesses a unique silhouette, much like how each of us carries our own distinct story—beautifully imperfect and entirely irreplaceable.",
    "runs": [
      {
        "text": "Instead of polishing them into lifeless, perfect spheres, the artisan chose to preserve the natural, raw, and angular shapes of each Turquoise stone. This is an act of absolute reverence for Mother Nature. Every single stone p"
      },
      {
        "text": "v"
      },
      {
        "text": "ossesses a unique silhouette, much like how each of us carries our own distinct story—beautifully imperfect and entirely irreplaceable."
      }
    ]
  },
  {
    "body": "​"
  },
  {
    "body": "A Gentle Radiance from the Ocean’s Depths To beautifully balance the ruggedness of the Turquoise, delicate ivory-white Pearls are thoughtfully intertwined. If Turquoise is the crystallization of steadfast mountains, the Pearl is a precious gift from the deep, tranquil ocean. Pearls are born of immense patience, embracing wounds over time to eventually emerge with a brilliant, iridescent glow. They represent the purity, quiet wisdom, and graceful elegance of a woman.",
    "runs": [
      {
        "text": "A Gentle Radiance from the Ocean’s Depths",
        "emphasis": "bold"
      },
      {
        "text": " To beautifully balance the ruggedness of the Turquoise, delicate ivory-white "
      },
      {
        "text": "Pearls",
        "emphasis": "bold"
      },
      {
        "text": " are thoughtfully intertwined. If Turquoise is the crystallization of steadfast mountains, the Pearl is a precious gift from the deep, tranquil ocean. Pearls are born of immense patience, embracing wounds over time to eventually emerge with a brilliant, iridescent glow. They represent the purity, quiet wisdom, and graceful elegance of a woman."
      }
    ]
  },
  {
    "body": "​"
  },
  {
    "body": "A Masterpiece Forged with Artisanal Devotion Cháng Qīng is far from a mass-produced trinket. It is the culmination of countless hours of passionate dedication at the jeweler’s bench. The artisan meticulously hand-selected every single stone and pearl, calculating exactly how the vibrant hues could harmonize perfectly with the soothing pearlescent white. The careful placement of gleaming golden metal spacer beads does not merely add a touch of luxury; it resembles warm rays of sunlight filtering through the lush canopy of an \"Evergreen\" forest. Every arrangement and every space carries the creator's soul, precision, and deep desire to craft a timeless keepsake.",
    "runs": [
      {
        "text": "A Masterpiece Forged with Artisanal Devotion",
        "emphasis": "bold"
      },
      {
        "text": " Cháng Qīng is far from a mass-produced trinket. It is the culmination of countless hours of passionate dedication at the jeweler’s bench. The artisan meticulously hand-selected every single stone and pearl, calculating exactly how the vibrant hues could harmonize perfectly with the soothing pearlescent white. The careful placement of gleaming golden metal spacer beads does not merely add a touch of luxury; it resembles warm rays of sunlight filtering through the lush canopy of an \"Evergreen\" forest. Every arrangement and every space carries the creator's soul, precision, and deep desire to craft a timeless keepsake."
      }
    ]
  },
  {
    "body": "​"
  },
  {
    "heading": "More Than Jewelry: A Silent Prayer",
    "body": ""
  },
  {
    "body": "There will be days when you feel exhausted by the chaos of life. In those moments, look down at your wrist. Touch the cool, grounding surface of the Turquoise and the soothing smoothness of the Pearl. The Cháng Qīng – Evergreen bracelet is there to gently remind you: Just as this stone has retained its primal color through millions of years of geological shifts, your soul, too, possesses an unbelievably resilient vitality.",
    "runs": [
      {
        "text": "There will be days when you feel exhausted by the chaos of life. In those moments, look down at your wrist. Touch the cool, grounding surface of the Turquoise and the soothing smoothness of the Pearl. The "
      },
      {
        "text": "Cháng Qīng – Evergreen",
        "emphasis": "bold"
      },
      {
        "text": " bracelet is there to gently remind you: Just as this stone has retained its primal color through millions of years of geological shifts, your soul, too, possesses an unbelievably resilient vitality."
      }
    ]
  },
  {
    "body": "​"
  },
  {
    "body": "Whether you choose Cháng Qīng as a reward for your own relentless efforts or as a meaningful gift for a woman you deeply cherish, you are passing on a priceless message: \"May you have a lifetime of peace, and may your soul remain forever as vibrant and green as the beginning.\" Through all the ups and downs of life, continue to live brilliantly, gracefully, and proudly—just like the eternal spirit of Cháng Qīng.",
    "runs": [
      {
        "text": "Whether you choose Cháng Qīng as a reward for your own relentless efforts or as a meaningful gift for a woman you deeply cherish, you are passing on a priceless message: "
      },
      {
        "text": "\"May you have a lifetime of peace, and may your soul remain forever as vibrant and green as the beginning.\"",
        "emphasis": "italic"
      },
      {
        "text": " Through all the ups and downs of life, continue to live brilliantly, gracefully, and proudly—just like the eternal spirit of Cháng Qīng."
      }
    ]
  }
],
  detailPictures: [
    '246-485-imgProductDetailPic.png',
    '246-485-imgProductDetailPic1.png',
    '246-485-imgProductDetailPic2.png',
    '246-485-imgProductDetailPic3.png',
    '246-485-imgProductDetailPic4.png',
    '246-485-imgProductDetailPic5.png',
  ].map(asset),
};

const yue: Product = {
  id: 'yue-hua-qing', slug: 'yue-hua-qing',
  mainPic: asset('246-485-imgProductMini.png'),
  cardPic: asset('244-115-imgProductPhotograph1.png'), badge: '40% OFF',
  background: asset('246-485-imgGeminiGeneratedImageZ2Q2O5Z2Q2O5Z2Q21.png'),
  name: 'Yue Hua Qing', material: 'Amber and Turquoise· Adjustable chain',
  salePrice: 108, originalPrice: 180,
  menh: { label: 'Tǔ', color: '#896133' },
  category: 'bracelet', collections: ['bestSelling', 'justArrived'],
  story: [], detailPictures: [],
};

// Separate fixture records allow real filtering while keeping Figma's illustrative cards.
const categoryDemo: Product[] = (['necklace', 'bracelet', 'earrings'] as ProductCategory[]).flatMap(category =>
  Array.from({ length: 12 }, (_, index) => ({ ...yue, id: `demo-${category}-${index + 1}`, slug: `demo-${category}-${index + 1}`, category })));
const featuredDemo: Product[] = [evergreen, ...Array.from({ length: 11 }, (_, index) => ({
  ...yue, id: `yue-hua-qing-${index + 1}`, slug: `yue-hua-qing-${index + 1}`,
}))];
const demo = [...featuredDemo, ...categoryDemo];

export interface ProductRepository {
  list(filter?: { category?: ProductCategory; collection?: ProductCollection }): Promise<Product[]>;
  getBySlug(slug: string): Promise<Product | null>;
}

export const mockProductRepository: ProductRepository = {
  async list(filter) {
    return (filter?.category ? categoryDemo : featuredDemo).filter(product =>
      (!filter?.category || product.category === filter.category) &&
      (!filter?.collection || product.collections.includes(filter.collection)));
  },
  async getBySlug(slug) { return demo.find(product => product.slug === slug) ?? null; },
};

/** Set VITE_PRODUCTS_API_BASE_URL to swap the mock repository for a backend. */
export function createApiProductRepository(baseUrl: string): ProductRepository {
  const base = baseUrl.replace(/\/$/, '');
  async function request<T>(path: string): Promise<T> {
    const response = await fetch(base + path, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`Product API returned ${response.status}`);
    return response.json() as Promise<T>;
  }
  return {
    list(filter) {
      const query = new URLSearchParams();
      if (filter?.category) query.set('category', filter.category);
      if (filter?.collection) query.set('collection', filter.collection);
      return request<Product[]>('/products' + (query.size ? '?' + query : ''));
    },
    getBySlug(slug) { return request<Product>('/products/' + encodeURIComponent(slug)); },
  };
}

export const productRepository: ProductRepository = import.meta.env.VITE_PRODUCTS_API_BASE_URL
  ? createApiProductRepository(import.meta.env.VITE_PRODUCTS_API_BASE_URL)
  : mockProductRepository;

export const demoProducts = demo;
