"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function ProductFilters({
  locale,
  brands,
  categories
}: {
  locale: "ka" | "en";
  brands: string[];
  categories: Array<{ slug: string; name: string }>;
}) {
  const ka = locale === "ka";
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeSearch = searchParams ?? new URLSearchParams();
  const [open, setOpen] = useState(false);
  const [minPrice, setMinPrice] = useState(safeSearch.get("minPrice") ?? "");
  const [maxPrice, setMaxPrice] = useState(safeSearch.get("maxPrice") ?? "");
  const [brand, setBrand] = useState(safeSearch.get("brand") ?? "");
  const [category, setCategory] = useState(safeSearch.get("category") ?? "");
  const [sort, setSort] = useState(safeSearch.get("sort") ?? "newest");
  const [inStock, setInStock] = useState(safeSearch.get("inStock") === "true");

  const push = (next: { sort?: string } = {}) => {
    const params = new URLSearchParams(safeSearch.toString());
    const values: Array<[string, string]> = [
      ["minPrice", minPrice],
      ["maxPrice", maxPrice],
      ["brand", brand],
      ["category", category],
      ["sort", next.sort ?? sort]
    ];
    values.forEach(([key, value]) => {
      if (value) params.set(key, value);
      else params.delete(key);
    });
    if (inStock) params.set("inStock", "true");
    else params.delete("inStock");
    router.push(`/${locale}/products?${params.toString()}`);
  };

  const reset = () => router.push(`/${locale}/products`);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Button variant="secondary" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
          <SlidersHorizontal className="h-4 w-4" /> {ka ? "ფილტრი" : "Filters"}
        </Button>
        <Select
          value={sort}
          onChange={(event) => {
            setSort(event.target.value);
            push({ sort: event.target.value });
          }}
          className="ml-auto w-auto"
          aria-label={ka ? "დალაგება" : "Sort"}
        >
          <option value="newest">{ka ? "ახალი" : "Newest"}</option>
          <option value="price-asc">{ka ? "ფასი: იაფიდან" : "Price: low to high"}</option>
          <option value="price-desc">{ka ? "ფასი: ძვირიდან" : "Price: high to low"}</option>
          <option value="popularity">{ka ? "პოპულარული" : "Popular"}</option>
        </Select>
      </div>

      {open ? (
        <div className="rounded-2xl border border-border bg-white p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex gap-2">
              <Input inputMode="numeric" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} placeholder={ka ? "ფასი დან" : "Min price"} />
              <Input inputMode="numeric" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} placeholder={ka ? "მდე" : "Max"} />
            </div>
            <Select value={brand} onChange={(event) => setBrand(event.target.value)}>
              <option value="">{ka ? "ყველა ბრენდი" : "All brands"}</option>
              {brands.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
            {categories.length > 1 ? (
              <Select value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="">{ka ? "ყველა ტიპი" : "All types"}</option>
                {categories.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.name}
                  </option>
                ))}
              </Select>
            ) : null}
            <label className="flex items-center gap-2 rounded-xl border border-border px-4 py-3 text-sm text-ink">
              <input type="checkbox" checked={inStock} onChange={(event) => setInStock(event.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
              {ka ? "მხოლოდ მარაგში" : "In stock only"}
            </label>
          </div>
          <div className="mt-4 flex gap-2">
            <Button onClick={() => push()}>{ka ? "გაფილტვრა" : "Apply"}</Button>
            <Button variant="ghost" onClick={reset}>
              {ka ? "გასუფთავება" : "Reset"}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
