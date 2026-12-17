"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useHydrated } from "@/hooks/use-hydrated";
import { useCartStore } from "@/store/cart-store";

export function HeaderActions({ locale }: { locale: "ka" | "en" }) {
  const cartCount = useCartStore((state) => state.items.reduce((sum, item) => sum + item.quantity, 0));
  // Cart lives in localStorage — render the count only after hydration.
  const mounted = useHydrated();

  return (
    <Link
      href={`/${locale}/cart`}
      aria-label={locale === "ka" ? "კალათა" : "Cart"}
      className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-white text-ink transition hover:border-ink/25"
    >
      <ShoppingBag className="h-5 w-5" />
      {mounted && cartCount ? (
        <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--accent)] px-1 text-[11px] font-bold text-white">
          {cartCount}
        </span>
      ) : null}
    </Link>
  );
}
