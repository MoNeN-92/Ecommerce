import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { createManualInvoice } from "@/lib/services/orders";

export async function GET() {
  await requireAdmin();
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      items: true,
      shippingAddress: true
    }
  });
  return NextResponse.json(orders);
}

export async function POST(request: Request) {
  await requireAdmin();
  const body = await request.json();

  try {
    const order = await createManualInvoice(body);
    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) {
      const fields = [...new Set(error.issues.map((issue) => String(issue.path[0] ?? "")))].filter(Boolean);
      return NextResponse.json({ code: "VALIDATION", fields }, { status: 400 });
    }
    console.error("[admin-invoice] create failed", error);
    return NextResponse.json(
      { code: error instanceof Error && error.message === "PRODUCT_NOT_FOUND" ? "PRODUCT_NOT_FOUND" : "SERVER" },
      { status: error instanceof Error && error.message === "PRODUCT_NOT_FOUND" ? 400 : 500 }
    );
  }
}
