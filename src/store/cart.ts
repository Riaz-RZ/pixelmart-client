import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Cart (plan §6.5 / AGENTS §6): ids + quantities only — products are
 * hydrated through `GET /api/products/by-ids` (chunked ≤3) at render time,
 * and the server recomputes every price at checkout (contract §8 rule 4).
 * Persisted to localStorage; guests keep their cart across visits.
 */

export type CartLine = { productId: string; quantity: number };

/** §4.5-adjacent sanity bound — no line ever needs more than this. */
const MAX_QUANTITY = 99;

type CartState = {
  lines: CartLine[];
  add: (productId: string, quantity?: number) => void;
  remove: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
};

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      lines: [],

      add: (productId, quantity = 1) =>
        set((state) => {
          const existing = state.lines.find((l) => l.productId === productId);
          if (existing) {
            return {
              lines: state.lines.map((l) =>
                l.productId === productId
                  ? { ...l, quantity: Math.min(l.quantity + quantity, MAX_QUANTITY) }
                  : l,
              ),
            };
          }
          return {
            lines: [
              ...state.lines,
              { productId, quantity: Math.min(quantity, MAX_QUANTITY) },
            ],
          };
        }),

      remove: (productId) =>
        set((state) => ({
          lines: state.lines.filter((l) => l.productId !== productId),
        })),

      setQuantity: (productId, quantity) =>
        set((state) => ({
          lines:
            quantity <= 0
              ? state.lines.filter((l) => l.productId !== productId)
              : state.lines.map((l) =>
                  l.productId === productId
                    ? { ...l, quantity: Math.min(quantity, MAX_QUANTITY) }
                    : l,
                ),
        })),

      clear: () => set({ lines: [] }),
    }),
    { name: "pixelmart-cart", version: 1 },
  ),
);

/** Total item count for the navbar badge. */
export function useCartCount(): number {
  return useCartStore((state) =>
    state.lines.reduce((total, line) => total + line.quantity, 0),
  );
}
