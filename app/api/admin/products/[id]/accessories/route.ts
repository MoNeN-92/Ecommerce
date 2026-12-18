import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { refreshCatalog } from "@/lib/cache";
import { prisma } from "@/lib/db/prisma";
import { setAccessoryOffers } from "@/lib/services/bundles";

const bodySchema = z.object({
  items: z
    .array(
      z.object({
        accessoryId: z.string().min(1),
        bundlePrice: z.coerce.number().positive().max(1_000_000)
      })
    )
    .max(30)
});

/** List the "buy together" accessories of a product. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const rows = await prisma.productAccessory.findMany({
    where: { productId: id },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }]
  });
  return NextResponse.json(rows.map((row) => ({ accessoryId: row.accessoryId, bundlePrice: Number(row.bundlePrice) })));
}

/** Replace the accessory list. Bundle price must be lower than the accessory's normal price. */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ message: "არასწორი მონაცემები. / Invalid data." }, { status: 400 });
  }

  const accessories = await prisma.product.findMany({
    where: { id: { in: parsed.data.items.map((item) => item.accessoryId) } },
    select: { id: true, price: true, nameKa: true }
  });

  for (const item of parsed.data.items) {
    const accessory = accessories.find((entry) => entry.id === item.accessoryId);
    if (!accessory || accessory.id === id) {
      return NextResponse.json({ message: "აქსესუარი ვერ მოიძებნა. / Accessory not found." }, { status: 400 });
    }
    if (item.bundlePrice >= Number(accessory.price)) {
      return NextResponse.json(
        {
          message: `„${accessory.nameKa}": ერთად ყიდვის ფასი ჩვეულებრივ ფასზე (${Number(accessory.price)} ₾) ნაკლები უნდა იყოს. / Bundle price must be lower than the normal price.`
        },
        { status: 400 }
      );
    }
  }

  await setAccessoryOffers(id, parsed.data.items);
  refreshCatalog();
  return NextResponse.json({ success: true });
}
