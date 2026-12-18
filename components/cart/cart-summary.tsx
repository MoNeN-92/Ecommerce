"use client";

import Link from "next/link";
import { estimateMonthlyPayment } from "@/lib/installment-banks";
import { formatCurrency, getLocaleCurrency } from "@/lib/utils";
import { useHydrated } from "@/hooks/use-hydrated";
import { useCartStore } from "@/store/cart-store";

export function CartSummary({ locale }: { locale: "ka" | "en" }) {
  const ka = locale === "ka";
  const currency = getLocaleCurrency(locale);
  const pricing = useCartStore((state) => state.pricing);
  const mounted = useHydrated();

  if (!mounted || pricing.count === 0) {
    return null;
  }

  return (
    <div className="h-fit rounded-2xl border border-border bg-white p-6 lg:sticky lg:top-32">
      <h2 className="text-lg font-bold text-ink">{ka ? "შეჯამება" : "Summary"}</h2>
      <dl className="mt-5 space-y-3 text-sm text-slate-600">
        <div className="flex justify-between">
          <dt>{ka ? "პროდუქტები" : "Subtotal"}</dt>
          <dd>{formatCurrency(pricing.subtotal, currency)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>{ka ? "მიწოდება" : "Delivery"}</dt>
          <dd>{pricing.shipping > 0 ? formatCurrency(pricing.shipping, currency) : ka ? "უფასო (თბილისი)" : "Free (Tbilisi)"}</dd>
        </div>
        {pricing.discount > 0 ? (
          <div className="flex justify-between text-green-700">
            <dt>{ka ? "ფასდაკლებით დაზოგე" : "You save"}</dt>
            <dd>{formatCurrency(pricing.discount, currency)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between border-t border-border pt-3 text-base font-bold text-ink">
          <dt>{ka ? "სულ" : "Total"}</dt>
          <dd>{formatCurrency(pricing.total, currency)}</dd>
        </div>
      </dl>
      <Link
        href={`/${locale}/checkout`}
        className="mt-6 flex w-full items-center justify-center rounded-xl bg-ink px-5 py-4 text-base font-semibold text-white transition hover:bg-ink-700"
      >
        {ka ? "შეკვეთის გაფორმება" : "Checkout"}
      </Link>
      <Link
        href={`/${locale}/checkout?method=installment`}
        className="mt-3 flex w-full flex-col items-center justify-center rounded-xl bg-bog px-5 py-3 text-sm font-semibold text-white transition hover:brightness-105"
      >
        {ka ? "განვადებით ყიდვა" : "Buy in installments"}
        <span className="text-xs font-medium opacity-90">
          {ka ? "თვეში" : "from"} ~{formatCurrency(estimateMonthlyPayment(pricing.total), currency)}
          {ka ? "-დან" : "/mo"}
        </span>
      </Link>
    </div>
  );
}
