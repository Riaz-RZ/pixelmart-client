 "use client";

import { use } from "react";
import Link from "next/link";

import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatMoney } from "@/lib/format";
import { useAdminOrder } from "@/lib/queries/admin";

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const order = useAdminOrder(decodeURIComponent(id));

  if (order.isLoading) return <Skeleton className="h-96 w-full" />;
  if (order.error) return <ErrorState onRetry={() => void order.refetch()} />;
  const data = order.data?.order;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader title={`Order ${data.orderNo}`} description={`Placed ${formatDate(data.createdAt)}`} />
        <Button asChild variant="secondary"><Link href="/dashboard/admin/orders">Back to orders</Link></Button>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <Card className="p-5">
          <h2 className="font-display text-lg font-semibold">Buyer</h2>
          <p className="mt-3 font-medium">{data.buyerName}</p><p className="text-sm text-muted-foreground">{data.buyerEmail}</p>
          <h2 className="mt-6 font-display text-lg font-semibold">Items</h2>
          <div className="mt-3 divide-y divide-border">
            {data.items.map((item) => (
              <div key={`${item.productId}-${item.quantity}`} className="flex justify-between gap-4 py-3"><div><p className="font-medium">{item.title}</p><p className="text-xs text-muted-foreground">Quantity {item.quantity} · {item.sellerName}</p></div><p className="font-mono text-sm">{formatMoney(item.unitPricePaid * item.quantity)}</p></div>
            ))}
          </div>
        </Card>
        <Card className="h-fit p-5">
          <h2 className="font-display text-lg font-semibold">Summary</h2>
          <dl className="mt-4 space-y-3 text-sm"><div className="flex justify-between"><dt>Status</dt><dd className="capitalize">{data.status}</dd></div><div className="flex justify-between"><dt>Payment</dt><dd className="capitalize">{data.payment.status}</dd></div><div className="flex justify-between border-t border-border pt-3 font-semibold"><dt>Total</dt><dd className="font-mono">{formatMoney(data.total)}</dd></div></dl>
          <p className="mt-4 text-xs text-muted-foreground">Payment and order status are managed by Stripe webhook events.</p>
        </Card>
      </div>
    </div>
  );
}
