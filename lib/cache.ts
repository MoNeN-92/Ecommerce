import { revalidatePath, revalidateTag } from "next/cache";

/** Cache tag for catalog data shown on the home page (carousel, product grid, categories). */
export const CATALOG_TAG = "catalog";

/**
 * Call after any admin change to products or categories so the shop shows it immediately
 * instead of after the 5-minute cache window.
 */
export function refreshCatalog() {
  try {
    revalidateTag(CATALOG_TAG, { expire: 0 });
    revalidatePath("/", "layout");
  } catch (error) {
    console.error("[cache] revalidation failed", error);
  }
}
