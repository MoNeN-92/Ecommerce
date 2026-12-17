import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await prisma.product.findFirst({
    where: { id, published: true },
    select: {
      id: true,
      slug: true,
      sku: true,
      nameKa: true,
      nameEn: true,
      shortDescriptionKa: true,
      shortDescriptionEn: true,
      descriptionKa: true,
      descriptionEn: true,
      brand: true,
      price: true,
      compareAtPrice: true,
      stock: true,
      installmentAvailable: true,
      specs: true,
      images: true,
      category: { select: { slug: true, nameKa: true, nameEn: true } }
    }
  });

  if (!product) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  return NextResponse.json(product);
}
