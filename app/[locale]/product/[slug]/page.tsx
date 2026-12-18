import { notFound } from "next/navigation";
import Link from "next/link";
import { Banknote, CalendarClock, ChevronRight, PhoneCall, Truck } from "lucide-react";
import { ProductSharePanel } from "@/components/product/product-share-panel";
import { JsonLd } from "@/components/seo/json-ld";
import { ProductActions } from "@/components/product/product-actions";
import { AccessoryPicker } from "@/components/product/accessory-picker";
import { getAccessoryOffers } from "@/lib/services/bundles";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductGrid } from "@/components/product/product-grid";
import { estimateMonthlyPayment, MAX_INSTALLMENT_MONTHS } from "@/lib/installment-banks";
import { buildProductMetadata } from "@/lib/seo/metadata";
import { getProductBySlug, getRelatedProducts } from "@/lib/services/catalog";
import { normalizeLocale } from "@/lib/i18n/config";
import { SITE_NAME, SITE_PHONE, SITE_PHONE_DISPLAY, SITE_URL } from "@/lib/site";
import { formatCurrency, getLocaleCurrency } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const normalized = normalizeLocale(locale);
  const product = await getProductBySlug(normalized, slug);

  if (!product) {
    return {};
  }

  return buildProductMetadata({
    locale: normalized,
    title: product.metaTitle || product.name,
    description: product.metaDescription || product.description,
    path: `/${normalized}/product/${product.slug}`,
    images: product.images,
    keywords: product.keywords
  });
}

export default async function ProductPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const normalized = normalizeLocale(locale);
  const product = await getProductBySlug(normalized, slug);

  if (!product) {
    notFound();
  }

  const [related, accessories] = await Promise.all([
    getRelatedProducts(normalized, product.slug, product.categorySlug),
    getAccessoryOffers(product.id, normalized)
  ]);
  const installmentEstimate = estimateMonthlyPayment(product.price);
  const currency = getLocaleCurrency(normalized);
  const ka = normalized === "ka";
  const productUrl = `${SITE_URL}/${normalized}/product/${product.slug}`;
  const quickFacts =
    normalized === "ka"
      ? [
          { label: "ბრენდი", value: product.brand },
          { label: "კატეგორია", value: product.categoryName },
          { label: "კოდი", value: product.sku }
        ]
      : [
          { label: "Brand", value: product.brand },
          { label: "Category", value: product.categoryName },
          { label: "SKU", value: product.sku }
        ];
  const faqItems =
    normalized === "ka"
      ? [
          {
            question: "შესაძლებელია ონლაინ ყიდვა?",
            answer: "დიახ, პროდუქტის შეძენა შესაძლებელია ონლაინ გადახდით პირდაპირ შეკვეთის გაფორმების გვერდიდან."
          },
          {
            question: "როგორია მიწოდების პირობები?",
            answer:
              "თბილისში საკურიერო მომსახურება უფასოა და შეკვეთის დღესვე ბარდებათ ნივთი, შესაძლებელია კურიერთან გადახდაც. რეგიონებში გაგზავნის შემთხვევაში ჯერ გადახდა უნდა განხორციელდეს და გადახდის დღესვე იგზავნება ნივთი."
          },
          {
            question: "აქვს თუ არა ონლაინ განვადება?",
            answer: product.installmentAvailable
              ? `დიახ, ამ პროდუქტზე შესაძლებელია ონლაინ განვადების მოთხოვნა. საქართველოს ბანკით, ${MAX_INSTALLMENT_MONTHS} თვემდე ვადით. სავარაუდო თვიური გადასახადი დაახლოებით ${installmentEstimate.toFixed(2)} ლარიდან იწყება, საბოლოო პირობებს ბანკი განსაზღვრავს.`
              : "არა, ამ პროდუქტზე ონლაინ განვადება ამ ეტაპზე გამორთულია."
          }
        ]
      : [
          {
            question: "Can I buy this product online?",
            answer: "Yes, this product can be ordered online and paid for directly from the checkout page."
          },
          {
            question: "What are the delivery conditions?",
            answer:
              "Courier delivery in Tbilisi is free and the item is delivered on the same day. Payment to the courier is also available. For regional shipments, payment must be completed first and the item is dispatched on the same day."
          },
          {
            question: "Are online installments available?",
            answer: product.installmentAvailable
              ? `Yes, online installment requests are enabled for this product. Installments are offered by Bank of Georgia for up to ${MAX_INSTALLMENT_MONTHS} months, starting at roughly ${installmentEstimate.toFixed(2)} GEL per month. Final terms are set by the bank.`
              : "No, online installments are currently disabled for this product."
          }
        ];

  const perks = ka
    ? [
        { icon: Truck, title: "უფასო მიწოდება თბილისში", text: "შეკვეთის დღესვე. რეგიონებში: წინასწარი გადახდით, იმავე დღეს გაიგზავნება." },
        { icon: Banknote, title: "გადახდა კურიერთან", text: "თბილისში შეგიძლია გადაიხადო ნივთის მიღებისას." },
        ...(product.installmentAvailable
          ? [{ icon: CalendarClock, title: "ონლაინ განვადება", text: "საქართველოს ბანკით, ბანკში მისვლის გარეშე." }]
          : [])
      ]
    : [
        { icon: Truck, title: "Free delivery in Tbilisi", text: "Same day. Regions: prepaid, dispatched the same day." },
        { icon: Banknote, title: "Pay on delivery", text: "In Tbilisi you can pay when you receive it." },
        ...(product.installmentAvailable
          ? [{ icon: CalendarClock, title: "Online installments", text: "With Bank of Georgia, no branch visit needed." }]
          : [])
      ];
  const specEntries = Object.entries(product.specs ?? {});

  return (
    <div className="pb-6">
      {/* Breadcrumbs */}
      <nav className="container-shell flex items-center gap-1 overflow-hidden py-4 text-xs text-slate-500" aria-label="Breadcrumb">
        <Link href={`/${normalized}`} className="shrink-0 hover:text-ink">{ka ? "მთავარი" : "Home"}</Link>
        <ChevronRight className="h-3 w-3 shrink-0" />
        <Link href={`/${normalized}/products`} className="shrink-0 hover:text-ink">{ka ? "პროექტორები" : "Projectors"}</Link>
        <ChevronRight className="h-3 w-3 shrink-0" />
        <span className="truncate text-ink">{product.name}</span>
      </nav>

      <div className="container-shell grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(340px,440px)] lg:items-start">
        <div className="min-w-0">
          <ProductGallery images={product.images} alt={product.name} />
        </div>

        <aside className="min-w-0 lg:sticky lg:top-32">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{product.brand}</p>
          <h1 className="mt-2 font-display text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl">{product.name}</h1>
          {product.shortDescription ? <p className="mt-3 text-base leading-7 text-slate-600">{product.shortDescription}</p> : null}

          <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-3xl font-extrabold text-ink">{formatCurrency(product.price, currency)}</span>
            {product.compareAtPrice ? (
              <span className="text-lg text-slate-400 line-through">{formatCurrency(product.compareAtPrice, currency)}</span>
            ) : null}
            <span className={`ml-auto inline-flex items-center gap-1.5 text-sm font-medium ${product.stock > 0 ? "text-green-700" : "text-red-600"}`}>
              <span className={`h-2 w-2 rounded-full ${product.stock > 0 ? "bg-green-500" : "bg-red-500"}`} />
              {product.stock > 0 ? (ka ? "მარაგშია" : "In stock") : ka ? "ამოწურულია" : "Out of stock"}
            </span>
          </div>

          <div className="mt-6">
            {product.stock > 0 ? <AccessoryPicker productId={product.id} offers={accessories} locale={normalized} /> : null}
            <div className={accessories.length && product.stock > 0 ? "mt-4" : undefined}>
              <ProductActions product={product} locale={normalized} trackView accessories={accessories} />
            </div>
          </div>

          <ul className="mt-6 divide-y divide-border rounded-2xl border border-border bg-white">
            {perks.map((perk) => (
              <li key={perk.title} className="flex gap-3 p-4">
                <perk.icon className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                <div>
                  <p className="text-sm font-semibold text-ink">{perk.title}</p>
                  <p className="mt-0.5 text-sm leading-6 text-slate-600">{perk.text}</p>
                </div>
              </li>
            ))}
          </ul>

          <a
            href={`tel:${SITE_PHONE}`}
            className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-slate-100 px-4 py-3 text-sm transition hover:bg-slate-200"
          >
            <span className="text-slate-600">{ka ? "კითხვა გაქვს? დაგვირეკე" : "Questions? Call us"}</span>
            <span className="flex items-center gap-1.5 font-semibold text-ink">
              <PhoneCall className="h-4 w-4" /> {SITE_PHONE_DISPLAY}
            </span>
          </a>

          <div className="mt-4">
            <ProductSharePanel locale={normalized} title={product.name} url={productUrl} />
          </div>
        </aside>
      </div>

      {/* Details */}
      <div className="container-shell mt-14 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(340px,440px)]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-white p-6">
            <h2 className="text-xl font-bold text-ink">{ka ? "აღწერა" : "Description"}</h2>
            <p className="mt-4 whitespace-pre-line text-base leading-8 text-slate-700">{product.description}</p>
          </section>

          <section className="rounded-2xl border border-border bg-white p-6">
            <h2 className="text-xl font-bold text-ink">{ka ? "ხშირად დასმული კითხვები" : "FAQ"}</h2>
            <div className="mt-4 divide-y divide-border">
              {faqItems.map((item) => (
                <details key={item.question} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-ink">
                    {item.question}
                    <ChevronRight className="h-4 w-4 shrink-0 transition group-open:rotate-90" />
                  </summary>
                  <p className="mt-3 text-sm leading-7 text-slate-600">{item.answer}</p>
                </details>
              ))}
            </div>
          </section>
        </div>

        <section className="h-fit rounded-2xl border border-border bg-white p-6">
            <h2 className="text-xl font-bold text-ink">{ka ? "მახასიათებლები" : "Specifications"}</h2>
            <dl className="mt-4 divide-y divide-border text-sm">
              {quickFacts.map((item) => (
                <div key={item.label} className="flex justify-between gap-6 py-3">
                  <dt className="text-slate-500">{item.label}</dt>
                  <dd className="text-right font-medium text-ink">{item.value}</dd>
                </div>
              ))}
              {specEntries.map(([key, value]) => (
                <div key={key} className="flex justify-between gap-6 py-3">
                  <dt className="capitalize text-slate-500">{key}</dt>
                  <dd className="text-right font-medium text-ink">{String(value)}</dd>
                </div>
              ))}
            </dl>
        </section>
      </div>

      {related.length ? (
        <section className="container-shell mt-16 space-y-6">
          <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">{ka ? "სხვა პროექტორები" : "More projectors"}</h2>
          <ProductGrid products={related} locale={normalized} />
        </section>
      ) : null}

      {/* Mobile sticky buy bar */}
      <ProductActions product={product} locale={normalized} variant="sticky" accessories={accessories} />
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'WebPage',
            name: product.name,
            description: product.description,
            url: productUrl,
            inLanguage: normalized,
            isPartOf: {
              '@type': 'WebSite',
              name: SITE_NAME,
              url: SITE_URL
            }
          },
          {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: product.name,
            image: product.images,
            description: product.description,
            sku: product.sku,
            brand: { '@type': 'Brand', name: product.brand },
            category: product.categoryName,
            ...(product.reviewCount > 0
              ? {
                  aggregateRating: {
                    '@type': 'AggregateRating',
                    ratingValue: Number(product.ratingAverage.toFixed(1)),
                    reviewCount: product.reviewCount
                  }
                }
              : {}),
            offers: {
              '@type': 'Offer',
              priceCurrency: 'GEL',
              price: product.price,
              availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
              url: productUrl,
              seller: {
                '@type': 'Organization',
                name: SITE_NAME
              }
            }
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: normalized === 'ka' ? 'მთავარი' : 'Home', item: `${SITE_URL}/${normalized}` },
              { '@type': 'ListItem', position: 2, name: product.categoryName, item: `${SITE_URL}/${normalized}/category/${product.categorySlug}` },
              { '@type': 'ListItem', position: 3, name: product.name, item: productUrl }
            ]
          },
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: faqItems.map((item) => ({
              '@type': 'Question',
              name: item.question,
              acceptedAnswer: {
                '@type': 'Answer',
                text: item.answer
              }
            }))
          }
        ]}
      />
    </div>
  );
}
