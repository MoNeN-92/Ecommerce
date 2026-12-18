"use client";

import { Check } from "lucide-react";
import { RemoteImage } from "@/components/ui/remote-image";
import type { AccessoryOffer } from "@/lib/services/bundles";
import { cn, formatCurrency, getLocaleCurrency } from "@/lib/utils";
import { useBundleSelection, useSelectedAccessories } from "@/store/bundle-selection-store";

/** Product page: "buy together" accessories with a bundle-only price. */
export function AccessoryPicker({
  productId,
  offers,
  locale
}: {
  productId: string;
  offers: AccessoryOffer[];
  locale: "ka" | "en";
}) {
  const ka = locale === "ka";
  const currency = getLocaleCurrency(locale);
  const selected = useSelectedAccessories(productId);
  const toggle = useBundleSelection((state) => state.toggle);

  if (!offers.length) return null;

  return (
    <div className="rounded-2xl border border-[var(--accent)]/25 bg-accent-soft/40 p-4">
      <p className="text-sm font-bold text-ink">{ka ? "დაამატე აქსესუარები ფასდაკლებით" : "Add accessories at a bundle price"}</p>
      <p className="mt-0.5 text-xs text-slate-600">
        {ka ? "ეს ფასი მოქმედებს მხოლოდ ამ პროექტორთან ერთად ყიდვისას." : "This price applies only when bought together with this projector."}
      </p>
      <ul className="mt-3 grid gap-2">
        {offers.map((offer) => {
          const isOn = selected.includes(offer.accessoryId);
          return (
            <li key={offer.accessoryId}>
              <button
                type="button"
                role="checkbox"
                aria-checked={isOn}
                onClick={() => toggle(productId, offer.accessoryId)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border bg-white p-2.5 text-left transition",
                  isOn ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/15" : "border-border hover:border-ink/25"
                )}
              >
                <span
                  className={cn(
                    "grid h-5 w-5 shrink-0 place-items-center rounded-md border-2",
                    isOn ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-slate-300"
                  )}
                >
                  {isOn ? <Check className="h-3.5 w-3.5" /> : null}
                </span>
                <RemoteImage src={offer.image} alt={offer.name} width={56} height={56} sizes="56px" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 block text-sm font-medium text-ink">{offer.name}</span>
                  <span className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
                    <span className="text-sm font-bold text-ink">{formatCurrency(offer.bundlePrice, currency)}</span>
                    <span className="text-xs text-slate-400 line-through">{formatCurrency(offer.price, currency)}</span>
                  </span>
                </span>
                <span className="shrink-0 rounded-md bg-green-100 px-2 py-1 text-xs font-bold text-green-700">
                  -{formatCurrency(offer.price - offer.bundlePrice, currency)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
