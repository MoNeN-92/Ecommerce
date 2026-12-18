"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { SaleBadge } from "@/components/product/sale-badge";
import { RemoteImage } from "@/components/ui/remote-image";
import { estimateMonthlyPayment } from "@/lib/installment-banks";
import { cn, formatCurrency, getLocaleCurrency } from "@/lib/utils";
import type { ProductCardItem } from "@/types";

const INTERVAL_MS = 10_000;

/**
 * Home hero carousel. Shows products marked "featured" in the admin
 * ("მთავარი გვერდის კარუსელში გამოჩნდეს"). Auto-advances every 10 s; arrows, dots,
 * swipe and keyboard arrows switch manually. Pauses on hover/focus and when the tab is hidden.
 */
export function HeroCarousel({ products, locale }: { products: ProductCardItem[]; locale: "ka" | "en" }) {
  const ka = locale === "ka";
  const currency = getLocaleCurrency(locale);
  const count = products.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count]);
  const prev = () => go(index - 1);
  const next = useCallback(() => go(index + 1), [go, index]);

  // Timer restarts after every slide change (manual or automatic).
  useEffect(() => {
    if (count < 2 || paused) return;
    const timer = window.setTimeout(next, INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [index, paused, count, next]);

  useEffect(() => {
    const onVisibility = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  if (!count) return null;

  return (
    <div
      // min-w-0: otherwise the grid column grows to the width of ALL slides.
      className="group relative min-w-0"
      role="region"
      aria-roledescription="carousel"
      aria-label={ka ? "რჩეული პროექტორები" : "Featured projectors"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") prev();
        if (event.key === "ArrowRight") next();
      }}
      onTouchStart={(event) => {
        touchStartX.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        if (touchStartX.current === null) return;
        const delta = (event.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(delta) > 40) {
          if (delta < 0) next();
          else prev();
        }
      }}
    >
      <div className="beam absolute -left-24 top-1/2 h-[140%] w-[140%] -translate-y-1/2 opacity-70" aria-hidden="true" />

      <div className="relative overflow-hidden rounded-3xl bg-white/[0.04] p-3 ring-1 ring-white/10 backdrop-blur">
        <div className="overflow-hidden rounded-2xl">
          <div
            className="flex transition-transform duration-700 ease-out motion-reduce:transition-none"
            style={{ transform: `translateX(-${index * 100}%)` }}
          >
            {products.map((product, slideIndex) => (
              <Link
                key={product.id}
                href={`/${locale}/product/${product.slug}`}
                className="block w-full shrink-0"
                aria-hidden={slideIndex !== index}
                tabIndex={slideIndex === index ? 0 : -1}
                aria-label={`${slideIndex + 1} / ${count}: ${product.name}`}
              >
                <div className="relative overflow-hidden rounded-2xl bg-ink-800">
                  <SaleBadge price={product.price} compareAtPrice={product.compareAtPrice} />
                  <RemoteImage
                    src={product.image}
                    alt={product.name}
                    width={820}
                    height={620}
                    sizes="(max-width: 1024px) 100vw, 45vw"
                    className="aspect-[4/3] w-full object-cover"
                    priority={slideIndex === 0}
                  />
                </div>
                <div className="flex items-end justify-between gap-4 px-2 pb-1 pt-4">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{product.brand}</p>
                    <p className="mt-1 truncate text-lg font-semibold text-white">{product.name}</p>
                    {product.installmentAvailable ? (
                      <p className="mt-1 text-sm text-slate-400">
                        {ka ? "თვეში" : "Installments"} ~{formatCurrency(estimateMonthlyPayment(product.price), currency)}
                        {ka ? "-დან" : "/mo"}
                      </p>
                    ) : null}
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-2xl font-bold text-white">{formatCurrency(product.price, currency)}</p>
                    {product.compareAtPrice ? (
                      <p className="text-sm text-slate-500 line-through">{formatCurrency(product.compareAtPrice, currency)}</p>
                    ) : null}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {count > 1 ? (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label={ka ? "წინა" : "Previous"}
              className="absolute left-5 top-[38%] grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white ring-1 ring-white/20 backdrop-blur transition hover:bg-black/65 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label={ka ? "შემდეგი" : "Next"}
              className="absolute right-5 top-[38%] grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white ring-1 ring-white/20 backdrop-blur transition hover:bg-black/65 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        ) : null}
      </div>

      {count > 1 ? (
        <div className="relative mt-4 flex items-center justify-center gap-2">
          {products.map((product, dotIndex) => (
            <button
              key={product.id}
              type="button"
              onClick={() => go(dotIndex)}
              aria-label={`${dotIndex + 1} / ${count}`}
              aria-current={dotIndex === index}
              className={cn(
                "relative h-1.5 overflow-hidden rounded-full bg-white/20 transition-all",
                dotIndex === index ? "w-10" : "w-4 hover:bg-white/40"
              )}
            >
              {dotIndex === index ? (
                <span
                  key={`${index}-${paused}`}
                  className="absolute inset-y-0 left-0 rounded-full bg-beam motion-reduce:animate-none"
                  // Paused: full bar. Running: fills over 10 s (timer restarts on resume).
                  style={paused ? { width: "100%" } : { animation: `carousel-progress ${INTERVAL_MS}ms linear forwards` }}
                />
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
