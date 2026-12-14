import { elementOptions, type Product } from "./product-data";

export function ElementDot({ product, className }: { product: Product; className?: string }) {
  // Older catalogs return "transparent" for several elements.
  const element = elementOptions.find(option => product.elementCode
    ? option.value === product.elementCode
    : option.label === product.menh.label);
  return <span className={className} aria-hidden="true" data-element={element?.value}
    style={{ backgroundColor: element?.color ?? product.menh.color }} />;
}
