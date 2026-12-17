"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { RoleGuard } from "@/lib/guards";
import { formatDate, formatMoney } from "@/lib/format";
import { useOrders } from "@/lib/queries/orders";
import type { OrderStatus } from "@/types/models";

const STATUS_OPTIONS: { value: "" | OrderStatus; label: string }[] = [
  { value: "", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
];

export default function BuyerOrdersPage() {
  return (
    <RoleGuard capability="purchase">
      <BuyerOrders />
    </RoleGuard>
  );
}

function BuyerOrders() {
  const router = useRouter();
  const params = useSearchParams();
  const page = Number(params.get("page") ?? "1");
  const statusParam = params.get("status");
  const status: OrderStatus | undefined =
    statusParam === "pending" ||
    statusParam === "paid" ||
    statusParam === "failed" ||
    statusParam === "cancelled"
      ? statusParam
      : undefined;
  const orders = useOrders(page, status);
  const data = orders.data;

  function setParam(name: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(name, value);
    else next.delete(name);
    if (name !== "page") next.delete("page");
    router.push(`/dashboard/orders${next.toString() ? `?${next.toString()}` : ""}`);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Purchases" description="Review and open your order history." />

      <div className="flex items-center gap-3">
        <label htmlFor="order-status" className="text-sm font-medium">Status</label>
        <select
          id="order-status"
          value={status ?? ""}
          onChange={(event) => setParam("status", event.target.value)}
          className="h-10 rounded-sm border border-input bg-card px-3 text-sm"
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {orders.isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-28 w-full" />
          ))}
        </div>
      ) : orders.error ? (
        <ErrorState onRetry={() => void orders.refetch()} />
      ) : (orders.data?.orders.length ?? 0) === 0 ? (
        <Card>
          <EmptyState
            title="No orders found"
            description="Your purchases will appear here after checkout."
          />
        </Card>
      ) : (
        <>
          <div className="space-y-4">
            {data?.orders.map((order) => (
              <Link
                key={order._id}
                href={`/dashboard/orders/${encodeURIComponent(order.orderNo)}`}
                className="block"
              >
                <Card className="p-5 transition-colors hover:border-primary/50">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="font-mono text-sm font-semibold">{order.orderNo}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {formatDate(order.createdAt)} · {order.items.length} {order.items.length === 1 ? "item" : "items"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-semibold">{formatMoney(order.total)}</p>
                      <p className="mt-1 text-xs capitalize text-muted-foreground">
                        {order.payment.status}
                      </p>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>

          {data && data.pagination.totalPages > 1 ? (
            <nav aria-label="Purchase pages" className="flex items-center justify-between">
              <Button
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setParam("page", String(Math.max(1, page - 1)))}
              >
                Previous
              </Button>
              <p className="text-sm text-muted-foreground">
                Page {data?.pagination.page} of {data?.pagination.totalPages}
              </p>
              <Button
                variant="secondary"
                disabled={data ? page >= data.pagination.totalPages : true}
                onClick={() => setParam("page", String(page + 1))}
              >
                Next
              </Button>
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}
