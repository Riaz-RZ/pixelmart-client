/**
 * Blocked-account signal bus (plan §13.3 / ROUTE_MAP §11).
 *
 * `lib/api.ts` calls `notifyAccountBlocked()` whenever the server answers
 * `403 ACCOUNT_BLOCKED` — from any query, mutation or direct call — and the
 * global `BlockedDialog` subscribes here. A tiny listener set instead of a
 * DOM event so the flow stays typed and SSR-safe (no `window` access).
 */
type Listener = () => void;

const listeners = new Set<Listener>();

/** Fired by the API seam on `403 ACCOUNT_BLOCKED`. */
export function notifyAccountBlocked(): void {
  listeners.forEach((listener) => listener());
}

/** Subscribe to blocked-account notices; returns an unsubscribe function. */
export function onAccountBlocked(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
