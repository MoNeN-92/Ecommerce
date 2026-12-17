"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe } from "lucide-react";

export function LanguageSwitcher({ locale }: { locale: "ka" | "en" }) {
  const pathname = usePathname() ?? `/${locale}`;
  const target = pathname.replace(/^\/(ka|en)/, locale === "ka" ? "/en" : "/ka");

  return (
    <Link
      href={target || (locale === "ka" ? "/en" : "/ka")}
      className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-border bg-white px-3 text-sm font-semibold text-ink transition hover:border-ink/25"
    >
      <Globe className="h-4 w-4" />
      {locale === "ka" ? "EN" : "KA"}
    </Link>
  );
}
