import { createVerify, randomUUID } from "crypto";

/**
 * Bank of Georgia — Payments API (https://api.bog.ge/docs/payments/introduction)
 *
 * Env:
 *   BOG_CLIENT_ID      — "Public Key" in the BOG Business Manager (manager.bog.ge)
 *   BOG_CLIENT_SECRET  — "Secret Key" in the BOG Business Manager
 *   BOG_CALLBACK_PUBLIC_KEY (optional) — the bank's RSA public key (PEM) from
 *     https://api.bog.ge/docs/payments/standard-process/callback, used to verify the
 *     Callback-Signature header. Even without it, callbacks are safe: we never trust the
 *     callback body — we always re-fetch the order status from the BOG API.
 */

const TOKEN_URL = "https://oauth2.bog.ge/auth/realms/bog/protocol/openid-connect/token";
const API_BASE = "https://api.bog.ge/payments/v1";

export type BogPaymentMethod = "card" | "bog_loan";

export type BogOrderStatusKey =
  | "created"
  | "processing"
  | "completed"
  | "rejected"
  | "refund_requested"
  | "refunded"
  | "refunded_partially"
  | "auth_requested"
  | "blocked"
  | "partial_completed";

export type BogReceipt = {
  order_id: string;
  external_order_id?: string;
  order_status?: { key: BogOrderStatusKey; value?: string };
  purchase_units?: { request_amount?: string | number; transfer_amount?: string | number; currency_code?: string };
  payment_detail?: { transfer_method?: { key?: string } };
  reject_reason?: string;
};

export class BogError extends Error {
  constructor(
    message: string,
    public status?: number,
    public details?: unknown
  ) {
    super(message);
    this.name = "BogError";
  }
}

export function isBogConfigured() {
  return Boolean(process.env.BOG_CLIENT_ID && process.env.BOG_CLIENT_SECRET);
}

let cachedToken: { value: string; expiresAt: number } | null = null;

function resolveExpiry(expiresIn: unknown) {
  const now = Date.now();
  const value = Number(expiresIn);
  const fallback = now + 5 * 60 * 1000;
  if (!Number.isFinite(value) || value <= 0) return fallback;
  // The docs are ambiguous (seconds vs. a millisecond timestamp) — handle both.
  if (value < 10_000_000) return now + Math.max(value - 60, 30) * 1000;
  if (value > now) return value - 60_000;
  return fallback;
}

async function getAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.value;
  }

  const clientId = process.env.BOG_CLIENT_ID;
  const clientSecret = process.env.BOG_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new BogError("BOG_CLIENT_ID / BOG_CLIENT_SECRET are not set");
  }

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`
    },
    body: new URLSearchParams({ grant_type: "client_credentials" }),
    cache: "no-store"
  });

  if (!response.ok) {
    cachedToken = null;
    throw new BogError(`BOG auth failed (${response.status})`, response.status, await safeText(response));
  }

  const data = (await response.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) {
    throw new BogError("BOG auth returned no access_token");
  }

  cachedToken = { value: data.access_token, expiresAt: resolveExpiry(data.expires_in) };
  return cachedToken.value;
}

async function safeText(response: Response) {
  try {
    return (await response.text()).slice(0, 2000);
  } catch {
    return undefined;
  }
}

const money = (value: number) => Math.round(value * 100) / 100;

export async function createBogOrder(input: {
  orderId: string;
  orderNumber: string;
  confirmationToken: string;
  baseUrl: string;
  locale: "ka" | "en";
  method: BogPaymentMethod | "any";
  total: number;
  shipping: number;
  discount: number;
  items: Array<{ productId: string; name: string; quantity: number; unitPrice: number; image?: string | null }>;
  buyer?: { fullName?: string | null; phone?: string | null };
  /** From the BOG installment calculator (discount_code + month). */
  loan?: { type: string; month: number };
}) {
  const token = await getAccessToken();
  const baseUrl = input.baseUrl.replace(/\/$/, "");
  const confirmationUrl = `${baseUrl}/${input.locale}/order-confirmation/${input.orderId}?token=${input.confirmationToken}`;

  const body: Record<string, unknown> = {
    callback_url: `${baseUrl}/api/payments/bog/callback`,
    external_order_id: input.orderNumber,
    application_type: "web",
    ttl: 30,
    purchase_units: {
      currency: "GEL",
      total_amount: money(input.total),
      ...(input.discount > 0 ? { total_discount_amount: money(input.discount) } : {}),
      ...(input.shipping > 0 ? { delivery: { amount: money(input.shipping) } } : {}),
      basket: input.items.map((item) => ({
        product_id: item.productId,
        description: item.name.slice(0, 120),
        quantity: item.quantity,
        unit_price: money(item.unitPrice),
        ...(item.image && item.image.startsWith("http") ? { image: item.image } : {})
      }))
    },
    redirect_urls: {
      success: `${confirmationUrl}&payment=success`,
      fail: `${confirmationUrl}&payment=failed`
    }
  };

  if (input.buyer?.fullName || input.buyer?.phone) {
    body.buyer = {
      ...(input.buyer.fullName ? { full_name: input.buyer.fullName } : {}),
      ...(input.buyer.phone ? { masked_phone: input.buyer.phone } : {})
    };
  }

  if (input.method === "card") {
    body.payment_method = ["card"];
  } else if (input.method === "bog_loan" && input.loan) {
    body.payment_method = ["bog_loan"];
    body.config = { loan: { type: input.loan.type, month: input.loan.month } };
  }
  // method "any" (or bog_loan without calculator data): BOG shows every method enabled for the merchant.

  const response = await fetch(`${API_BASE}/ecommerce/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "Accept-Language": input.locale,
      "Idempotency-Key": randomUUID()
    },
    body: JSON.stringify(body),
    cache: "no-store"
  });

  if (!response.ok) {
    if (response.status === 401) cachedToken = null;
    throw new BogError(`BOG create order failed (${response.status})`, response.status, await safeText(response));
  }

  const data = (await response.json()) as { id: string; _links?: { redirect?: { href?: string } } };

  return {
    bogOrderId: data.id,
    redirectUrl: data._links?.redirect?.href ?? null
  };
}

export async function getBogReceipt(bogOrderId: string): Promise<BogReceipt> {
  const token = await getAccessToken();
  const response = await fetch(`${API_BASE}/receipt/${encodeURIComponent(bogOrderId)}`, {
    headers: { Authorization: `Bearer ${token}`, "Accept-Language": "en" },
    cache: "no-store"
  });

  if (!response.ok) {
    if (response.status === 401) cachedToken = null;
    throw new BogError(`BOG receipt failed (${response.status})`, response.status, await safeText(response));
  }

  return (await response.json()) as BogReceipt;
}

/**
 * Verifies the Callback-Signature header (SHA256withRSA over the raw body).
 * Returns null when no public key is configured (verification skipped).
 */
export function verifyBogCallbackSignature(rawBody: string, signature: string | null): boolean | null {
  const pem = process.env.BOG_CALLBACK_PUBLIC_KEY?.replace(/\\n/g, "\n").trim();
  if (!pem) return null;
  if (!signature) return false;

  try {
    const verifier = createVerify("SHA256");
    verifier.update(rawBody, "utf8");
    verifier.end();
    return verifier.verify(pem, signature, "base64");
  } catch {
    return false;
  }
}
