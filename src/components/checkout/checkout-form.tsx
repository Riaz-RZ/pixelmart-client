"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useCartHydration } from "@/hooks/use-cart-hydration";
import { useCheckout } from "@/lib/queries/orders";
import { formatMoney } from "@/lib/format";

export function CheckoutForm() {
  const router = useRouter();
  const { lines, products, isLoading, error, unavailable } = useCartHydration();
  const checkout = useCheckout();

  if (isLoading) {
    return (
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Skeleton className="h-80 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (error) {
    return <ErrorState onRetry={() => window.location.reload()} />;
  }

  if (lines.length === 0) {
    return (
      <div className="rounded-md border border-border bg-card">
        <EmptyState
          title="Your cart is empty"
          description="Add a product before starting checkout."
          action={
            <Button asChild>
              <Link href="/products">Explore products</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const subtotal = products.reduce((total, product) => {
    const quantity = lines.find((line) => line.productId === product._id)?.quantity ?? 0;
    return total + product.effectivePrice * quantity;
  }, 0);

  function submit() {
    checkout.mutate(
      {
        items: lines
          .filter((line) => products.some((product) => product._id === line.productId))
          .map((line) => ({ productId: line.productId, quantity: line.quantity })),
      },
      {
        onSuccess: (data) => {
          window.sessionStorage.setItem(
            "pixelmart-last-order",
            JSON.stringify({
              orderNo: data.order.orderNo,
              sessionId: data.checkout.url.match(/(?:session_id|sessionId)=([^&]+)/)?.[1],
            }),
          );
          window.location.assign(data.checkout.url);
        },
      },
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section className="space-y-4" aria-label="Checkout items">
        {products.map((product) => {
          const line = lines.find((item) => item.productId === product._id);
          if (!line) return null;
          return (
            <article key={product._id} className="flex items-center justify-between gap-4 rounded-md border border-border bg-card p-4">
              <div className="min-w-0">
                <p className="truncate font-display font-semibold">{product.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Quantity {line.quantity} · {product.sellerName}
                </p>
              </div>
              <span className="shrink-0 font-mono text-sm font-semibold">
                {formatMoney(product.effectivePrice * line.quantity)}
              </span>
            </article>
          );
        })}
      </section>

      <aside className="h-fit rounded-md border border-border bg-card p-5 lg:sticky lg:top-24">
        <h2 className="font-display text-lg font-semibold">Payment summary</h2>
        <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
          <span className="text-sm text-muted-foreground">Total</span>
          <span className="font-mono font-semibold">{formatMoney(subtotal)}</span>
        </div>
        {unavailable.length > 0 ? (
          <p className="mt-4 text-sm text-warning">
            Remove unavailable items before continuing.
          </p>
        ) : null}
        {checkout.error ? (
          <p role="alert" className="mt-4 text-sm text-destructive">
            Checkout could not be started. Please try again.
          </p>
        ) : null}
        <Button
          size="lg"
          className="mt-6 w-full"
          loading={checkout.isPending}
          disabled={unavailable.length > 0}
          onClick={submit}
        >
          Pay securely
        </Button>
        <Button variant="ghost" className="mt-2 w-full" onClick={() => router.push("/cart")}>
          Back to cart
        </Button>
      </aside>
    </div>
  );
}
