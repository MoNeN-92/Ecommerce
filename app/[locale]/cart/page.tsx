import type { Metadata } from "next";
import { CartList } from "@/components/cart/cart-list";
import { CartSummary } from "@/components/cart/cart-summary";
import { normalizeLocale } from "@/lib/i18n/config";
import { buildNoIndexMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildNoIndexMetadata("Cart");

export default async function CartPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const normalized = normalizeLocale(locale);

  return (
    <div className="container-shell py-8 sm:py-10">
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">{normalized === "ka" ? "კალათა" : "Cart"}</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
        <CartList locale={normalized} />
        <CartSummary locale={normalized} />
      </div>
    </div>
  );
}
