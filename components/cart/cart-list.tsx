"use client";

import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { RemoteImage } from "@/components/ui/remote-image";
import { formatCurrency, getLocaleCurrency } from "@/lib/utils";
import { useHydrated } from "@/hooks/use-hydrated";
import { useCartStore } from "@/store/cart-store";

export function CartList({ locale }: { locale: "ka" | "en" }) {
  const ka = locale === "ka";
  const items = useCartStore((state) => state.items);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const mounted = useHydrated();

  if (!mounted) {
    return <div className="h-40 animate-pulse rounded-2xl bg-white" />;
  }

  if (!items.length) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-white p-10 text-center">
        <p className="text-slate-500">{ka ? "კალათა ცარიელია" : "Your cart is empty"}</p>
        <Link href={`/${locale}/products`} className="mt-4 inline-flex rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white">
          {ka ? "პროექტორების ნახვა" : "Browse projectors"}
        </Link>
      </div>
    );
  }

  return (
    <div className="divide-y divide-border rounded-2xl border border-border bg-white">
      {items.map((item) => (
        <div key={item.productId} className="flex gap-4 p-4">
          <Link href={`/${locale}/product/${item.slug}`} className="shrink-0">
            <RemoteImage src={item.image} alt={item.name} width={96} height={96} sizes="96px" className="h-20 w-20 rounded-xl object-cover sm:h-24 sm:w-24" />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col">
            <Link href={`/${locale}/product/${item.slug}`} className="line-clamp-2 font-semibold text-ink">
              {item.name}
            </Link>
            {item.bundlePrice != null && item.bundleQuantity ? (
              <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-sm">
                <span className="font-bold text-ink">{formatCurrency(item.bundlePrice, getLocaleCurrency(locale))}</span>
                <span className="text-xs text-slate-400 line-through">{formatCurrency(item.price, getLocaleCurrency(locale))}</span>
                <span className="rounded-md bg-green-100 px-1.5 py-0.5 text-[11px] font-semibold text-green-700">
                  {ka ? "ერთად ყიდვის ფასი" : "Bundle price"}
                  {item.bundleQuantity < item.quantity ? ` × ${item.bundleQuantity}` : ""}
                </span>
              </p>
            ) : (
              <p className="mt-1 text-sm font-bold text-ink">{formatCurrency(item.price, getLocaleCurrency(locale))}</p>
            )}
            <div className="mt-auto flex items-center justify-between pt-3">
              <div className="inline-flex items-center rounded-xl border border-border">
                <button
                  type="button"
                  aria-label="-"
                  onClick={() => updateQuantity(item.productId, Math.max(1, item.quantity - 1))}
                  className="grid h-9 w-9 place-items-center text-ink disabled:opacity-40"
                  disabled={item.quantity <= 1}
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                <button
                  type="button"
                  aria-label="+"
                  onClick={() => updateQuantity(item.productId, Math.min(item.stock || 20, item.quantity + 1))}
                  className="grid h-9 w-9 place-items-center text-ink disabled:opacity-40"
                  disabled={item.stock > 0 && item.quantity >= item.stock}
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => removeItem(item.productId)}
                className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" /> {ka ? "წაშლა" : "Remove"}
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
