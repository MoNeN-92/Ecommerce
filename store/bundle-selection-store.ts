"use client";

import { create } from "zustand";

/** Accessories ticked on a product page ("buy together"), keyed by main product id. Not persisted. */
type BundleSelectionState = {
  selected: Record<string, string[]>;
  toggle: (productId: string, accessoryId: string) => void;
  clear: (productId: string) => void;
};

export const useBundleSelection = create<BundleSelectionState>()((set) => ({
  selected: {},
  toggle: (productId, accessoryId) =>
    set((state) => {
      const current = state.selected[productId] ?? [];
      const next = current.includes(accessoryId) ? current.filter((id) => id !== accessoryId) : [...current, accessoryId];
      return { selected: { ...state.selected, [productId]: next } };
    }),
  clear: (productId) => set((state) => ({ selected: { ...state.selected, [productId]: [] } }))
}));

const EMPTY: string[] = [];
export function useSelectedAccessories(productId: string) {
  return useBundleSelection((state) => state.selected[productId] ?? EMPTY);
}
