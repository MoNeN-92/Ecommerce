import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAuthSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { normalizeLocale } from "@/lib/i18n/config";
import { buildNoIndexMetadata } from "@/lib/seo/metadata";
import { CheckCircle2, XCircle } from "lucide-react";
import { syncOrderPaymentWithBog } from "@/lib/services/orders";
import { SITE_PHONE, SITE_PHONE_DISPLAY } from "@/lib/site";
import { formatCurrency, getLocaleCurrency } from "@/lib/utils";

export const metadata: Metadata = buildNoIndexMetadata("Order confirmation");

export default async function OrderConfirmationPage({
  params,
  searchParams
}: {
  params: Promise<{ locale: string; orderId: string }>;
  searchParams?: Promise<{ token?: string; payment?: string }>;
}) {
  const { locale, orderId } = await params;
  const query = await searchParams;
  const token = query?.token;
  const normalized = normalizeLocale(locale);
  const session = await getAuthSession();
  let order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, shippingAddress: true }
  });

  if (!order) {
    notFound();
  }

  const hasSessionAccess = Boolean(session?.user?.id && order.userId === session.user.id);
  const hasTokenAccess = Boolean(token && order.paymentIntentId && token === order.paymentIntentId);

  if (!hasSessionAccess && !hasTokenAccess) {
    notFound();
  }

  // Customer just came back from the bank — fetch the real status right away (the callback may arrive later).
  if (order.stripeSessionId && order.paymentStatus === "PENDING") {
    try {
      await syncOrderPaymentWithBog({ orderId: order.id });
      order = (await prisma.order.findUnique({ where: { id: orderId }, include: { items: true, shippingAddress: true } })) ?? order;
    } catch (error) {
      console.error("[order-confirmation] BOG sync failed", error);
    }
  }

  const isOnline = order.paymentProvider === "card" || order.paymentProvider === "stripe" || order.paymentProvider === "installment";
  const failed = isOnline && (order.paymentStatus === "FAILED" || (query?.payment === "failed" && order.paymentStatus !== "PAID"));

  const ka = normalized === "ka";
  const currency = getLocaleCurrency(normalized);
  const nextStep =
    order.paymentProvider === "installment" && order.paymentStatus === "PAID"
      ? ka
        ? "განვადება დამტკიცდა. ოპერატორი დაგიკავშირდება მიწოდების დასაზუსტებლად."
        : "Your installment was approved. We will contact you to arrange delivery."
      : order.paymentProvider === "installment"
      ? ka
        ? "განვადების განაცხადი მიღებულია. ჩვენი ოპერატორი მალე დაგიკავშირდება საქართველოს ბანკის განაცხადის დასასრულებლად."
        : "Your installment request was received. We will contact you shortly to complete the Bank of Georgia application."
      : order.paymentProvider === "cash"
        ? ka
          ? "ოპერატორი დაგირეკავს მიწოდების დროის დასაზუსტებლად. გადახდა მოხდება კურიერთან."
          : "We will call you to confirm the delivery time. You'll pay the courier on delivery."
        : order.paymentStatus === "PAID"
          ? ka
            ? "გადახდა წარმატებულია. ოპერატორი დაგიკავშირდება მიწოდების დასაზუსტებლად."
            : "Payment successful. We will contact you to arrange delivery."
          : ka
            ? "შეკვეთა მიღებულია. ოპერატორი დაგიკავშირდება დეტალების დასაზუსტებლად."
            : "Order received. We will contact you to confirm the details.";

  return (
    <div className="container-shell py-12 sm:py-16">
      <div className="mx-auto max-w-2xl rounded-3xl border border-border bg-white p-6 sm:p-10">
        {failed ? (
          <div className="grid h-14 w-14 place-items-center rounded-full bg-red-100">
            <XCircle className="h-8 w-8 text-red-600" />
          </div>
        ) : (
          <div className="grid h-14 w-14 place-items-center rounded-full bg-green-100">
            <CheckCircle2 className="h-8 w-8 text-green-600" />
          </div>
        )}
        <h1 className="mt-5 font-display text-3xl font-bold tracking-tight text-ink">
          {failed
            ? ka
              ? "გადახდა ვერ შესრულდა"
              : "Payment was not completed"
            : ka
              ? "მადლობა, შეკვეთა მიღებულია!"
              : "Thank you, order received!"}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {ka ? "შეკვეთის ნომერი" : "Order number"}: <span className="font-semibold text-ink">{order.orderNumber}</span>
        </p>
        <p className={`mt-5 rounded-xl px-4 py-3 text-sm leading-6 ${failed ? "bg-red-50 text-red-800" : "bg-slate-100 text-slate-700"}`}>
          {failed
            ? ka
              ? "თანხა არ ჩამოგეჭრა. შეკვეთა შენახულია: დაგვირეკე და დაგეხმარებით დასრულებაში, ან სცადე თავიდან."
              : "You were not charged. Your order is saved: call us and we'll help you finish, or try again."
            : nextStep}
        </p>

        <ul className="mt-6 divide-y divide-border border-y border-border">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-4 py-3 text-sm">
              <span className="text-ink">
                {ka ? item.nameKa : item.nameEn} <span className="text-slate-400">× {item.quantity}</span>
              </span>
              <span className="shrink-0 font-semibold text-ink">{formatCurrency(Number(item.unitPrice) * item.quantity, currency)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex justify-between text-lg font-bold text-ink">
          <span>{ka ? "სულ" : "Total"}</span>
          <span>{formatCurrency(Number(order.total), currency)}</span>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href={`/${normalized}/products`} className="inline-flex flex-1 items-center justify-center rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white">
            {ka ? "საყიდლების გაგრძელება" : "Continue shopping"}
          </Link>
          <a href={`tel:${SITE_PHONE}`} className="inline-flex flex-1 items-center justify-center rounded-xl border border-border px-5 py-3 text-sm font-semibold text-ink">
            {SITE_PHONE_DISPLAY}
          </a>
        </div>
      </div>
    </div>
  );
}
