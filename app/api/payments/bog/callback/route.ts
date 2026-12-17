import { NextResponse } from "next/server";
import { verifyBogCallbackSignature } from "@/lib/payments/providers/bog";
import { syncOrderPaymentWithBog } from "@/lib/services/orders";

export const dynamic = "force-dynamic";

/**
 * Bank of Georgia payment callback.
 * https://api.bog.ge/docs/payments/standard-process/callback
 *
 * The body is only used to find which order changed. The real status is always fetched
 * from the BOG API (syncOrderPaymentWithBog), so a forged callback cannot mark an order as paid.
 */
export async function POST(request: Request) {
  const rawBody = await request.text();

  // Verify on the raw body before parsing (field order matters for the signature).
  const signatureValid = verifyBogCallbackSignature(rawBody, request.headers.get("Callback-Signature"));
  if (signatureValid === false) {
    console.warn("[bog-callback] invalid signature");
    return NextResponse.json({ message: "Invalid signature" }, { status: 401 });
  }

  let bogOrderId: string | undefined;
  try {
    const payload = JSON.parse(rawBody) as { event?: string; body?: { order_id?: string } };
    bogOrderId = payload.body?.order_id;
  } catch {
    return NextResponse.json({ message: "Invalid JSON" }, { status: 400 });
  }

  if (!bogOrderId) {
    return NextResponse.json({ message: "Missing order_id" }, { status: 400 });
  }

  try {
    await syncOrderPaymentWithBog({ bogOrderId });
  } catch (error) {
    console.error("[bog-callback] sync failed", error);
    // Non-200 makes the bank retry later.
    return NextResponse.json({ message: "Sync failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
