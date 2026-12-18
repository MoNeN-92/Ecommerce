import { prisma } from "@/lib/db/prisma";
import { normalizeImageUrl } from "@/lib/images";

/**
 * "Buy together" bundles.
 *
 * An admin links accessories (screen, stand, HDMI cable…) to a main product (projector)
 * with a special `bundlePrice`. The special price applies ONLY while the main product is
 * in the same cart — one discounted accessory per main product unit. Bought alone,
 * the accessory costs its normal price. All of this is computed on the server, so the
 * customer can't fake the discount.
 */

export type AccessoryOffer = {
  accessoryId: string;
  slug: string;
  name: string;
  image: string;
  price: number;
  bundlePrice: number;
  stock: number;
};

/** Offers shown on a product page (only published, in-stock, actually cheaper accessories). */
export async function getAccessoryOffers(productId: string, locale: "ka" | "en"): Promise<AccessoryOffer[]> {
  const rows = await prisma.productAccessory.findMany({
    where: { productId, accessory: { published: true } },
    include: { accessory: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }]
  });

  return rows
    .map((row) => ({
      accessoryId: row.accessoryId,
      slug: row.accessory.slug,
      name: (locale === "ka" ? row.accessory.nameKa : row.accessory.nameEn) || row.accessory.nameEn,
      image: normalizeImageUrl(row.accessory.images[0], "product"),
      price: Number(row.accessory.price),
      bundlePrice: Number(row.bundlePrice),
      stock: row.accessory.stock
    }))
    .filter((offer) => offer.stock > 0 && offer.bundlePrice > 0 && offer.bundlePrice < offer.price);
}

type PricedLine = {
  productId: string;
  quantity: number;
  price: number;
  compareAtPrice: number | null;
};

export type BundleInfo = {
  /** Special unit price for the bundled units */
  bundlePrice: number;
  /** How many units of this line get the bundle price */
  bundleQuantity: number;
  /** Final line total (bundled units + normally priced units) */
  lineTotal: number;
  /** Bundled units grouped by exact offer price — one order/invoice line each */
  parts: Array<{ unitPrice: number; quantity: number }>;
};

/**
 * Works out, for every cart line, how many units get a bundle price.
 * Rule: an accessory gets the best bundle price offered by any main product in the cart,
 * for at most as many units as there are units of those main products.
 */
export async function computeBundles(lines: PricedLine[]): Promise<Map<string, BundleInfo>> {
  const result = new Map<string, BundleInfo>();
  if (lines.length < 2) return result;

  const ids = lines.map((line) => line.productId);
  const offers = await prisma.productAccessory.findMany({
    where: { productId: { in: ids }, accessoryId: { in: ids } }
  });
  if (!offers.length) return result;

  const quantityOf = new Map(lines.map((line) => [line.productId, line.quantity]));

  for (const line of lines) {
    const relevant = offers.filter(
      (offer) => offer.accessoryId === line.productId && offer.productId !== line.productId && Number(offer.bundlePrice) < line.price
    );
    if (!relevant.length) continue;

    // Each main product unit discounts one accessory unit at ITS offer price, best offers first.
    let remaining = line.quantity;
    let bundledTotal = 0;
    let bundleQuantity = 0;
    const parts: BundleInfo["parts"] = [];
    for (const offer of [...relevant].sort((a, b) => Number(a.bundlePrice) - Number(b.bundlePrice))) {
      const units = Math.min(remaining, quantityOf.get(offer.productId) ?? 0);
      if (units < 1) continue;
      bundledTotal += units * Number(offer.bundlePrice);
      bundleQuantity += units;
      const same = parts.find((part) => part.unitPrice === Number(offer.bundlePrice));
      if (same) same.quantity += units;
      else parts.push({ unitPrice: Number(offer.bundlePrice), quantity: units });
      remaining -= units;
      if (!remaining) break;
    }
    if (bundleQuantity < 1) continue;

    const lineTotal = round(bundledTotal + remaining * line.price);
    // Average unit price of the bundled units (equals the offer price when only one offer applies).
    const bundlePrice = round(bundledTotal / bundleQuantity);
    result.set(line.productId, { bundlePrice, bundleQuantity, lineTotal, parts });
  }

  return result;
}

const round = (value: number) => Math.round(value * 100) / 100;

/** Admin: replace the accessory list of a product. */
export async function setAccessoryOffers(
  productId: string,
  items: Array<{ accessoryId: string; bundlePrice: number }>
) {
  const unique = items.filter(
    (item, index) => item.accessoryId !== productId && items.findIndex((other) => other.accessoryId === item.accessoryId) === index
  );

  await prisma.$transaction([
    prisma.productAccessory.deleteMany({ where: { productId } }),
    ...unique.map((item, index) =>
      prisma.productAccessory.create({
        data: { productId, accessoryId: item.accessoryId, bundlePrice: item.bundlePrice.toFixed(2), sortOrder: index }
      })
    )
  ]);
}
