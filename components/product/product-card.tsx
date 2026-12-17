import Link from "next/link";
import { RemoteImage } from "@/components/ui/remote-image";
import { SaleBadge } from "@/components/product/sale-badge";
import { estimateMonthlyPayment } from "@/lib/installment-banks";
import type { ProductCardItem } from "@/types";
import { formatCurrency, getLocaleCurrency } from "@/lib/utils";

export function ProductCard({ product, locale }: { product: ProductCardItem; locale: "ka" | "en" }) {
  const currency = getLocaleCurrency(locale);
  const inStock = product.stock > 0;

  return (
    <Link
      href={`/${locale}/product/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-white transition duration-300 hover:-translate-y-0.5 hover:border-ink/15 hover:shadow-soft"
    >
      <div className="relative overflow-hidden bg-slate-100">
        <SaleBadge price={product.price} compareAtPrice={product.compareAtPrice} />
        <RemoteImage
          src={product.image}
          alt={product.name}
          width={520}
          height={520}
          sizes="(max-width: 640px) 50vw, (max-width: 1280px) 33vw, 25vw"
          className="aspect-square h-auto w-full object-cover transition duration-500 group-hover:scale-[1.04]"
        />
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{product.brand}</p>
        <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-ink sm:text-base">{product.name}</h3>

        <div className="mt-auto pt-3">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-lg font-bold text-ink">{formatCurrency(product.price, currency)}</span>
            {product.compareAtPrice ? (
              <span className="text-sm text-slate-400 line-through">{formatCurrency(product.compareAtPrice, currency)}</span>
            ) : null}
          </div>
          {product.installmentAvailable ? (
            <p className="mt-1 text-xs font-medium leading-5 text-bog">
              {locale === "ka" ? "განვადება: თვეში" : "Installments from"} ~{formatCurrency(estimateMonthlyPayment(product.price), currency)}
              {locale === "ka" ? "-დან" : "/mo"}
            </p>
          ) : null}
          <p className={`mt-2 flex items-center gap-1.5 text-xs font-medium ${inStock ? "text-green-700" : "text-slate-400"}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${inStock ? "bg-green-500" : "bg-slate-300"}`} />
            {inStock ? (locale === "ka" ? "მარაგშია" : "In stock") : locale === "ka" ? "ამოწურულია" : "Out of stock"}
          </p>
        </div>
      </div>
    </Link>
  );
}
