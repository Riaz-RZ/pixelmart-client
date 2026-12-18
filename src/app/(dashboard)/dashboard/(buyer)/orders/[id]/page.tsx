"use client";

import { use } from "react";
import Image from "next/image";
import Link from "next/link";

import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { RoleGuard } from "@/lib/guards";
import { formatDate, formatMoney } from "@/lib/format";
import { useOrderDetail } from "@/lib/queries/orders";

export default function BuyerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <RoleGuard capability="purchase">
      <BuyerOrderDetail params={params} />
    </RoleGuard>
  );
}

function BuyerOrderDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return <OrderDetailContent id={decodeURIComponent(id)} />;
}

function OrderDetailContent({ id }: { id: string }) {
  const orderQuery = useOrderDetail(id);

  if (orderQuery.isLoading) return <Skeleton className="h-96 w-full" />;
  if (orderQuery.error) return <ErrorState onRetry={() => void orderQuery.refetch()} />;
  const order = orderQuery.data?.order;
  if (!order) {
    return (
      <Card>
        <EmptyState
          title="Order not found"
          description="This order is unavailable or does not belong to your account."
        />
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader
          title={`Order ${order.orderNo}`}
          description={`Placed ${formatDate(order.createdAt)}`}
        />
        <Button asChild variant="secondary">
          <Link href="/dashboard/orders">Back to purchases</Link>
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <Card className="p-5">
          <h2 className="font-display text-lg font-semibold">Items</h2>
          <div className="mt-4 divide-y divide-border">
            {order.items.map((item) => (
              <div key={`${item.productId}-${item.quantity}`} className="flex gap-4 py-4">
                {item.thumbnail ? (
                  <div className="relative size-20 shrink-0 overflow-hidden rounded-sm bg-surface-2">
                    <Image
                      src={item.thumbnail}
                      alt=""
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </div>
                ) : null}
                <div className="min-w-0 flex-1">
                  <p className="font-display font-semibold">{item.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {item.sellerName} · Quantity {item.quantity}
                  </p>
                  {order.payment.status === "paid" ? (
                    <Link
                      href={`/products/${encodeURIComponent(item.productId)}#reviews`}
                      className="mt-2 inline-block text-sm font-medium text-brand-text hover:underline"
                    >
                      Write review
                    </Link>
                  ) : null}
                </div>
                <p className="shrink-0 font-mono text-sm font-semibold">
                  {formatMoney(item.unitPricePaid * item.quantity)}
                </p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="h-fit p-5">
          <h2 className="font-display text-lg font-semibold">Order summary</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Payment</dt>
              <dd className="capitalize">{order.payment.status}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Order status</dt>
              <dd className="capitalize">{order.status}</dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-border pt-3">
              <dt>Subtotal</dt>
              <dd className="font-mono">{formatMoney(order.subtotal)}</dd>
            </div>
            {order.discountTotal > 0 ? (
              <div className="flex justify-between gap-4">
                <dt>Discount</dt>
                <dd className="font-mono">-{formatMoney(order.discountTotal)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-4 border-t border-border pt-3 font-semibold">
              <dt>Total</dt>
              <dd className="font-mono">{formatMoney(order.total)}</dd>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}
