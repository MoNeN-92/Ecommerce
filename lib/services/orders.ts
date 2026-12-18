import { OrderStatus, PaymentStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { normalizeImageUrl } from "@/lib/images";
import type { Locale } from "@/lib/i18n/config";
import { createPaymentSession } from "@/lib/payments";
import { getBogReceipt, isBogConfigured } from "@/lib/payments/providers/bog";
import { manualInvoiceSchema } from "@/lib/validators/admin-orders";
import { checkoutSchema } from "@/lib/validators/checkout";
import { generateConfirmationToken, generateOrderNumber } from "@/lib/utils";
import { DELIVERY_FEE } from "@/lib/site";
import { computeBundles } from "@/lib/services/bundles";

/** Cart pricing runs before the city is known — assume Tbilisi (the free, most common case). */
function isTbilisi(city?: string | null) {
  if (!city) return true;
  const value = city.trim().toLowerCase();
  return value === "tbilisi" || value === "თბილისი";
}

function decimal(value: number) {
  return new Prisma.Decimal(value.toFixed(2));
}

export async function priceCartItems(items: { productId: string; quantity: number }[], city?: string | null) {
  const products = await prisma.product.findMany({
    where: {
      id: { in: items.map((item) => item.productId) },
      published: true
    },
    include: {
      category: true
    }
  });

  const lines = items
    .map((item) => {
      const product = products.find((entry) => entry.id === item.productId);

      if (!product) {
        return null;
      }

      return {
        productId: product.id,
        slug: product.slug,
        quantity: item.quantity,
        name: product.nameKa,
        image: normalizeImageUrl(product.images[0], "product"),
        price: Number(product.price),
        compareAtPrice: product.compareAtPrice ? Number(product.compareAtPrice) : null,
        stock: product.stock
      };
    })
    .filter(Boolean);

  // "Buy together" prices for accessories, only while their main product is in the cart.
  const validLines = lines.filter(Boolean) as NonNullable<(typeof lines)[number]>[];
  const bundles = await computeBundles(validLines);
  const pricedLines = validLines.map((line) => {
    const bundle = bundles.get(line.productId);
    return {
      ...line,
      bundlePrice: bundle?.bundlePrice ?? null,
      bundleQuantity: bundle?.bundleQuantity ?? 0,
      bundleParts: bundle?.parts ?? [],
      lineTotal: bundle?.lineTotal ?? Math.round(line.price * line.quantity * 100) / 100
    };
  });

  const subtotal = pricedLines.reduce((sum, line) => sum + line.lineTotal, 0);
  const discount = pricedLines.reduce((sum, line) => {
    const compareAt = line.compareAtPrice ?? line.price;
    const saleSavings = Math.max(compareAt - line.price, 0) * line.quantity;
    const bundleSavings = line.bundlePrice !== null ? (line.price - line.bundlePrice) * line.bundleQuantity : 0;
    return sum + saleSavings + bundleSavings;
  }, 0);
  // Delivery fee comes from lib/site.ts (Tbilisi is free). The old template charged 15 GEL under 150 GEL.
  const shipping = isTbilisi(city) ? DELIVERY_FEE.TBILISI : DELIVERY_FEE.REGIONS;
  const total = subtotal + shipping;

  return {
    items: pricedLines,
    pricing: {
      subtotal,
      discount,
      shipping,
      total,
      count: pricedLines.reduce((count, line) => count + line.quantity, 0)
    }
  };
}

export async function createOrder(input: unknown, userId?: string | null) {
  const parsed = checkoutSchema.parse(input);
  const priced = await priceCartItems(parsed.items, parsed.shippingAddress.city);
  const confirmationToken = generateConfirmationToken();

  if (!priced.items.length) {
    throw new Error("Cart is empty");
  }

  const normalizedItems = priced.items.filter(Boolean) as NonNullable<(typeof priced.items)[number]>[];

  if (normalizedItems.length !== parsed.items.length) {
    throw new Error("One or more products are unavailable");
  }

  const confirmationEmail = parsed.guest?.email || parsed.shippingAddress.email || "";
  const normalizedNotes = [
    parsed.notes,
    parsed.paymentProvider === "installment"
      ? `Installment: ${parsed.installmentBank ?? "Bank of Georgia"}${parsed.installmentMonths ? `, ${parsed.installmentMonths} months` : ""}`
      : null
  ]
    .filter(Boolean)
    .join("\n");

  const order = await prisma.$transaction(async (tx) => {
    const shippingAddress = await tx.address.create({
      data: {
        ...parsed.shippingAddress,
        email: parsed.shippingAddress.email || parsed.guest?.email,
        userId: userId ?? null
      }
    });

    const billingAddress = parsed.billingAddress
      ? await tx.address.create({
          data: {
            ...parsed.billingAddress,
            email: parsed.billingAddress.email || parsed.guest?.email,
            userId: userId ?? null
          }
        })
      : shippingAddress;

    const products = await tx.product.findMany({
      where: { id: { in: normalizedItems.map((line) => line.productId) } }
    });

    const productMap = new Map(products.map((product) => [product.id, product]));

    for (const line of normalizedItems) {
      const product = productMap.get(line.productId);

      if (!product) {
        throw new Error("Product not found");
      }

      if (line.quantity < 1 || product.stock < line.quantity) {
        throw new Error(`Insufficient stock for ${product.nameEn}`);
      }
    }

    const createdOrder = await tx.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId: userId ?? null,
        guestName: parsed.guest?.name,
        guestEmail: parsed.guest?.email || undefined,
        guestPhone: parsed.guest?.phone,
        locale: parsed.locale,
        currency: "GEL",
        subtotal: decimal(priced.pricing.subtotal),
        discount: decimal(priced.pricing.discount),
        shipping: decimal(priced.pricing.shipping),
        total: decimal(priced.pricing.total),
        paymentProvider: parsed.paymentProvider,
        paymentStatus: PaymentStatus.PENDING,
        paymentIntentId: confirmationToken,
        notes: normalizedNotes || undefined,
        shippingAddressId: shippingAddress.id,
        billingAddressId: billingAddress.id,
        items: {
          // A line with bundle-priced units is split in two: bundled units at the bundle price
          // (compareAtPrice = normal price, so the invoice shows the saving) and the rest at normal price.
          create: normalizedItems.flatMap((line) => {
            const product = productMap.get(line.productId)!;
            const base = {
              product: { connect: { id: line.productId } },
              nameKa: product.nameKa,
              nameEn: product.nameEn,
              slug: product.slug,
              sku: product.sku,
              image: line.image,
              specsSnapshot: (product.specs ?? {}) as Prisma.InputJsonValue
            };
            const parts = [];
            for (const part of line.bundleParts) {
              parts.push({
                ...base,
                nameKa: `${product.nameKa} (ერთად ყიდვის ფასი)`,
                nameEn: `${product.nameEn} (bundle price)`,
                unitPrice: decimal(part.unitPrice),
                compareAtPrice: decimal(line.price),
                quantity: part.quantity
              });
            }
            const regularQuantity = line.quantity - (line.bundlePrice !== null ? line.bundleQuantity : 0);
            if (regularQuantity > 0) {
              parts.push({
                ...base,
                unitPrice: decimal(line.price),
                compareAtPrice: line.compareAtPrice ? decimal(line.compareAtPrice) : null,
                quantity: regularQuantity
              });
            }
            return parts;
          })
        }
      }
    });

    await Promise.all(
      normalizedItems.map(async (line) => {
        const updated = await tx.product.updateMany({
          where: { id: line.productId, stock: { gte: line.quantity } },
          data: {
            stock: {
              decrement: line.quantity
            }
          }
        });

        if (updated.count !== 1) {
          const product = productMap.get(line.productId);
          throw new Error(`Insufficient stock for ${product?.nameEn ?? "product"}`);
        }
      })
    );

    return createdOrder;
  });

  const orderWithItems = await prisma.order.findUniqueOrThrow({
    where: { id: order.id },
    include: {
      items: true,
      shippingAddress: true,
      billingAddress: true
    }
  });

  const paymentSession = await createPaymentSession({
    order: {
      id: orderWithItems.id,
      orderNumber: orderWithItems.orderNumber,
      confirmationToken,
      paymentProvider: orderWithItems.paymentProvider,
      total: Number(orderWithItems.total),
      shipping: Number(orderWithItems.shipping),
      discount: Number(orderWithItems.discount),
      buyer: { fullName: parsed.shippingAddress.fullName, phone: parsed.shippingAddress.phone },
      items: orderWithItems.items.map((item) => ({
        productId: item.productId,
        nameKa: item.nameKa,
        nameEn: item.nameEn,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        image: item.image
      }))
    },
    baseUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
    locale: parsed.locale as Locale,
    loan:
      parsed.paymentProvider === "installment" && parsed.installmentLoanType && parsed.installmentMonths
        ? { type: parsed.installmentLoanType, month: parsed.installmentMonths }
        : undefined
  });

  if (paymentSession.externalId) {
    await prisma.order.update({
      where: { id: order.id },
      data: {
        stripeSessionId: paymentSession.externalId
      }
    });
  }

  try {
    await sendOrderConfirmationEmail({
      to: confirmationEmail,
      orderNumber: order.orderNumber,
      locale: parsed.locale as Locale
    });
  } catch (error) {
    console.error("Order confirmation email failed", error);
  }

  return {
    order: orderWithItems,
    paymentUrl: paymentSession.url,
    /** BOG order id — needed by the installment calculator (successCb). null if no online payment was created. */
    paymentOrderId: paymentSession.externalId,
    onlinePayment: paymentSession.online
  };
}

export async function getOrdersForUser(userId: string) {
  return prisma.order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      items: true,
      shippingAddress: true
    }
  });
}

export async function getOrderById(orderId: string, userId?: string | null) {
  return prisma.order.findFirst({
    where: {
      id: orderId,
      ...(userId ? { userId } : {})
    },
    include: {
      items: true,
      shippingAddress: true,
      billingAddress: true
    }
  });
}

export async function updateOrderStatus(orderId: string, input: { status: string; paymentStatus?: string }) {
  return prisma.order.update({
    where: { id: orderId },
    data: {
      status: input.status as OrderStatus,
      ...(input.paymentStatus ? { paymentStatus: input.paymentStatus as PaymentStatus } : {})
    }
  });
}

export async function createManualInvoice(input: unknown) {
  const parsed = manualInvoiceSchema.parse(input);

  const order = await prisma.$transaction(async (tx) => {
    const products = await tx.product.findMany({
      where: {
        id: { in: parsed.items.map((item) => item.productId) }
      }
    });

    const productMap = new Map(products.map((product) => [product.id, product]));
    const normalizedItems = parsed.items.map((item) => {
      const product = productMap.get(item.productId);

      if (!product) {
        throw new Error("PRODUCT_NOT_FOUND");
      }

      // Manual invoices are for sales the admin already agreed on (phone, showroom),
      // so they are not blocked by the stock counter.
      return { item, product };
    });

    const subtotal = normalizedItems.reduce(
      (sum, entry) => sum + Number(entry.product.price) * entry.item.quantity,
      0
    );
    // Product price is already the selling price, so the invoice has no separate discount.
    const discount = 0;
    const total = subtotal;

    const createdOrder = await tx.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        guestName: parsed.customerName,
        guestEmail: parsed.customerEmail || undefined,
        guestPhone: parsed.customerPhone || undefined,
        locale: parsed.locale,
        currency: "GEL",
        subtotal: decimal(subtotal),
        discount: decimal(discount),
        shipping: decimal(0),
        total: decimal(total),
        paymentProvider: parsed.paymentProvider,
        paymentStatus: parsed.paymentStatus as PaymentStatus,
        status: parsed.paymentStatus === "PAID" ? OrderStatus.PAID : OrderStatus.PENDING,
        notes: parsed.notes || undefined,
        items: {
          create: normalizedItems.map(({ item, product }) => ({
            product: { connect: { id: product.id } },
            nameKa: product.nameKa,
            nameEn: product.nameEn,
            slug: product.slug,
            sku: product.sku,
            unitPrice: product.price,
            compareAtPrice: product.compareAtPrice,
            quantity: item.quantity,
            image: normalizeImageUrl(product.images[0], "product"),
            specsSnapshot: (product.specs ?? {}) as Prisma.InputJsonValue
          }))
        }
      }
    });

    // Reduce stock, never below zero.
    await Promise.all(
      normalizedItems.map(({ item, product }) =>
        tx.product.update({
          where: { id: product.id },
          data: { stock: Math.max(product.stock - item.quantity, 0) }
        })
      )
    );

    return createdOrder;
  });

  return prisma.order.findUniqueOrThrow({
    where: { id: order.id },
    include: {
      items: true
    }
  });
}

export async function getAdminOrderById(orderId: string) {
  return prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      shippingAddress: true,
      billingAddress: true
    }
  });
}

export async function markOrderPaidBySession(sessionId: string) {
  return prisma.order.updateMany({
    where: { stripeSessionId: sessionId },
    data: {
      paymentStatus: PaymentStatus.PAID,
      status: OrderStatus.PAID
    }
  });
}

/**
 * Pulls the authoritative payment status from Bank of Georgia and updates the order.
 * Used by the BOG callback and when the customer returns to the confirmation page.
 * Never trusts data sent by the browser or the callback body.
 */
export async function syncOrderPaymentWithBog(where: { orderId?: string; bogOrderId?: string }) {
  if (!isBogConfigured()) return null;

  const order = await prisma.order.findFirst({
    where: where.orderId ? { id: where.orderId } : { stripeSessionId: where.bogOrderId },
    include: { items: true }
  });

  if (!order?.stripeSessionId) return order;
  if (order.paymentStatus === PaymentStatus.REFUNDED) return order;

  const receipt = await getBogReceipt(order.stripeSessionId);
  const key = receipt.order_status?.key;
  const paidAmount = Number(receipt.purchase_units?.transfer_amount ?? receipt.purchase_units?.request_amount ?? 0);
  const expected = Number(order.total);

  let data: Prisma.OrderUpdateInput | null = null;

  if (key === "completed") {
    if (Math.abs(paidAmount - expected) > 0.01) {
      console.error("[bog] amount mismatch", { order: order.orderNumber, paidAmount, expected });
      data = { notes: appendNote(order.notes, `BOG: amount mismatch, paid ${paidAmount} GEL, expected ${expected} GEL`) };
    } else if (order.paymentStatus !== PaymentStatus.PAID) {
      data = {
        paymentStatus: PaymentStatus.PAID,
        status: order.status === OrderStatus.PENDING ? OrderStatus.PAID : order.status,
        notes: appendNote(order.notes, `BOG: paid via ${receipt.payment_detail?.transfer_method?.key ?? "unknown"}`)
      };
    }
  } else if (key === "rejected" && order.paymentStatus === PaymentStatus.PENDING) {
    data = {
      paymentStatus: PaymentStatus.FAILED,
      notes: appendNote(order.notes, `BOG: rejected (${receipt.reject_reason ?? "unknown"})`)
    };
  } else if (key === "refunded") {
    data = { paymentStatus: PaymentStatus.REFUNDED, status: OrderStatus.CANCELLED };
  } else if (key === "refunded_partially") {
    data = { notes: appendNote(order.notes, "BOG: partially refunded") };
  }

  if (!data) return order;

  // A rejected/expired payment or a refund frees the reserved items. Done once, atomically:
  // only the request that actually moves the order out of PENDING/PAID restores stock.
  const releasesStock =
    (key === "rejected" && order.paymentStatus === PaymentStatus.PENDING) ||
    (key === "refunded" && order.status !== OrderStatus.CANCELLED);

  if (releasesStock) {
    return prisma.$transaction(async (tx) => {
      const claimed = await tx.order.updateMany({
        where: { id: order.id, paymentStatus: order.paymentStatus, status: order.status },
        data: key === "refunded" ? { paymentStatus: PaymentStatus.REFUNDED, status: OrderStatus.CANCELLED } : { paymentStatus: PaymentStatus.FAILED, status: OrderStatus.CANCELLED }
      });
      if (claimed.count === 1) {
        for (const item of order.items) {
          await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
        }
      }
      return tx.order.update({ where: { id: order.id }, data: { notes: data.notes ?? order.notes }, include: { items: true } });
    });
  }

  return prisma.order.update({ where: { id: order.id }, data, include: { items: true } });
}

function appendNote(existing: string | null, line: string) {
  if (existing?.includes(line)) return existing;
  return [existing, line].filter(Boolean).join("\n");
}
