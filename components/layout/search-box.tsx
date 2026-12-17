"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useEffect, useState, useTransition } from "react";
import { RemoteImage } from "@/components/ui/remote-image";
import { cn, formatCurrency, getLocaleCurrency } from "@/lib/utils";

export function SearchBox({ locale, className }: { locale: "ka" | "en"; className?: string }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<
    Array<{ id: string; slug: string; name: string; image: string; price: number; brand: string; sku: string }>
  >([]);
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const deferredQuery = useDeferredValue(query);

  useEffect(() => {
    if (deferredQuery.trim().length < 2) {
      setResults([]);
      return;
    }

    const controller = new AbortController();
    startTransition(() => {
      void (async () => {
        const response = await fetch(`/api/search?q=${encodeURIComponent(deferredQuery)}&locale=${locale}`, {
          signal: controller.signal
        });
        const data = await response.json();
        setResults(data);
        setOpen(true);
      })();
    });

    return () => controller.abort();
  }, [deferredQuery, locale]);

  return (
    <div className={cn("relative w-full max-w-xl", className)}>
      <div className="flex items-center gap-2 h-11 rounded-xl border border-border bg-slate-50 px-3.5 transition focus-within:border-[var(--accent)] focus-within:bg-white">
        <Search className="h-4 w-4 text-slate-400" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => setOpen(true)}
          placeholder={locale === "ka" ? "მოძებნე პროექტორი" : "Search projectors"}
          className="w-full bg-transparent text-base sm:text-sm text-slate-900 outline-none placeholder:text-slate-400"
        />
        {query ? (
          <button type="button" onClick={() => setQuery("")}>
            <X className="h-4 w-4 text-slate-400" />
          </button>
        ) : null}
      </div>
      {open && (results.length > 0 || isPending) ? (
        <div className="absolute inset-x-0 top-full z-20 mt-3 max-h-[60vh] overflow-y-auto rounded-2xl border border-border bg-white p-2 shadow-soft">
          {isPending ? <p className="px-2 py-3 text-sm text-slate-500">{locale === "ka" ? "იძებნება..." : "Searching..."}</p> : null}
          <div className="space-y-2">
            {results.map((item) => (
              <Link
                key={item.id}
                href={`/${locale}/product/${item.slug}`}
                onClick={() => setOpen(false)}
                className={cn("flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-slate-50")}
              >
                <RemoteImage src={item.image} alt={item.name} width={56} height={56} sizes="56px" className="rounded-lg border border-border" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-950">{item.name}</p>
                  <p className="text-xs text-slate-500">
                    {item.brand} · {item.sku}
                  </p>
                </div>
                <span className="text-sm font-semibold text-ink">
                  {formatCurrency(item.price, getLocaleCurrency(locale))}
                </span>
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
