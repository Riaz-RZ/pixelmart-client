import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function CheckoutCancelPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="rounded-md border border-border bg-card p-8 text-center">
        <h1 className="font-display text-3xl font-bold">Payment cancelled</h1>
        <p className="mt-2 text-muted-foreground">
          Nothing was charged. Your cart is still available.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/cart">Return to cart</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/products">Keep browsing</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
