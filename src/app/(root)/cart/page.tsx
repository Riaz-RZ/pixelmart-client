"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { CartLine } from "@/components/cart/cart-line";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useCartHydration } from "@/hooks/use-cart-hydration";
import { useSession } from "@/lib/auth-client";
import { formatMoney } from "@/lib/format";
import { isRole } from "@/lib/rbac";
import { useCartStore } from "@/store/cart";

export default function CartPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const role = session ? (isRole(session.user.role) ? session.user.role : null) : null;
  const setQuantity = useCartStore((state) => state.setQuantity);
  const remove = useCartStore((state) => state.remove);
  const clear = useCartStore((state) => state.clear);
  const { lines, products, isLoading, error, unavailable } = useCartHydration();

  useEffect(() => {
    if (role === "seller" || role === "admin") {
      router.replace("/unauthorized");
    }
  }, [role, router]);

  if (role === "seller" || role === "admin") return null;

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-10 w-40" />
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-4">
            {[1, 2].map((item) => (
              <Skeleton key={item} className="h-36 w-full" />
            ))}
          </div>
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <ErrorState onRetry={() => window.location.reload()} />
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="font-display text-3xl font-bold">Your cart</h1>
        <div className="mt-6 rounded-md border border-border bg-card">
          <EmptyState
            title="Your cart is empty"
            description="Explore the catalog and add a digital product."
            action={
              <Button asChild>
                <Link href="/products">Explore products</Link>
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  const subtotal = products.reduce((total, product) => {
    const quantity = lines.find((line) => line.productId === product._id)?.quantity ?? 0;
    return total + product.effectivePrice * quantity;
  }, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Your cart</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {lines.length} {lines.length === 1 ? "item" : "items"}
          </p>
        </div>
        <Button variant="ghost" onClick={clear}>Clear cart</Button>
      </header>

      {unavailable.length > 0 ? (
        <div className="mt-6 rounded-md border border-warning/40 bg-warning/10 p-4 text-sm">
          {unavailable.length} unavailable {unavailable.length === 1 ? "item was" : "items were"} removed from checkout availability.
        </div>
      ) : null}

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          {products.map((product) => {
            const line = lines.find((item) => item.productId === product._id);
            if (!line) return null;
            return (
              <CartLine
                key={product._id}
                product={product}
                quantity={line.quantity}
                onQuantityChange={(quantity) => setQuantity(product._id, quantity)}
                onRemove={() => remove(product._id)}
              />
            );
          })}
        </div>

        <aside className="h-fit rounded-md border border-border bg-card p-5 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-semibold">Order summary</h2>
          <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
            <span className="text-sm text-muted-foreground">Subtotal</span>
            <span className="font-mono font-semibold">{formatMoney(subtotal)}</span>
          </div>
          <Button asChild size="lg" className="mt-6 w-full" disabled={unavailable.length === lines.length}>
            <Link href="/checkout">Continue to checkout</Link>
          </Button>
        </aside>
      </div>
    </div>
  );
}
