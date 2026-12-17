import { prisma } from "@/lib/db/prisma";
import { ensureProductSku, ensureProductSlug } from "@/lib/utils";

/**
 * Returns `base` if free, otherwise `base-2`, `base-3`, …
 * `excludeId` lets a product keep its own slug/SKU when it is edited.
 */
async function firstFree(base: string, field: "slug" | "sku", excludeId?: string) {
  const separator = "-";
  const taken = await prisma.product.findMany({
    where: {
      [field]: { startsWith: base },
      ...(excludeId ? { NOT: { id: excludeId } } : {})
    },
    select: { slug: true, sku: true }
  });
  const used = new Set(taken.map((row) => (field === "slug" ? row.slug : row.sku)));

  if (!used.has(base)) return base;
  for (let n = 2; n < 1000; n += 1) {
    const candidate = `${base}${separator}${n}`;
    if (!used.has(candidate)) return candidate;
  }
  return `${base}${separator}${Date.now().toString(36)}`;
}

/**
 * Slug and SKU are generated automatically from the product name (Georgian names are
 * transliterated: "პროექტორი" → "proektori"). A manually typed value is respected, but
 * still made unique so saving never fails with "already exists".
 */
export async function resolveProductIdentifiers(input: {
  slug?: unknown;
  sku?: unknown;
  name: string;
  brand: string;
  excludeId?: string;
}) {
  const slugBase = ensureProductSlug(typeof input.slug === "string" ? input.slug : "", input.name);
  const skuBase = ensureProductSku(typeof input.sku === "string" ? input.sku : "", input.brand, input.name);

  const [slug, sku] = await Promise.all([
    firstFree(slugBase, "slug", input.excludeId),
    firstFree(skuBase, "sku", input.excludeId)
  ]);

  return { slug, sku };
}
