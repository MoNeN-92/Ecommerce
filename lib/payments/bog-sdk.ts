"use client";

/**
 * Bank of Georgia installment calculator (front-end SDK).
 * https://api.bog.ge/docs/payments/external-orders/modal
 */

export type BogCalculatorSelection = { amount: number; month: number; discount_code: string };

type BogSdk = {
  Calculator: {
    open: (options: {
      amount: number;
      bnpl?: boolean | null;
      onClose?: () => void;
      onRequest: (
        selected: BogCalculatorSelection,
        successCb: (orderId: string) => void,
        closeCb: () => void
      ) => void | false;
      onComplete?: (data: { redirectUrl: string }) => void | false;
    }) => void;
    close: () => void;
  };
};

declare global {
  interface Window {
    BOG?: BogSdk;
  }
}

let loading: Promise<BogSdk> | null = null;

export function loadBogSdk(clientId: string): Promise<BogSdk> {
  if (typeof window === "undefined") return Promise.reject(new Error("BOG SDK needs a browser"));
  if (window.BOG?.Calculator) return Promise.resolve(window.BOG);
  if (loading) return loading;

  loading = new Promise<BogSdk>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://webstatic.bog.ge/bog-sdk/bog-sdk.js?version=2&client_id=${encodeURIComponent(clientId)}`;
    script.async = true;
    const timer = window.setTimeout(() => reject(new Error("BOG SDK load timeout")), 15000);
    script.onload = () => {
      window.clearTimeout(timer);
      if (window.BOG?.Calculator) resolve(window.BOG);
      else reject(new Error("BOG SDK loaded without Calculator"));
    };
    script.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error("BOG SDK failed to load"));
    };
    document.head.appendChild(script);
  }).catch((error) => {
    loading = null;
    throw error;
  });

  return loading;
}
