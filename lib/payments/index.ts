import { createManualCheckout } from "@/lib/payments/providers/manual";
import { BogError, createBogOrder, isBogConfigured } from "@/lib/payments/providers/bog";

/**
 * Payment providers stored on Order.paymentProvider:
 *   "card"        — Bank of Georgia card payment
 *   "installment" — Bank of Georgia online installment (bog_loan)
 *   "cash"        — pay the courier on delivery (no online payment)
 *   "stripe"      — legacy value from old orders, treated like "card"
 *
 * The BOG order id is stored in Order.stripeSessionId (legacy column name, kept to avoid a DB migration).
 */
export async function createPaymentSession({
  order,
  baseUrl,
  locale,
  loan
}: {
  order: {
    id: string;
    orderNumber: string;
    confirmationToken: string;
    paymentProvider: string;
    total: number;
    shipping: number;
    discount: number;
    buyer?: { fullName?: string | null; phone?: string | null };
    items: Array<{
      productId: string;
      nameKa: string;
      nameEn: string;
      quantity: number;
      unitPrice: number;
      image?: string | null;
    }>;
  };
  baseUrl: string;
  locale: "ka" | "en";
  loan?: { type: string; month: number };
}): Promise<{ url: string; externalId: string | null; online: boolean }> {
  const provider = order.paymentProvider === "stripe" ? "card" : order.paymentProvider;

  if ((provider === "card" || provider === "installment") && isBogConfigured()) {
    try {
      const bog = await createBogOrder({
        orderId: order.id,
        orderNumber: order.orderNumber,
        confirmationToken: order.confirmationToken,
        baseUrl,
        locale,
        method: provider === "card" ? "card" : "bog_loan",
        total: order.total,
        shipping: order.shipping,
        discount: order.discount,
        buyer: order.buyer,
        loan,
        items: order.items.map((item) => ({
          productId: item.productId,
          name: locale === "ka" ? item.nameKa : item.nameEn,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          image: item.image
        }))
      });

      if (bog.redirectUrl) {
        return { url: bog.redirectUrl, externalId: bog.bogOrderId, online: true };
      }
    } catch (error) {
      // Never lose the order: log and fall back to the manual confirmation page,
      // where the customer is told we'll call them.
      console.error("[payments] BOG order creation failed", error instanceof BogError ? { message: error.message, status: error.status, details: error.details } : error);
    }
  }

  const manual = await createManualCheckout({
    orderId: order.id,
    confirmationToken: order.confirmationToken,
    baseUrl,
    locale
  });

  return { url: manual.url, externalId: null, online: false };
}
