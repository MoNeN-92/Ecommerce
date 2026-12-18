"use client";

import { useRouter } from "next/navigation";
import { Check, ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/analytics/track";
import { DEFAULT_INSTALLMENT_BANK, estimateMonthlyPayment } from "@/lib/installment-banks";
import { cn, formatCurrency, getLocaleCurrency } from "@/lib/utils";
import { useCartStore } from "@/store/cart-store";
import { useRecentlyViewedStore } from "@/store/recently-viewed-store";
import { useSelectedAccessories } from "@/store/bundle-selection-store";
import type { AccessoryOffer } from "@/lib/services/bundles";
import type { ProductDetailItem } from "@/types";

type Variant = "panel" | "sticky";

export function ProductActions({
  product,
  locale,
  variant = "panel",
  trackView = false,
  accessories = []
}: {
  product: ProductDetailItem;
  locale: "ka" | "en";
  variant?: Variant;
  /** "Buy together" offers; the ones ticked in AccessoryPicker are added with the product. */
  accessories?: AccessoryOffer[];
  /** Send ViewContent once per page — enable on a single instance only. */
  trackView?: boolean;
}) {
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const pushRecent = useRecentlyViewedStore((state) => state.push);
  const [added, setAdded] = useState(false);
  const ka = locale === "ka";
  const currency = getLocaleCurrency(locale);
  const inStock = product.stock > 0;
  const selectedIds = useSelectedAccessories(product.id);
  const chosen = accessories.filter((offer) => selectedIds.includes(offer.accessoryId) && offer.stock > 0);
  const total = product.price + chosen.reduce((sum, offer) => sum + offer.bundlePrice, 0);
  const savings = chosen.reduce((sum, offer) => sum + (offer.price - offer.bundlePrice), 0);
  const monthly = estimateMonthlyPayment(total);

  useEffect(() => {
    if (!trackView) return;
    pushRecent(product.slug);
    trackEvent("ViewContent", { value: product.price, contentIds: [product.id], contentName: product.name });
  }, [trackView, product.slug, product.id, product.price, product.name, pushRecent]);

  const cartPayload = {
    productId: product.id,
    slug: product.slug,
    quantity: 1,
    name: product.name,
    image: product.image,
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    stock: product.stock
  };

  // Accessories go to the cart at their normal price; the server applies the bundle price
  // while the main product is in the cart.
  const addChosenAccessories = (onlyMissing: boolean) => {
    const inCart = useCartStore.getState().items;
    for (const offer of chosen) {
      if (onlyMissing && inCart.some((item) => item.productId === offer.accessoryId)) continue;
      addItem({
        productId: offer.accessoryId,
        slug: offer.slug,
        quantity: 1,
        name: offer.name,
        image: offer.image,
        price: offer.price,
        compareAtPrice: null,
        stock: offer.stock
      });
    }
  };
  const trackedIds = [product.id, ...chosen.map((offer) => offer.accessoryId)];

  const addToCart = () => {
    addItem(cartPayload);
    addChosenAccessories(false);
    trackEvent("AddToCart", { value: total, contentIds: trackedIds, contentName: product.name, numItems: 1 + chosen.length });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2200);
  };

  const beginCheckout = (method: "card" | "installment") => {
    // "Buy now" should check out exactly this product, not whatever else is in the cart.
    const alreadyInCart = useCartStore.getState().items.some((item) => item.productId === product.id);
    if (!alreadyInCart) addItem(cartPayload);
    addChosenAccessories(true);
    trackEvent("InitiateCheckout", { value: total, contentIds: trackedIds, contentName: product.name, numItems: 1 + chosen.length });
    const params = new URLSearchParams({ method });
    if (method === "installment") params.set("bank", DEFAULT_INSTALLMENT_BANK);
    router.push(`/${locale}/checkout?${params.toString()}`);
  };

  if (variant === "sticky") {
    return (
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white/95 px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 shadow-[0_-10px_30px_rgba(11,13,20,0.08)] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-lg font-bold leading-tight text-ink">{formatCurrency(total, currency)}</p>
            {product.installmentAvailable ? (
              <p className="truncate text-xs font-medium text-bog">
                {ka ? "თვეში" : "from"} ~{formatCurrency(monthly, currency)}
                {ka ? "-დან" : "/mo"}
              </p>
            ) : null}
          </div>
          {product.installmentAvailable ? (
            <Button variant="bog" disabled={!inStock} onClick={() => beginCheckout("installment")} className="px-4">
              {ka ? "განვადება" : "Installment"}
            </Button>
          ) : null}
          <Button variant="primary" disabled={!inStock} onClick={() => beginCheckout("card")} className="px-5">
            {ka ? "ყიდვა" : "Buy"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {chosen.length ? (
        <div className="flex items-baseline justify-between rounded-xl bg-slate-100 px-4 py-3 text-sm">
          <span className="text-slate-600">
            {ka ? `პროექტორი + ${chosen.length} აქსესუარი` : `Projector + ${chosen.length} accessor${chosen.length > 1 ? "ies" : "y"}`}
          </span>
          <span className="text-right">
            <span className="block text-lg font-bold text-ink">{formatCurrency(total, currency)}</span>
            <span className="block text-xs font-medium text-green-700">
              {ka ? "დაზოგე" : "You save"} {formatCurrency(savings, currency)}
            </span>
          </span>
        </div>
      ) : null}
      <Button size="lg" variant="primary" disabled={!inStock} onClick={() => beginCheckout("card")} className="w-full">
        {inStock ? (ka ? "ყიდვა ახლავე" : "Buy now") : ka ? "ამოწურულია" : "Out of stock"}
      </Button>

      {product.installmentAvailable ? (
        <Button size="lg" variant="bog" disabled={!inStock} onClick={() => beginCheckout("installment")} className="w-full flex-col gap-0 py-3">
          <span>{ka ? "განვადებით ყიდვა" : "Buy in installments"}</span>
          <span className="text-xs font-medium opacity-90">
            {ka ? "საქართველოს ბანკი · თვეში" : "Bank of Georgia · from"} ~{formatCurrency(monthly, currency)}
            {ka ? "-დან" : "/mo"}
          </span>
        </Button>
      ) : null}

      <Button variant="secondary" disabled={!inStock} onClick={addToCart} className={cn("w-full", added && "border-green-600 text-green-700")}>
        {added ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
        {added ? (ka ? "კალათაში დაემატა" : "Added to cart") : ka ? "კალათაში დამატება" : "Add to cart"}
      </Button>
    </div>
  );
}
