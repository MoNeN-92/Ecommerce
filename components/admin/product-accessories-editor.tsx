"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type ProductOption = { id: string; name: string; price: number; sku: string };
type Row = { accessoryId: string; bundlePrice: string };

/**
 * Admin: "buy together" accessories for a product.
 * The bundle price applies only when the customer buys the accessory together with this product.
 */
export function ProductAccessoriesEditor({
  productId,
  productName,
  options,
  initial,
  locale
}: {
  productId: string;
  productName: string;
  options: ProductOption[];
  initial: Array<{ accessoryId: string; bundlePrice: number }>;
  locale: "ka" | "en";
}) {
  const ka = locale === "ka";
  const [rows, setRows] = useState<Row[]>(initial.map((item) => ({ accessoryId: item.accessoryId, bundlePrice: String(item.bundlePrice) })));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  const available = options.filter((option) => option.id !== productId);
  const byId = new Map(available.map((option) => [option.id, option]));

  const update = (index: number, patch: Partial<Row>) => {
    setRows((current) => current.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)));
    setMessage(null);
  };

  const addRow = () => {
    const used = new Set(rows.map((row) => row.accessoryId));
    const first = available.find((option) => !used.has(option.id));
    if (!first) return;
    setRows((current) => [...current, { accessoryId: first.id, bundlePrice: String(Math.max(Math.round(first.price * 0.85), 1)) }]);
    setMessage(null);
  };

  const save = async () => {
    for (const row of rows) {
      const option = byId.get(row.accessoryId);
      const price = Number(row.bundlePrice.replace(",", "."));
      if (!option || !(price > 0)) {
        setMessage({ type: "error", text: ka ? "შეავსე ყველა ფასი." : "Fill in every price." });
        return;
      }
      if (price >= option.price) {
        setMessage({
          type: "error",
          text: ka
            ? `„${option.name}": ერთად ყიდვის ფასი უნდა იყოს ${option.price} ₾-ზე ნაკლები.`
            : `"${option.name}": bundle price must be below ${option.price} ₾.`
        });
        return;
      }
    }
    if (new Set(rows.map((row) => row.accessoryId)).size !== rows.length) {
      setMessage({ type: "error", text: ka ? "ერთი აქსესუარი ორჯერ არის არჩეული." : "An accessory is selected twice." });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/products/${productId}/accessories`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: rows.map((row) => ({ accessoryId: row.accessoryId, bundlePrice: Number(row.bundlePrice.replace(",", ".")) }))
        })
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setMessage({ type: "error", text: data?.message ?? (ka ? "შენახვა ვერ მოხერხდა." : "Could not save.") });
        return;
      }
      setMessage({ type: "ok", text: ka ? "შენახულია." : "Saved." });
    } catch {
      setMessage({ type: "error", text: ka ? "კავშირის შეცდომა." : "Network error." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-2xl border border-border bg-white p-6">
      <h2 className="text-xl font-bold text-slate-950">{ka ? "ერთად ყიდვის აქსესუარები" : "Buy-together accessories"}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        {ka
          ? `ეს აქსესუარები შემოთავაზებული იქნება „${productName}"-ის გვერდზე. ფასდაკლებული ფასი მოქმედებს მხოლოდ მაშინ, როცა ამ პროდუქტთან ერთად იყიდება. ცალკე ყიდვისას აქსესუარი ჩვეულებრივ ფასად იყიდება.`
          : `These accessories are offered on the "${productName}" page. The special price applies only when bought together with this product; alone they cost the normal price.`}
      </p>

      <div className="mt-5 space-y-3">
        {rows.length === 0 ? (
          <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">{ka ? "აქსესუარი ჯერ არ არის დამატებული." : "No accessories yet."}</p>
        ) : null}
        {rows.map((row, index) => {
          const option = byId.get(row.accessoryId);
          const price = Number(row.bundlePrice.replace(",", "."));
          const saving = option && price > 0 && price < option.price ? option.price - price : null;
          return (
            <div key={index} className="grid gap-3 rounded-xl border border-border p-3 sm:grid-cols-[1fr_160px_auto] sm:items-end">
              <label className="space-y-1 text-sm">
                <span className="font-medium text-slate-700">{ka ? "აქსესუარი" : "Accessory"}</span>
                <Select value={row.accessoryId} onChange={(event) => update(index, { accessoryId: event.target.value })}>
                  {available.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} · {item.price} ₾ · {item.sku}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="space-y-1 text-sm">
                <span className="font-medium text-slate-700">{ka ? "ერთად ყიდვის ფასი (₾)" : "Bundle price (₾)"}</span>
                <Input inputMode="decimal" value={row.bundlePrice} onChange={(event) => update(index, { bundlePrice: event.target.value })} />
              </label>
              <button
                type="button"
                onClick={() => setRows((current) => current.filter((_, rowIndex) => rowIndex !== index))}
                className="inline-flex h-12 items-center justify-center gap-1.5 rounded-xl border border-border px-3 text-sm text-slate-600 hover:border-red-300 hover:text-red-600"
                aria-label={ka ? "წაშლა" : "Remove"}
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <p className="text-xs text-slate-500 sm:col-span-3">
                {option ? (ka ? `ჩვეულებრივი ფასი: ${option.price} ₾` : `Normal price: ${option.price} ₾`) : null}
                {saving ? (ka ? ` · მყიდველი დაზოგავს ${saving.toFixed(2)} ₾-ს` : ` · customer saves ${saving.toFixed(2)} ₾`) : null}
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="button" variant="secondary" onClick={addRow} disabled={available.length === 0 || rows.length >= available.length}>
          <Plus className="h-4 w-4" /> {ka ? "აქსესუარის დამატება" : "Add accessory"}
        </Button>
        <Button type="button" onClick={save} disabled={saving}>
          {saving ? (ka ? "ინახება..." : "Saving...") : ka ? "აქსესუარების შენახვა" : "Save accessories"}
        </Button>
      </div>
      {available.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">{ka ? "ჯერ დაამატე აქსესუარები როგორც ცალკე პროდუქტები (ფარდა, სტენდი, კაბელი)." : "Add accessories as separate products first."}</p>
      ) : null}
      {message ? (
        <p className={`mt-3 rounded-xl px-4 py-3 text-sm ${message.type === "ok" ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>{message.text}</p>
      ) : null}
    </section>
  );
}
