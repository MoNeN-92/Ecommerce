import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  Briefcase,
  CalendarClock,
  Clapperboard,
  Gamepad2,
  Maximize,
  MonitorPlay,
  PhoneCall,
  Sun,
  Truck
} from "lucide-react";
import { ProductGrid } from "@/components/product/product-grid";
import { SaleBadge } from "@/components/product/sale-badge";
import { JsonLd } from "@/components/seo/json-ld";
import { InstallmentBankLogo } from "@/components/shared/installment-bank-logo";
import { RemoteImage } from "@/components/ui/remote-image";
import { estimateMonthlyPayment } from "@/lib/installment-banks";
import { getFeaturedContent } from "@/lib/services/catalog";
import { normalizeLocale } from "@/lib/i18n/config";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { SITE_NAME, SITE_PHONE, SITE_PHONE_DISPLAY, SITE_URL } from "@/lib/site";
import { formatCurrency, getLocaleCurrency } from "@/lib/utils";

export const revalidate = 300;

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const normalized = normalizeLocale(locale);
  const title =
    normalized === "ka" ? "პროექტორები საქართველოში | განვადებით და უფასო მიწოდებით" : "Projectors in Georgia | Installments & free delivery";
  const description =
    normalized === "ka"
      ? "იყიდე პროექტორი სახლის კინოსთვის, ოფისისა და თამაშისთვის. უფასო მიწოდება თბილისში შეკვეთის დღესვე და ონლაინ განვადება საქართველოს ბანკით."
      : "Buy a projector for home cinema, office or gaming. Free same-day delivery in Tbilisi and online installments with Bank of Georgia.";

  return buildPageMetadata({
    locale: normalized,
    title,
    description,
    path: `/${normalized}`,
    keywords:
      normalized === "ka"
        ? ["პროექტორი", "პროექტორები", "სახლის კინო", "პროექტორი განვადებით", "4K პროექტორი", "მინი პროექტორი"]
        : ["projector", "projectors Georgia", "home cinema", "projector installments", "4K projector", "mini projector"]
  });
}

const COPY = {
  ka: {
    heroEyebrow: "სახლის კინო ნებისმიერ კედელზე",
    heroTitle: "დიდი ეკრანი. პატარა ფასი. განვადებით.",
    heroBody:
      "შეარჩიე პროექტორი ფილმებისთვის, ფეხბურთისთვის, თამაშისა და პრეზენტაციებისთვის. თბილისში მოგიტანთ შეკვეთის დღესვე, უფასოდ.",
    ctaShop: "პროექტორების ნახვა",
    ctaInstallment: "როგორ მუშაობს განვადება",
    trust: [
      { icon: Truck, title: "უფასო მიწოდება", text: "თბილისში შეკვეთის დღესვე" },
      { icon: CalendarClock, title: "ონლაინ განვადება", text: "საქართველოს ბანკით, სახლიდან" },
      { icon: Banknote, title: "გადახდა კურიერთან", text: "თბილისში, ნივთის მიღებისას" },
      { icon: PhoneCall, title: "უფასო კონსულტაცია", text: "დაგვირეკე და შეგირჩევთ" }
    ],
    productsEyebrow: "კატალოგი",
    productsTitle: "ჩვენი პროექტორები",
    seeAll: "ყველას ნახვა",
    useCaseTitle: "რისთვის გჭირდება პროექტორი?",
    useCaseBody: "სწორი არჩევანი დამოკიდებულია ოთახზე, განათებასა და იმაზე, რას უყურებ.",
    useCases: [
      {
        icon: Clapperboard,
        title: "სახლის კინო",
        text: "ფილმები და სერიალები ბნელ ოთახში. ეძებე Full HD ან 4K რეზოლუცია და კარგი კონტრასტი."
      },
      {
        icon: Gamepad2,
        title: "თამაში და სპორტი",
        text: "PlayStation, Xbox და ფეხბურთი დიდ ეკრანზე. მნიშვნელოვანია დაბალი შეყოვნება (input lag)."
      },
      {
        icon: Briefcase,
        title: "ოფისი და სწავლა",
        text: "პრეზენტაციები განათებულ ოთახში. აქ მთავარია მაღალი სიკაშკაშე (ANSI ლუმენი)."
      }
    ],
    specsTitle: "3 რამ, რაც უნდა იცოდე ყიდვამდე",
    specs: [
      {
        icon: Sun,
        title: "სიკაშკაშე (ANSI ლუმენი)",
        text: "ბნელი ოთახისთვის საკმარისია ნაკლებიც, განათებული ოთახისთვის მეტი ლუმენი გჭირდება. ყურადღება მიაქციე ANSI-ს და არა „LED ლუმენს“."
      },
      {
        icon: MonitorPlay,
        title: "რეზოლუცია",
        text: "Full HD (1080p) კარგი სტარტია. 4K-ს მხარდაჭერა უფრო მკვეთრ სურათს იძლევა დიდ ეკრანზე."
      },
      {
        icon: Maximize,
        title: "ეკრანის ზომა და მანძილი",
        text: "რაც უფრო შორს დგას პროექტორი კედლიდან, მით დიდია სურათი. გადაამოწმე, რამდენ მანძილზე გაქვს ადგილი."
      }
    ],
    installmentEyebrow: "განვადება",
    installmentTitle: "იყიდე ახლა, გადაიხადე ნაწილ-ნაწილ",
    installmentBody: "განვადების განაცხადი ონლაინ, საქართველოს ბანკის მეშვეობით. ბანკში მისვლა არ გჭირდება.",
    installmentSteps: [
      { title: "აირჩიე პროექტორი", text: "დააჭირე ღილაკს „განვადებით ყიდვა“ პროდუქტის გვერდზე." },
      { title: "შეავსე განაცხადი", text: "აირჩიე ვადა და დაადასტურე საქართველოს ბანკის გვერდზე." },
      { title: "მიიღე ნივთი", text: "დამტკიცების შემდეგ პროექტორს მოგიტანთ მისამართზე." }
    ],
    installmentNote: "საბოლოო პირობებს, მათ შორის ვადასა და ყოველთვიურ გადასახადს, საქართველოს ბანკი განსაზღვრავს.",
    dealsTitle: "აქციები",
    helpTitle: "ვერ გადაწყვიტე, რომელი აიღო?",
    helpBody: "დაგვირეკე, გვითხარი ოთახის ზომა და რისთვის გინდა. შეგირჩევთ შენთვის საუკეთესოს.",
    from: "-დან",
    perMonth: "თვეში",
    view: "ნახვა"
  },
  en: {
    heroEyebrow: "Home cinema on any wall",
    heroTitle: "Big screen. Small price. In installments.",
    heroBody:
      "Pick a projector for movies, football, gaming and presentations. Free same-day delivery in Tbilisi.",
    ctaShop: "Browse projectors",
    ctaInstallment: "How installments work",
    trust: [
      { icon: Truck, title: "Free delivery", text: "Same day in Tbilisi" },
      { icon: CalendarClock, title: "Online installments", text: "With Bank of Georgia" },
      { icon: Banknote, title: "Pay on delivery", text: "In Tbilisi, when you receive it" },
      { icon: PhoneCall, title: "Free advice", text: "Call us and we'll help you choose" }
    ],
    productsEyebrow: "Catalog",
    productsTitle: "Our projectors",
    seeAll: "See all",
    useCaseTitle: "What do you need a projector for?",
    useCaseBody: "The right choice depends on your room, its lighting and what you watch.",
    useCases: [
      { icon: Clapperboard, title: "Home cinema", text: "Movies and series in a dark room. Look for Full HD or 4K and good contrast." },
      { icon: Gamepad2, title: "Gaming & sports", text: "PlayStation, Xbox and football on a big screen. Low input lag matters." },
      { icon: Briefcase, title: "Office & study", text: "Presentations in a lit room. High brightness (ANSI lumens) is key." }
    ],
    specsTitle: "3 things to know before you buy",
    specs: [
      {
        icon: Sun,
        title: "Brightness (ANSI lumens)",
        text: "A dark room needs less, a bright room needs more. Compare ANSI lumens, not \"LED lumens\"."
      },
      { icon: MonitorPlay, title: "Resolution", text: "Full HD (1080p) is a good start. 4K support gives a sharper picture on a big screen." },
      {
        icon: Maximize,
        title: "Screen size & distance",
        text: "The farther the projector is from the wall, the bigger the picture. Check how much space you have."
      }
    ],
    installmentEyebrow: "Installments",
    installmentTitle: "Buy now, pay in parts",
    installmentBody: "Apply online through Bank of Georgia. No need to visit a branch.",
    installmentSteps: [
      { title: "Choose a projector", text: "Tap \"Buy in installments\" on the product page." },
      { title: "Apply online", text: "Pick a term and confirm on Bank of Georgia's page." },
      { title: "Get it delivered", text: "Once approved, we deliver the projector to your address." }
    ],
    installmentNote: "Final terms, including the period and monthly payment, are set by Bank of Georgia.",
    dealsTitle: "Deals",
    helpTitle: "Not sure which one to get?",
    helpBody: "Call us, tell us your room size and what you want it for. We'll find the right one.",
    from: "",
    perMonth: "/mo from",
    view: "View"
  }
} as const;

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const normalized = normalizeLocale(locale);
  const c = COPY[normalized];
  const currency = getLocaleCurrency(normalized);
  const content = await getFeaturedContent(normalized);
  const spotlight = content.featuredProducts[0] ?? content.trendingProducts[0];
  const deals = content.featuredProducts.filter((product) => product.compareAtPrice && product.compareAtPrice > product.price);

  return (
    <div className="pb-4">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: normalized === "ka" ? "პროექტორები" : "Projectors",
            url: `${SITE_URL}/${normalized}`,
            isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL }
          },
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            itemListElement: content.trendingProducts.map((product, index) => ({
              "@type": "ListItem",
              position: index + 1,
              url: `${SITE_URL}/${normalized}/product/${product.slug}`,
              name: product.name
            }))
          }
        ]}
      />

      {/* HERO */}
      <section className="cinema overflow-hidden">
        <div className="container-shell grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1.5 text-xs font-semibold text-beam ring-1 ring-white/10">
              <span className="h-1.5 w-1.5 rounded-full bg-beam" /> {c.heroEyebrow}
            </p>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              <span className="text-gradient">{c.heroTitle}</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-300 sm:text-lg sm:leading-8">{c.heroBody}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href={`/${normalized}/products`}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-6 py-4 text-base font-semibold text-white shadow-glow transition hover:brightness-110"
              >
                {c.ctaShop} <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#installments"
                className="inline-flex items-center justify-center rounded-xl bg-white/5 px-6 py-4 text-base font-semibold text-white ring-1 ring-white/15 transition hover:bg-white/10"
              >
                {c.ctaInstallment}
              </a>
            </div>
          </div>

          {spotlight ? (
            <Link href={`/${normalized}/product/${spotlight.slug}`} className="group relative block">
              <div className="beam absolute -left-24 top-1/2 h-[140%] w-[140%] -translate-y-1/2 opacity-70" aria-hidden="true" />
              <div className="relative overflow-hidden rounded-3xl bg-white/[0.04] p-3 ring-1 ring-white/10 backdrop-blur">
                <div className="relative overflow-hidden rounded-2xl bg-ink-800">
                  <SaleBadge price={spotlight.price} compareAtPrice={spotlight.compareAtPrice} />
                  <RemoteImage
                    src={spotlight.image}
                    alt={spotlight.name}
                    width={820}
                    height={620}
                    sizes="(max-width: 1024px) 100vw, 45vw"
                    className="aspect-[4/3] w-full object-cover transition duration-700 group-hover:scale-[1.03]"
                    priority
                  />
                </div>
                <div className="flex items-end justify-between gap-4 px-2 pb-1 pt-4">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{spotlight.brand}</p>
                    <p className="mt-1 truncate text-lg font-semibold text-white">{spotlight.name}</p>
                    {spotlight.installmentAvailable ? (
                      <p className="mt-1 text-sm text-slate-400">
                        {normalized === "ka" ? c.perMonth : "Installments"} ~{formatCurrency(estimateMonthlyPayment(spotlight.price), currency)}
                        {c.from}
                      </p>
                    ) : null}
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-2xl font-bold text-white">{formatCurrency(spotlight.price, currency)}</p>
                    {spotlight.compareAtPrice ? (
                      <p className="text-sm text-slate-500 line-through">{formatCurrency(spotlight.compareAtPrice, currency)}</p>
                    ) : null}
                  </div>
                </div>
              </div>
            </Link>
          ) : null}
        </div>

        {/* Trust strip */}
        <div className="border-t border-white/10">
          <div className="container-shell grid grid-cols-2 gap-px py-2 lg:grid-cols-4">
            {c.trust.map((item) => (
              <div key={item.title} className="flex items-center gap-3 px-1 py-4 sm:px-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/5 ring-1 ring-white/10">
                  <item.icon className="h-5 w-5 text-beam" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">{item.title}</p>
                  <p className="text-xs leading-5 text-slate-400">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRODUCTS */}
      <section className="container-shell py-14 sm:py-20">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">{c.productsEyebrow}</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">{c.productsTitle}</h2>
          </div>
          <Link href={`/${normalized}/products`} className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-ink hover:text-[var(--accent)]">
            {c.seeAll} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <ProductGrid products={content.trendingProducts} locale={normalized} />
      </section>

      {/* USE CASES */}
      <section className="container-shell">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">{c.useCaseTitle}</h2>
          <p className="mt-3 text-base leading-7 text-slate-600">{c.useCaseBody}</p>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {c.useCases.map((item) => (
            <Link
              key={item.title}
              href={`/${normalized}/products`}
              className="group rounded-2xl border border-border bg-white p-6 transition hover:border-[var(--accent)]/40 hover:shadow-soft"
            >
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-accent-soft">
                <item.icon className="h-6 w-6 text-[var(--accent)]" />
              </span>
              <h3 className="mt-5 text-lg font-semibold text-ink">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{item.text}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)]">
                {c.view} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* INSTALLMENTS */}
      <section id="installments" className="container-shell scroll-mt-28 py-14 sm:py-20">
        <div className="overflow-hidden rounded-3xl border border-[#ff6a00]/20 bg-gradient-to-br from-[#fff6ee] to-white">
          <div className="grid gap-10 p-6 sm:p-10 lg:grid-cols-[0.9fr_1.1fr] lg:p-12">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-bog">{c.installmentEyebrow}</p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">{c.installmentTitle}</h2>
              <p className="mt-4 text-base leading-7 text-slate-600">{c.installmentBody}</p>
              <InstallmentBankLogo bankId="Bank of Georgia" className="mt-6" />
              <p className="mt-6 text-xs leading-5 text-slate-500">{c.installmentNote}</p>
            </div>
            <ol className="grid gap-4">
              {c.installmentSteps.map((step, index) => (
                <li key={step.title} className="flex gap-4 rounded-2xl bg-white p-5 ring-1 ring-black/5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-bog text-base font-bold text-white">{index + 1}</span>
                  <div>
                    <p className="font-semibold text-ink">{step.title}</p>
                    <p className="mt-1 text-sm leading-6 text-slate-600">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* BUYING GUIDE */}
      <section className="container-shell">
        <h2 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">{c.specsTitle}</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {c.specs.map((item) => (
            <div key={item.title} className="rounded-2xl border border-border bg-white p-6">
              <item.icon className="h-6 w-6 text-ink" />
              <h3 className="mt-4 font-semibold text-ink">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* DEALS */}
      {deals.length ? (
        <section className="container-shell py-14 sm:py-20">
          <div className="mb-8 flex items-end justify-between gap-4">
            <h2 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">{c.dealsTitle}</h2>
            <Link
              href={`/${normalized}/products?featured=true`}
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-ink hover:text-[var(--accent)]"
            >
              {c.seeAll} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <ProductGrid products={deals} locale={normalized} />
        </section>
      ) : (
        <div className="py-8" />
      )}

      {/* HELP CTA */}
      <section className="container-shell">
        <div className="cinema flex flex-col items-start justify-between gap-6 overflow-hidden rounded-3xl p-8 sm:p-10 md:flex-row md:items-center">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-bold sm:text-3xl">{c.helpTitle}</h2>
            <p className="mt-3 text-slate-300">{c.helpBody}</p>
          </div>
          <a
            href={`tel:${SITE_PHONE}`}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-6 py-4 text-base font-semibold text-ink transition hover:bg-slate-100"
          >
            <PhoneCall className="h-5 w-5" /> {SITE_PHONE_DISPLAY}
          </a>
        </div>
      </section>
    </div>
  );
}
