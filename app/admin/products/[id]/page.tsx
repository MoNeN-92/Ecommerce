import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/product-form";
import { ProductAccessoriesEditor } from "@/components/admin/product-accessories-editor";
import { prisma } from "@/lib/db/prisma";
import { getAdminMessages, normalizeAdminLocale } from "@/lib/i18n/admin";

export default async function EditAdminProductPage({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ lang?: string }>;
}) {
  const { id } = await params;
  const locale = normalizeAdminLocale((await searchParams)?.lang);
  const messages = getAdminMessages(locale);
  const [categories, product, allProducts, accessoryRows] = await Promise.all([
    prisma.category.findMany({ orderBy: { nameEn: "asc" } }),
    prisma.product.findUnique({ where: { id } }),
    prisma.product.findMany({
      select: { id: true, nameKa: true, nameEn: true, price: true, sku: true },
      orderBy: { nameKa: "asc" }
    }),
    prisma.productAccessory.findMany({ where: { productId: id }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] })
  ]);

  if (!product) notFound();

  return (
    <div className="space-y-6">
      <h1 className="font-display text-4xl font-bold tracking-tight text-slate-950">{messages.pages.editProduct}</h1>
      <ProductForm categories={categories} product={product} locale={locale} />
      <ProductAccessoriesEditor
        productId={product.id}
        productName={locale === "en" ? product.nameEn : product.nameKa}
        locale={locale}
        options={allProducts.map((item) => ({
          id: item.id,
          name: (locale === "en" ? item.nameEn : item.nameKa) || item.nameEn,
          price: Number(item.price),
          sku: item.sku
        }))}
        initial={accessoryRows.map((row) => ({ accessoryId: row.accessoryId, bundlePrice: Number(row.bundlePrice) }))}
      />
    </div>
  );
}
