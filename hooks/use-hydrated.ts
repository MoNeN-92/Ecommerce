"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * true in the browser after hydration, false during SSR.
 * Use before rendering values that come from localStorage (cart) to avoid hydration mismatches.
 */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
}
