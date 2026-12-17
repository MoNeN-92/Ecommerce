"use client";

import Link from "next/link";
import { Menu, Phone, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import type { Session } from "next-auth";
import { AuthLink } from "@/components/layout/auth-link";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { SearchBox } from "@/components/layout/search-box";
import { SiteLogo } from "@/components/shared/site-logo";
import { getSessionRole, isAdminLike } from "@/lib/auth/roles";
import { SITE_PHONE, SITE_PHONE_DISPLAY } from "@/lib/site";

const LINKS = {
  ka: [
    { path: "/products", label: "პროექტორები" },
    { path: "/products?featured=true", label: "აქციები" },
    { path: "#installments", label: "განვადება" },
    { path: "/delivery-returns-refunds", label: "მიწოდება და დაბრუნება" },
    { path: "/faq", label: "ხშირად დასმული კითხვები" },
    { path: "/about-us", label: "ჩვენ შესახებ" }
  ],
  en: [
    { path: "/products", label: "Projectors" },
    { path: "/products?featured=true", label: "Deals" },
    { path: "#installments", label: "Installments" },
    { path: "/delivery-returns-refunds", label: "Delivery & returns" },
    { path: "/faq", label: "FAQ" },
    { path: "/about-us", label: "About us" }
  ]
} as const;

export function MobileMenu({ locale, session }: { locale: "ka" | "en"; session: Session | null }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const canAccessAdmin = isAdminLike(getSessionRole(session));

  // Close the menu after navigation (e.g. #installments link on the same page).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    if (open) setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((current) => !current)}
        className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-white text-ink lg:hidden"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Portal to <body>: the sticky header uses backdrop-filter, which would otherwise trap
          this fixed overlay inside the 64px header and make it invisible. */}
      {open && typeof document !== "undefined"
        ? createPortal(
        <div className="fixed inset-0 z-[60] bg-ink/40 backdrop-blur-sm lg:hidden" role="dialog" aria-modal="true" onClick={() => setOpen(false)}>
          <div
            className="absolute inset-y-0 right-0 flex w-[88%] max-w-sm flex-col overflow-y-auto bg-white p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <SiteLogo className="h-10 w-auto rounded-lg object-cover" />
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setOpen(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5">
              <SearchBox locale={locale} className="max-w-none" />
            </div>

            <nav className="mt-4 grid gap-1">
              {LINKS[locale].map((link) => (
                <Link
                  key={link.path}
                  href={`/${locale}${link.path}`}
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-3 py-3 text-base font-medium text-ink transition hover:bg-slate-100"
                >
                  {link.label}
                </Link>
              ))}
              {canAccessAdmin ? (
                <Link href="/admin" onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 text-base font-medium text-[var(--accent)]">
                  Admin
                </Link>
              ) : null}
            </nav>

            <div className="mt-auto grid gap-3 border-t border-border pt-4">
              <a
                href={`tel:${SITE_PHONE}`}
                className="flex items-center justify-center gap-2 rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-white"
              >
                <Phone className="h-4 w-4" /> {SITE_PHONE_DISPLAY}
              </a>
              <div className="flex items-center justify-between gap-3">
                <LanguageSwitcher locale={locale} />
                <AuthLink locale={locale} session={session} />
              </div>
            </div>
          </div>
        </div>,
            document.body
          )
        : null}
    </>
  );
}
