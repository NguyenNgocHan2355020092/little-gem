import { useAddToCart } from "./useAddToCart";
import { formatMoney } from "../commerce/api";
import { useState } from "react";
import { Header, Footer } from "./Chrome";
import { ProductStory } from "./ProductStory";
import { ProductGallery } from "./ProductGallery";
import { ProductReviews } from "./ProductReviews";
import { MiniProductList } from "./MiniProductList";
import type { Product } from "./product-data";
import { ElementDot } from "./ElementDot";

export default function ProductDetail({
  product,
  scale,
}: {
  product: Product;
  scale: number;
}) {
  const { add, busy, added, cartError } = useAddToCart(product);
  const [quantity, setQuantity] = useState(1);
  return (
    <div
      className="page2-detail"
      data-node-id="246:485"
      data-name="product detail"
    >
      <div className="page2-detail-hero">
        <div
          className="fg-ecce3e2e75"
          data-node-id="254:704"
          data-name="product background"
        >
          <img className="fg-6296272086" src={product.background} alt="" />
          <div className="fg-625012ab33" data-node-id="247:529" />
        </div>
        <div className="page2-product-summary" data-node-id="280:1514">
          <div className="fg-a92b0e4130" data-name="Product main pic">
            <img
              src={product.mainPic}
              alt={product.name}
              className="fg-71eecc63f8"
            />
          </div>
          <div className="fg-6fcd29eba4">
            <h1 className="fg-ebb864a0b1">{product.name}</h1>
            {product.phoneticName && (
              <p className="fg-3419cc45e5">{product.phoneticName}</p>
            )}
          </div>
          <p className="fg-a72c22e597">{product.material}</p>
          <div className="fg-599a2ce1b2">
            <p className="fg-b7125f716d">
              {formatMoney(product.salePrice, product.currency || "VND")}
            </p>
            {product.originalPrice && (
              <p className="fg-72a25f5bed">
                {formatMoney(product.originalPrice, product.currency || "VND")}
              </p>
            )}
          </div>
          <div className="fg-6ea0bbc8f2">
            <ElementDot className="fg-4f1a5a236f" product={product} />
            <p className="fg-5532f145f0">{product.menh.label}</p>
          </div>
        </div>
        <div className="page2-purchase">
        <p className="page2-stock" role="status">
          {product.stockQuantity ? `Còn ${product.stockQuantity} sản phẩm` : 'Hết hàng'}
        </p>
        <div className="page2-quantity" aria-label="Số lượng">
          <button
            aria-label="Giảm số lượng"
            disabled={quantity === 1}
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
          >
            <img src="/assets/page2/246-485-img.svg" alt="" />
          </button>
          <span aria-live="polite">{quantity}</span>
          <button
            aria-label="Tăng số lượng"
            disabled={quantity >= (product.stockQuantity || 0)}
            onClick={() => setQuantity((value) => value + 1)}
          >
            <img src="/assets/page2/246-485-img1.svg" alt="" />
          </button>
          <img
            className="page2-quantity-line"
            src="/assets/page2/246-485-imgLine5.svg"
            alt=""
          />
        </div>
        <button
          className="fg-30affa57bd"
          disabled={busy || !product.stockQuantity}
          onClick={() => add(quantity)}
        >
          <div className="fg-28673a89db">
            <div className="fg-bc1604dc90">
              <img
                className="fg-acc3667e96"
                src="/assets/page2/246-485-imgCartPlus.svg"
                alt=""
              />
            </div>
          </div>
          <p className="fg-010f54d473">
            {!product.stockQuantity
              ? "Hết hàng"
              : added
                ? "Đã thêm vào giỏ"
                : "Thêm vào giỏ"}
          </p>
        </button>
        {cartError && <p className="page2-cart-error" role="alert">{cartError}</p>}
        </div>
      </div>
      <div className="page2-detail-content">
        <ProductStory product={product} />
        <ProductGallery product={product} />
        <ProductReviews product={product} />
      </div>
      <Footer className="fg-525658a635" />
      <Header className="fg-24ecc3c564" />
      <MiniProductList scale={scale} product={product} />
    </div>
  );
}
