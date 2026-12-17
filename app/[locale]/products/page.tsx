import type { Metadata } from "next";
import { ProductFilters } from "@/components/product/product-filters";
import { ProductGrid } from "@/components/product/product-grid";
import { JsonLd } from "@/components/seo/json-ld";
import { SectionHeading } from "@/components/ui/section-heading";
import { getBrands, getCategories, listProducts } from "@/lib/services/catalog";
import { normalizeLocale } from "@/lib/i18n/config";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 300;

export async function generateMetadata({
  params,
  searchParams
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { locale } = await params;
  const normalized = normalizeLocale(locale);
  const queries = await searchParams;
  const hasFilters = Object.entries(queries).some(([, value]) => {
    if (Array.isArray(value)) {
      return value.length > 0;
    }

    return Boolean(value);
  });

  return buildPageMetadata({
    locale: normalized,
    title: normalized === "ka" ? "პროექტორები: ფასები და განვადება" : "Projectors: prices and installments",
    description:
      normalized === "ka"
        ? "პროექტორების სრული კატალოგი ფასით და მახასიათებლებით. უფასო მიწოდება თბილისში და ონლაინ განვადება."
        : "Full projector catalog with prices and specs. Free delivery in Tbilisi and online installments.",
    path: `/${normalized}/products`,
    keywords:
      normalized === "ka"
        ? ["პროექტორები", "პროექტორის ფასი", "პროექტორი განვადებით", "მინი პროექტორი"]
        : ["projectors", "projector price", "projector installments", "mini projector"],
    noIndex: hasFilters
  });
}

export default async function ProductsPage({
  params,
  searchParams
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  const normalized = normalizeLocale(locale);
  const queries = await searchParams;
  const [products, brands, categories] = await Promise.all([
    listProducts(normalized, queries),
    getBrands(),
    getCategories(normalized)
  ]);

  return (
    <div className="container-shell space-y-6 py-8 sm:py-10">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: normalized === "ka" ? "ყველა პროდუქტი" : "All products",
            description: `${products.total} items`,
            url: `${SITE_URL}/${normalized}/products`,
            isPartOf: {
              "@type": "WebSite",
              name: SITE_NAME,
              url: SITE_URL
            }
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: normalized === "ka" ? "მთავარი" : "Home",
                item: `${SITE_URL}/${normalized}`
              },
              {
                "@type": "ListItem",
                position: 2,
                name: normalized === "ka" ? "პროდუქტები" : "Products",
                item: `${SITE_URL}/${normalized}/products`
              }
            ]
          },
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            itemListElement: products.items.map((product, index) => ({
              "@type": "ListItem",
              position: index + 1,
              url: `${SITE_URL}/${normalized}/product/${product.slug}`,
              name: product.name
            }))
          }
        ]}
      />
      <SectionHeading
        eyebrow={normalized === "ka" ? "კატალოგი" : "Catalog"}
        title={normalized === "ka" ? "პროექტორები" : "Projectors"}
        description={normalized === "ka" ? `${products.total} პროდუქტი` : `${products.total} products`}
      />
      <ProductFilters locale={normalized} brands={brands} categories={categories.map((category) => ({ slug: category.slug, name: category.name }))} />
      <ProductGrid products={products.items} locale={normalized} />
    </div>
  );
}
