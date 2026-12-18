import Link from "next/link";
import type { Session } from "next-auth";
import { Phone, Truck } from "lucide-react";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { SearchBox } from "@/components/layout/search-box";
import { HeaderActions } from "@/components/layout/header-actions";
import { AccountLink } from "@/components/layout/account-link";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { SiteLogo } from "@/components/shared/site-logo";
import { getSessionRole, isAdminLike } from "@/lib/auth/roles";
import { SITE_PHONE, SITE_PHONE_DISPLAY } from "@/lib/site";

export function getNavLinks(locale: "ka" | "en") {
  return locale === "ka"
    ? [
        { href: `/${locale}/products`, label: "პროექტორები" },
        { href: `/${locale}/products?featured=true`, label: "აქციები" },
        { href: `/${locale}#installments`, label: "განვადება" },
        { href: `/${locale}/delivery-returns-refunds`, label: "მიწოდება" },
        { href: `/${locale}/faq`, label: "კითხვები" }
      ]
    : [
        { href: `/${locale}/products`, label: "Projectors" },
        { href: `/${locale}/products?featured=true`, label: "Deals" },
        { href: `/${locale}#installments`, label: "Installments" },
        { href: `/${locale}/delivery-returns-refunds`, label: "Delivery" },
        { href: `/${locale}/faq`, label: "FAQ" }
      ];
}

export function Header({ locale, session }: { locale: "ka" | "en"; session: Session | null }) {
  const canAccessAdmin = isAdminLike(getSessionRole(session));
  const links = getNavLinks(locale);

  return (
    <header className="sticky top-0 z-40">
      {/* Announcement bar */}
      <div className="bg-ink text-white">
        <div className="container-shell flex h-9 items-center justify-between gap-4 text-xs">
          <p className="flex items-center gap-2 truncate text-slate-300">
            <Truck className="h-3.5 w-3.5 shrink-0 text-beam" />
            {locale === "ka"
              ? "თბილისში უფასო მიწოდება შეკვეთის დღესვე · განვადება საქართველოს ბანკით"
              : "Free same-day delivery in Tbilisi · Installments with Bank of Georgia"}
          </p>
          <a href={`tel:${SITE_PHONE}`} className="hidden shrink-0 items-center gap-1.5 font-semibold text-white sm:flex">
            <Phone className="h-3.5 w-3.5" /> {SITE_PHONE_DISPLAY}
          </a>
        </div>
      </div>

      <div className="border-b border-border bg-white/90 backdrop-blur-xl">
        <div className="container-shell flex h-16 items-center gap-4 lg:h-[72px]">
          <Link href={`/${locale}`} className="flex shrink-0 items-center" aria-label="Joker Shops">
            <SiteLogo priority className="h-10 w-auto rounded-lg object-cover sm:h-11" />
          </Link>

          <nav className="hidden items-center gap-1 pl-2 text-sm font-medium text-slate-600 lg:flex">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="rounded-lg px-3 py-2 transition hover:bg-slate-100 hover:text-ink">
                {link.label}
              </Link>
            ))}
            {canAccessAdmin ? (
              <Link href="/admin" className="rounded-lg px-3 py-2 text-[var(--accent)] transition hover:bg-accent-soft">
                Admin
              </Link>
            ) : null}
          </nav>

          <SearchBox locale={locale} className="ml-auto hidden max-w-xs flex-1 xl:block" />

          <div className="ml-auto flex items-center gap-2 xl:ml-0">
            <div className="hidden md:block">
              <LanguageSwitcher locale={locale} />
            </div>
            <div className="hidden lg:block">
              <AccountLink locale={locale} session={session} />
            </div>
            <HeaderActions locale={locale} />
            <MobileMenu locale={locale} session={session} />
          </div>
        </div>
      </div>
    </header>
  );
}
