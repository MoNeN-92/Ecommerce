"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Banknote, CalendarClock, CreditCard, Loader2, Lock } from "lucide-react";
import { useMemo, useState } from "react";
import { useHydrated } from "@/hooks/use-hydrated";
import { InstallmentBankLogo } from "@/components/shared/installment-bank-logo";
import { RemoteImage } from "@/components/ui/remote-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { trackEvent } from "@/lib/analytics/track";
import { DEFAULT_INSTALLMENT_BANK, estimateMonthlyPayment } from "@/lib/installment-banks";
import { loadBogSdk } from "@/lib/payments/bog-sdk";
import { cn, formatCurrency, getLocaleCurrency } from "@/lib/utils";
import { estimateLineTotal, useCartStore } from "@/store/cart-store";

type PaymentMethod = "card" | "installment" | "cash";

const CITIES = ["Tbilisi", "Batumi", "Kutaisi", "Rustavi", "Zugdidi", "Gori", "Telavi", "Poti", "Other"] as const;
const CITY_KA: Record<(typeof CITIES)[number], string> = {
  Tbilisi: "თბილისი",
  Batumi: "ბათუმი",
  Kutaisi: "ქუთაისი",
  Rustavi: "რუსთავი",
  Zugdidi: "ზუგდიდი",
  Gori: "გორი",
  Telavi: "თელავი",
  Poti: "ფოთი",
  Other: "სხვა ქალაქი / სოფელი"
};

export function CheckoutForm({
  locale,
  user,
  bogClientId
}: {
  locale: "ka" | "en";
  user?: { name?: string | null; email?: string | null; phone?: string | null } | null;
  /** BOG "Public Key" — enables the installment calculator. */
  bogClientId?: string | null;
}) {
  const ka = locale === "ka";
  const currency = getLocaleCurrency(locale);
  const router = useRouter();
  const items = useCartStore((state) => state.items);
  const clear = useCartStore((state) => state.clear);
  const pricing = useCartStore((state) => state.pricing);

  const mounted = useHydrated();
  // Initial method comes from ?method=… (product page buttons). The form only renders after hydration,
  // so reading window here does not cause a hydration mismatch.
  const [selectedMethod, setMethod] = useState<PaymentMethod>(() => {
    if (typeof window === "undefined") return "card";
    const fromUrl = new URLSearchParams(window.location.search).get("method");
    return fromUrl === "cash" || fromUrl === "installment" ? fromUrl : "card";
  });
  const [contact, setContact] = useState({ name: user?.name ?? "", phone: user?.phone ?? "", email: user?.email ?? "" });
  const [city, setCity] = useState<(typeof CITIES)[number]>("Tbilisi");
  const [otherCity, setOtherCity] = useState("");
  const [street, setStreet] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  const isTbilisi = city === "Tbilisi";
  // Pay-on-delivery is only offered in Tbilisi.
  const method: PaymentMethod = !isTbilisi && selectedMethod === "cash" ? "card" : selectedMethod;

  const errors = useMemo(() => {
    const list: Record<string, string> = {};
    if (contact.name.trim().length < 2) list.name = ka ? "შეიყვანე სახელი და გვარი" : "Enter your full name";
    if (contact.phone.replace(/\D/g, "").length < 9) list.phone = ka ? "შეიყვანე სწორი ტელეფონის ნომერი" : "Enter a valid phone number";
    if (contact.email && !/^\S+@\S+\.\S+$/.test(contact.email)) list.email = ka ? "ელფოსტა არასწორია" : "Invalid email";
    if (!isTbilisi && city === "Other" && otherCity.trim().length < 2) list.city = ka ? "მიუთითე ქალაქი" : "Enter your city";
    if (street.trim().length < 4) list.street = ka ? "მიუთითე მისამართი" : "Enter your address";
    return list;
  }, [contact, city, otherCity, street, isTbilisi, ka]);

  const methods: Array<{ id: PaymentMethod; icon: typeof CreditCard; title: string; text: string; disabled?: boolean }> = [
    {
      id: "card",
      icon: CreditCard,
      title: ka ? "ბარათით გადახდა" : "Pay by card",
      text: ka ? "Visa / Mastercard, საქართველოს ბანკის დაცული გვერდი" : "Visa / Mastercard via Bank of Georgia's secure page"
    },
    {
      id: "installment",
      icon: CalendarClock,
      title: ka ? "განვადება" : "Installments",
      text: ka ? "საქართველოს ბანკი, ონლაინ განაცხადი" : "Bank of Georgia, apply online"
    },
    {
      id: "cash",
      icon: Banknote,
      title: ka ? "გადახდა კურიერთან" : "Pay on delivery",
      text: isTbilisi ? (ka ? "ნაღდი ან ბარათი მიღებისას" : "Cash or card on delivery") : ka ? "მხოლოდ თბილისში" : "Tbilisi only",
      disabled: !isTbilisi
    }
  ];

  type CheckoutResponse = { order: { id: string }; paymentUrl?: string | null; paymentOrderId?: string | null };

  /** Creates the order on our server (and the BOG payment order). Returns null on error. */
  const placeOrder = async (loan?: { month: number; type: string }): Promise<CheckoutResponse | null> => {
    const cityValue = city === "Other" ? otherCity.trim() : city;
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale,
          items: items.map((item) => ({ productId: item.productId, quantity: item.quantity })),
          paymentProvider: method,
          installmentBank: method === "installment" ? DEFAULT_INSTALLMENT_BANK : undefined,
          installmentMonths: loan?.month,
          installmentLoanType: loan?.type,
          shippingAddress: {
            fullName: contact.name.trim(),
            phone: contact.phone.trim(),
            email: contact.email.trim(),
            country: "Georgia",
            city: cityValue,
            street: street.trim(),
            label: "Home"
          },
          guest: user ? undefined : { name: contact.name.trim(), phone: contact.phone.trim(), email: contact.email.trim() },
          notes: notes.trim() || undefined
        })
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(
          ka
            ? "შეკვეთა ვერ გაფორმდა. გადაამოწმე მონაცემები ან დაგვირეკე."
            : data.message && !String(data.message).startsWith("[")
              ? data.message
              : "Checkout failed. Please check your details or call us."
        );
        return null;
      }

      trackEvent("Purchase", {
        value: pricing.total,
        contentIds: items.map((item) => item.productId),
        numItems: pricing.count
      });
      return data as CheckoutResponse;
    } catch {
      setError(ka ? "კავშირის შეცდომა. სცადე თავიდან." : "Network error. Please try again.");
      return null;
    }
  };

  const goToResult = (data: CheckoutResponse) => {
    clear();
    if (data.paymentUrl) {
      window.location.href = data.paymentUrl;
      return;
    }
    router.push(`/${locale}/order-confirmation/${data.order.id}`);
  };

  /** Installment: the BOG calculator lets the customer pick a term, then we create the order with it. */
  const startInstallment = async () => {
    if (!bogClientId) return false;
    let sdk;
    try {
      sdk = await loadBogSdk(bogClientId);
    } catch (sdkError) {
      console.warn("BOG SDK unavailable, falling back to the bank's payment page", sdkError);
      return false;
    }

    sdk.Calculator.open({
      amount: Math.round(pricing.total * 100) / 100,
      bnpl: false,
      onClose: () => setLoading(false),
      onRequest: (selected, successCb, closeCb) => {
        void (async () => {
          const data = await placeOrder({ month: selected.month, type: selected.discount_code });
          if (!data) {
            closeCb();
            setLoading(false);
            return;
          }
          clear();
          if (data.paymentOrderId) {
            successCb(data.paymentOrderId);
          } else {
            // BOG order could not be created — the order is saved, show the confirmation page.
            closeCb();
            goToResult(data);
          }
        })();
      },
      onComplete: () => {
        // The SDK redirects to redirect_urls.success (our confirmation page).
      }
    });
    return true;
  };

  const submit = async () => {
    setTouched(true);
    if (!items.length || Object.keys(errors).length) return;

    setLoading(true);
    setError(null);

    if (method === "installment" && (await startInstallment())) {
      return; // loading is reset by the calculator callbacks
    }

    const data = await placeOrder();
    if (data) {
      goToResult(data);
      return;
    }
    setLoading(false);
  };

  if (!mounted) {
    return <div className="h-96 animate-pulse rounded-2xl bg-white" />;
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

  const fieldError = (key: string) =>
    touched && errors[key] ? <p className="mt-1.5 text-xs font-medium text-red-600">{errors[key]}</p> : null;

  const submitLabel =
    method === "installment"
      ? ka
        ? "განვადების ვადის არჩევა"
        : "Continue to installment"
      : method === "cash"
        ? ka
          ? "შეკვეთის დადასტურება"
          : "Place order"
        : ka
          ? `გადახდა · ${formatCurrency(pricing.total, currency)}`
          : `Pay · ${formatCurrency(pricing.total, currency)}`;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr] lg:items-start">
      <div className="space-y-6">
        {/* Contact & address */}
        <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
          <h2 className="text-lg font-bold text-ink">{ka ? "1. საკონტაქტო და მიწოდება" : "1. Contact & delivery"}</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink">{ka ? "სახელი და გვარი" : "Full name"}</label>
              <Input autoComplete="name" value={contact.name} onChange={(event) => setContact({ ...contact, name: event.target.value })} />
              {fieldError("name")}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink">{ka ? "ტელეფონი" : "Phone"}</label>
              <Input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="5XX XX XX XX"
                value={contact.phone}
                onChange={(event) => setContact({ ...contact, phone: event.target.value })}
              />
              {fieldError("phone")}
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-ink">
                {ka ? "ელფოსტა" : "Email"} <span className="font-normal text-slate-400">{ka ? "(არასავალდებულო)" : "(optional)"}</span>
              </label>
              <Input type="email" autoComplete="email" value={contact.email} onChange={(event) => setContact({ ...contact, email: event.target.value })} />
              {fieldError("email")}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink">{ka ? "ქალაქი" : "City"}</label>
              <Select value={city} onChange={(event) => setCity(event.target.value as (typeof CITIES)[number])}>
                {CITIES.map((item) => (
                  <option key={item} value={item}>
                    {ka ? CITY_KA[item] : item}
                  </option>
                ))}
              </Select>
              {city === "Other" ? (
                <Input className="mt-2" placeholder={ka ? "ქალაქის / სოფლის სახელი" : "City / village"} value={otherCity} onChange={(event) => setOtherCity(event.target.value)} />
              ) : null}
              {fieldError("city")}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink">{ka ? "მისამართი" : "Address"}</label>
              <Input
                autoComplete="street-address"
                placeholder={ka ? "ქუჩა, ნომერი, ბინა" : "Street, number, apt."}
                value={street}
                onChange={(event) => setStreet(event.target.value)}
              />
              {fieldError("street")}
            </div>
          </div>
          <p className={cn("mt-4 rounded-xl px-4 py-3 text-sm", isTbilisi ? "bg-green-50 text-green-800" : "bg-slate-100 text-slate-700")}>
            {isTbilisi
              ? ka
                ? "თბილისში მიწოდება უფასოა და ნივთს შეკვეთის დღესვე მიიღებ."
                : "Delivery in Tbilisi is free and same-day."
              : ka
                ? "რეგიონებში ნივთი იგზავნება წინასწარი გადახდის დღესვე."
                : "For regions, the item ships the same day after prepayment."}
          </p>
        </section>

        {/* Payment */}
        <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
          <h2 className="text-lg font-bold text-ink">{ka ? "2. გადახდის მეთოდი" : "2. Payment method"}</h2>
          <div className="mt-5 grid gap-3" role="radiogroup">
            {methods.map((item) => {
              const selected = method === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={item.disabled}
                  onClick={() => setMethod(item.id)}
                  className={cn(
                    "flex items-center gap-4 rounded-xl border-2 p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-50",
                    selected
                      ? item.id === "installment"
                        ? "border-bog bg-[#fff6ee]"
                        : "border-ink bg-slate-50"
                      : "border-border hover:border-ink/25"
                  )}
                >
                  <span
                    className={cn(
                      "grid h-5 w-5 shrink-0 place-items-center rounded-full border-2",
                      selected ? (item.id === "installment" ? "border-bog" : "border-ink") : "border-slate-300"
                    )}
                  >
                    {selected ? <span className={cn("h-2.5 w-2.5 rounded-full", item.id === "installment" ? "bg-bog" : "bg-ink")} /> : null}
                  </span>
                  <item.icon className="h-5 w-5 shrink-0 text-slate-600" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink">{item.title}</span>
                    <span className="block text-xs text-slate-500">{item.text}</span>
                  </span>
                  {item.id === "installment" ? <InstallmentBankLogo bankId={DEFAULT_INSTALLMENT_BANK} className="hidden sm:inline-flex [&_svg]:h-7" /> : null}
                </button>
              );
            })}
          </div>

          {method === "installment" ? (
            <div className="mt-4 rounded-xl border border-bog/30 bg-[#fff6ee] p-4">
              <p className="text-sm text-ink">
                {ka ? "სავარაუდოდ თვეში" : "From approx."}{" "}
                <strong>~{formatCurrency(estimateMonthlyPayment(pricing.total), currency)}</strong>
                {ka ? "-დან" : " per month"}
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-600">
                {ka
                  ? "შემდეგ ფანჯარაში საქართველოს ბანკის კალკულატორში აირჩევ ვადას და ნახავ ზუსტ ყოველთვიურ გადასახადს. განაცხადი ონლაინ ივსება, ბანკში მისვლა არ გჭირდება."
                  : "Next, Bank of Georgia's calculator lets you pick a term and see the exact monthly payment. You apply online, no branch visit needed."}
              </p>
            </div>
          ) : null}

          <div className="mt-5">
            <label className="mb-1.5 block text-sm font-medium text-ink">
              {ka ? "კომენტარი" : "Note"} <span className="font-normal text-slate-400">{ka ? "(არასავალდებულო)" : "(optional)"}</span>
            </label>
            <Textarea rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} />
          </div>
        </section>
      </div>

      {/* Summary */}
      <aside className="rounded-2xl border border-border bg-white p-5 sm:p-6 lg:sticky lg:top-32">
        <h2 className="text-lg font-bold text-ink">{ka ? "შეკვეთა" : "Your order"}</h2>
        <ul className="mt-4 divide-y divide-border">
          {items.map((item) => (
            <li key={item.productId} className="flex gap-3 py-3">
              <RemoteImage src={item.image} alt={item.name} width={64} height={64} sizes="64px" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-medium text-ink">{item.name}</p>
                <p className="text-xs text-slate-500">× {item.quantity}</p>
              </div>
              <p className="shrink-0 text-right text-sm font-semibold text-ink">
                {formatCurrency(estimateLineTotal(item), currency)}
                {item.bundlePrice != null && item.bundleQuantity ? (
                  <span className="block text-[11px] font-medium text-green-700">{ka ? "ერთად ყიდვის ფასი" : "Bundle price"}</span>
                ) : null}
              </p>
            </li>
          ))}
        </ul>
        <dl className="mt-2 space-y-2 border-t border-border pt-4 text-sm text-slate-600">
          <div className="flex justify-between">
            <dt>{ka ? "მიწოდება" : "Delivery"}</dt>
            <dd>{pricing.shipping > 0 ? formatCurrency(pricing.shipping, currency) : ka ? "უფასო" : "Free"}</dd>
          </div>
          {pricing.discount > 0 ? (
            <div className="flex justify-between text-green-700">
              <dt>{ka ? "ფასდაკლებით დაზოგე" : "You save"}</dt>
              <dd>{formatCurrency(pricing.discount, currency)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between pt-1 text-lg font-bold text-ink">
            <dt>{ka ? "სულ" : "Total"}</dt>
            <dd>{formatCurrency(pricing.total, currency)}</dd>
          </div>
        </dl>

        {error ? <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
        {touched && Object.keys(errors).length ? (
          <p className="mt-4 text-sm text-red-600">{ka ? "შეავსე მონიშნული ველები." : "Please fill in the highlighted fields."}</p>
        ) : null}

        <Button size="lg" variant={method === "installment" ? "bog" : "primary"} onClick={submit} disabled={loading} className="mt-5 w-full">
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
          {loading ? (ka ? "მუშავდება..." : "Processing...") : submitLabel}
        </Button>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-500">
          <Lock className="h-3.5 w-3.5" /> {ka ? "მონაცემები დაცულია" : "Your data is protected"}
        </p>
        <p className="mt-2 text-center text-xs text-slate-400">
          {ka ? "შეკვეთით ეთანხმები " : "By ordering you accept the "}
          <Link href={`/${locale}/terms-of-service`} className="underline">
            {ka ? "მომსახურების პირობებს" : "terms of service"}
          </Link>
        </p>
      </aside>
    </div>
  );
}
