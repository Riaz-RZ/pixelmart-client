"use client";

import { useSearchParams } from "next/navigation";

import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatMoney } from "@/lib/format";
import { useSellerSales } from "@/lib/queries/seller";

export default function SellerSalesPage() {
  const params = useSearchParams();
  const page = Number(params.get("page") ?? "1");
  const sales = useSellerSales(page, params.get("from") ?? undefined, params.get("to") ?? undefined);

  return (
    <div className="space-y-6">
      <PageHeader title="Sales / Orders" description="Paid sales for products you own." />
      {sales.isLoading ? (
        <div className="space-y-4">{[1, 2, 3].map((item) => <Skeleton key={item} className="h-24 w-full" />)}</div>
      ) : sales.error ? (
        <ErrorState onRetry={() => void sales.refetch()} />
      ) : (sales.data?.sales.length ?? 0) === 0 ? (
        <Card><EmptyState title="No paid sales" description="Paid sales will appear here after an order is completed." /></Card>
      ) : (
        <div className="space-y-3">
          {sales.data?.sales.map((sale) => (
            <Card key={`${sale.orderNo}-${sale.productId}`} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-display font-semibold">{sale.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {sale.orderNo} · {formatDate(sale.purchasedAt)} · Quantity {sale.quantity}
                  </p>
                </div>
                <div className="text-right font-mono text-sm">
                  <p>{formatMoney(sale.gross)} gross</p>
                  <p className="text-muted-foreground">{formatMoney(sale.net)} net</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
