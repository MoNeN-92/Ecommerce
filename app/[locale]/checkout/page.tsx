import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { getAuthSession } from "@/lib/auth/session";
import { normalizeLocale } from "@/lib/i18n/config";
import { buildNoIndexMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildNoIndexMetadata("Checkout");
// Reads BOG_CLIENT_ID at request time (not baked in at build).
export const dynamic = "force-dynamic";

export default async function CheckoutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const normalized = normalizeLocale(locale);
  const session = await getAuthSession();

  return (
    <div className="container-shell space-y-6 py-8 sm:py-10">
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">{normalized === "ka" ? "შეკვეთის გაფორმება" : "Checkout"}</h1>
      <CheckoutForm locale={normalized} user={session?.user} bogClientId={process.env.BOG_CLIENT_ID ?? null} />
    </div>
  );
}
