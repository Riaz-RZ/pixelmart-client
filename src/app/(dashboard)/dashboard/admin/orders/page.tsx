"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatMoney } from "@/lib/format";
import { useAdminOrders } from "@/lib/queries/admin";
import type { OrderStatus } from "@/types/models";

export default function AdminOrdersPage() {
  const router = useRouter();
  const params = useSearchParams();
  const page = Number(params.get("page") ?? "1");
  const q = params.get("q") ?? undefined;
  const rawStatus = params.get("status");
  const status: OrderStatus | undefined =
    rawStatus === "pending" ||
    rawStatus === "paid" ||
    rawStatus === "failed" ||
    rawStatus === "cancelled"
      ? rawStatus
      : undefined;
  const orders = useAdminOrders({ q, status, page });

  function setParam(name: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(name, value); else next.delete(name);
    next.delete("page");
    router.push(`/dashboard/admin/orders${next.toString() ? `?${next.toString()}` : ""}`);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Orders" description="Search orders and payment records. Status changes come from Stripe." />
      <div className="flex flex-wrap gap-3">
        <input defaultValue={q ?? ""} onBlur={(event) => setParam("q", event.target.value)} placeholder="Order number or buyer email" aria-label="Search orders" className="h-10 min-w-56 rounded-sm border border-input bg-card px-3 text-sm" />
        <select value={status ?? ""} onChange={(event) => setParam("status", event.target.value)} className="h-10 rounded-sm border border-input bg-card px-3 text-sm">
          <option value="">All statuses</option><option value="pending">Pending</option><option value="paid">Paid</option><option value="failed">Failed</option><option value="cancelled">Cancelled</option>
        </select>
      </div>
      {orders.isLoading ? <div className="space-y-3">{[1,2,3].map((item)=><Skeleton key={item} className="h-24 w-full" />)}</div> : orders.error ? <ErrorState onRetry={() => void orders.refetch()} /> : (orders.data?.orders.length ?? 0) === 0 ? <Card><EmptyState title="No orders found" description="Change the search or status filter." /></Card> : (
        <div className="space-y-3">
          {orders.data?.orders.map((order) => (
            <Link key={order._id} href={`/dashboard/admin/orders/${encodeURIComponent(order.orderNo)}`}>
              <Card className="p-4">
                <div className="flex flex-wrap justify-between gap-4">
                  <div><p className="font-mono font-semibold">{order.orderNo}</p><p className="mt-1 text-sm text-muted-foreground">{order.buyerName} · {order.buyerEmail}</p><p className="mt-1 text-xs text-muted-foreground">{formatDate(order.createdAt)}</p></div>
                  <div className="text-right"><p className="font-mono font-semibold">{formatMoney(order.total)}</p><p className="mt-1 text-xs capitalize text-muted-foreground">{order.status} · {order.payment.status}</p></div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
