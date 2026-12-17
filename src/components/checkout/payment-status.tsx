"use client";

import Link from "next/link";
import { CheckCircle2, Clock3, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { usePaymentStatus } from "@/lib/queries/orders";
import { useCartStore } from "@/store/cart";

export function PaymentStatus({ sessionId }: { sessionId: string }) {
  const clear = useCartStore((state) => state.clear);
  const [timedOut, setTimedOut] = useState(false);
  const status = usePaymentStatus(sessionId, !timedOut);
  const recorded = status.data?.recorded === true;

  useEffect(() => {
    if (recorded) clear();
  }, [recorded, clear]);

  useEffect(() => {
    if (!sessionId || recorded) return;
    const timeout = window.setTimeout(() => setTimedOut(true), 30000);
    return () => window.clearTimeout(timeout);
  }, [sessionId, recorded]);

  if (!sessionId) {
    return (
      <div className="rounded-md border border-border bg-card p-8 text-center">
        <h1 className="font-display text-2xl font-bold">Missing payment session</h1>
        <p className="mt-2 text-muted-foreground">
          We could not identify this checkout. No payment status was changed.
        </p>
        <Button asChild className="mt-6">
          <Link href="/cart">Return to cart</Link>
        </Button>
      </div>
    );
  }

  if (recorded) {
    return (
      <div className="rounded-md border border-success/30 bg-card p-8 text-center">
        <CheckCircle2 aria-hidden="true" className="mx-auto size-12 text-success" />
        <h1 className="mt-4 font-display text-3xl font-bold">Payment recorded</h1>
        <p className="mt-2 text-muted-foreground">
          Your order is paid and has been added to your purchases.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/dashboard/orders">View purchases</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/products">Continue exploring</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (timedOut) {
    return (
      <div className="rounded-md border border-warning/30 bg-card p-8 text-center">
        <Clock3 aria-hidden="true" className="mx-auto size-12 text-warning" />
        <h1 className="mt-4 font-display text-3xl font-bold">Payment is still processing</h1>
        <p className="mt-2 text-muted-foreground">
          Stripe confirmation can take a moment. You can check again without starting another payment.
        </p>
        <Button
          className="mt-6"
          loading={status.isFetching}
          onClick={() => {
            setTimedOut(false);
            void status.refetch();
          }}
        >
          <RefreshCw aria-hidden="true" />
          Check again
        </Button>
      </div>
    );
  }

  return (
    <div role="status" aria-live="polite" className="rounded-md border border-border bg-card p-8 text-center">
      <Clock3 aria-hidden="true" className="mx-auto size-12 text-brand-text" />
      <h1 className="mt-4 font-display text-3xl font-bold">Confirming payment</h1>
      <p className="mt-2 text-muted-foreground">
        We are checking the secure payment record.
      </p>
    </div>
  );
}
