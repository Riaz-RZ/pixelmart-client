"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ShoppingBag } from "lucide-react";

import { useSession } from "@/lib/auth-client";
import { hasCapability, isRole } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import { useCartCount } from "@/store/cart";

/**
 * Hydration gate — localStorage is unavailable during SSR, so the count
 * renders only after hydration: `useSyncExternalStore` returns the server
 * snapshot (`false`) during the hydration render and flips to `true` on
 * the client without a setState-in-effect cascade.
 */
const subscribe = () => () => {};
const serverSnapshot = () => false;
const clientSnapshot = () => true;

/**
 * Navbar cart badge (DESIGN_SYSTEM §9.1 / ROUTE_MAP §10): visible for
 * guests and buyers, hidden for seller/admin (role-hiding, plan §7.4).
 * Count swap animates via `layoutId` + `AnimatePresence` (plan §15).
 */
export function CartBadge({ className }: { className?: string }) {
  const { data: session, isPending } = useSession();
  const count = useCartCount();
  const mounted = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);

  // Pending = guest default (shown); if the session resolves to a
  // seller/admin the badge disappears on the next render.
  const role = session ? (isRole(session.user.role) ? session.user.role : "buyer") : null;
  const visible = isPending || role === null || hasCapability(role, "purchase");
  if (!visible) return null;

  const showCount = mounted && count > 0;

  return (
    <Link
      href="/cart"
      aria-label={showCount ? `Cart, ${count} items` : "Cart"}
      className={cn(
        "relative inline-flex size-9 items-center justify-center rounded-sm text-foreground transition-colors duration-tap hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring",
        className,
      )}
    >
      <ShoppingBag className="size-5" aria-hidden="true" />
      <AnimatePresence>
        {showCount ? (
          <motion.span
            key={count}
            layoutId="cart-count"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute -right-1 -top-1 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-4 tabular-nums text-primary-foreground"
          >
            {count > 99 ? "99+" : count}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </Link>
  );
}
