"use client";

type FbqFn = (action: "track" | "trackCustom", event: string, params?: Record<string, unknown>) => void;
type GtagFn = (command: "event", event: string, params?: Record<string, unknown>) => void;

declare global {
  interface Window {
    fbq?: FbqFn;
    gtag?: GtagFn;
  }
}

export type CommerceEvent = "ViewContent" | "AddToCart" | "InitiateCheckout" | "Purchase" | "Lead";

const GA_EVENT_NAMES: Record<CommerceEvent, string> = {
  ViewContent: "view_item",
  AddToCart: "add_to_cart",
  InitiateCheckout: "begin_checkout",
  Purchase: "purchase",
  Lead: "generate_lead"
};

/**
 * Sends one commerce event to Meta Pixel and Google Analytics (whichever is loaded).
 */
export function trackEvent(
  event: CommerceEvent,
  data: { value?: number; currency?: string; contentIds?: string[]; contentName?: string; numItems?: number } = {}
) {
  if (typeof window === "undefined") return;

  const currency = data.currency ?? "GEL";

  try {
    window.fbq?.("track", event, {
      value: data.value,
      currency,
      content_ids: data.contentIds,
      content_name: data.contentName,
      content_type: "product",
      num_items: data.numItems
    });
  } catch {
    // never block the UI because of analytics
  }

  try {
    window.gtag?.("event", GA_EVENT_NAMES[event], {
      value: data.value,
      currency,
      items: data.contentIds?.map((id) => ({ item_id: id, item_name: data.contentName }))
    });
  } catch {
    // ignore
  }
}
