import { formatMoney, addToCart } from "../commerce/api";
import { useState } from "react";
import type { Product } from "./product-data";
import { navigate } from "./navigation";

export function ProductCard({
  product,
  allowDetail = false,
  home = false,
}: {
  product: Product;
  allowDetail?: boolean;
  home?: boolean;
}) {
  const [added, setAdded] = useState(false);
  const detail = true;
  const image = product.cardPic || product.mainPic;
  return (
    <article className="page2-product-card" data-product-id={product.id}>
      <div className="fg-8ab0f8a54f">
        {detail ? (
          <a
            href={"/products/" + product.slug}
            className="fg-f60a004058"
            aria-label={product.name}
            onClick={(event) => {
              event.preventDefault();
              navigate("/products/" + product.slug);
            }}
          >
            <img
              className="fg-71eecc63f8"
              src={image}
              alt={product.name}
              draggable={false}
            />
          </a>
        ) : (
          <div className="fg-f60a004058">
            <img
              className="fg-71eecc63f8"
              src={image}
              alt={product.name}
              draggable={false}
            />
          </div>
        )}
        <div className="fg-2be1b2270e">
          <p className="fg-d253b4b5b6">{product.badge || ""}</p>
          <button
            className="page2-card-cart"
            aria-label={`${added ? "Remove" : "Add"} ${product.name} ${added ? "from" : "to"} cart`}
            aria-pressed={added}
            disabled={!product.stockQuantity}
            onClick={() => {
              addToCart(product.id);
              setAdded(true);
            }}
          >
            {added ? (
              "✓"
            ) : (
              <img src="/assets/page2/130-94-imgProperty1Plus.svg" alt="" />
            )}
          </button>
        </div>
      </div>
      <div className="fg-2fafe1764a">
        {detail ? (
          <a
            className="fg-ba4da23075"
            href={"/products/" + product.slug}
            onClick={(event) => {
              event.preventDefault();
              navigate("/products/" + product.slug);
            }}
          >
            {product.name}
          </a>
        ) : (
          <p className="fg-ba4da23075">{product.name}</p>
        )}
        <p className="fg-641d21ceac">{product.material}</p>
        <div className="fg-870e25773d">
          <p className="fg-48f2ccf0c3">
            {formatMoney(product.salePrice, product.currency || "VND")}
          </p>
          {product.originalPrice && (
            <p className="fg-b7a6663f92">
              {formatMoney(product.originalPrice, product.currency || "VND")}
            </p>
          )}
        </div>
        <div className="fg-ac1a2afa0e">
          <div
            className="fg-cd40c7ac98"
            style={{ backgroundColor: product.menh.color }}
          />
          <p className="fg-132961d59b">{product.menh.label}</p>
        </div>
      </div>
    </article>
  );
}
