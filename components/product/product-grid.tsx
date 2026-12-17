import { ProductCard } from "@/components/product/product-card";
import type { ProductCardItem } from "@/types";

export function ProductGrid({ products, locale }: { products: ProductCardItem[]; locale: "ka" | "en" }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} locale={locale} />
      ))}
    </div>
  );
}
