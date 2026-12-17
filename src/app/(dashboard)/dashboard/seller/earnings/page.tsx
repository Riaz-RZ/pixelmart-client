"use client";

import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/dashboard/stat-card";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney } from "@/lib/format";
import { useSellerEarnings } from "@/lib/queries/seller";
import { DollarSign, ReceiptText, WalletCards } from "lucide-react";

export default function SellerEarningsPage() {
  const earnings = useSellerEarnings();

  if (earnings.isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Earnings" description="Gross sales, commission and net earnings." />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }
  if (earnings.error) return <ErrorState onRetry={() => void earnings.refetch()} />;
  const data = earnings.data;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <PageHeader title="Earnings" description="Gross sales, commission and net earnings." />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={DollarSign} label="Gross sales" value={formatMoney(data.summary.grossSales)} />
        <StatCard icon={ReceiptText} label="Commission" value={formatMoney(data.summary.commission)} />
        <StatCard icon={WalletCards} label="Net earnings" value={formatMoney(data.summary.netEarnings)} />
      </div>

      {data.history.length === 0 ? (
        <Card><EmptyState title="No earnings history" description="Completed paid items will create earnings history." /></Card>
      ) : (
        <div className="space-y-3">
          {data.history.map((item) => (
            <Card key={`${item.orderNo}-${item.productId}`} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-display font-semibold">{item.title}</p>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">{item.orderNo}</p>
                </div>
                <div className="text-right font-mono text-sm">
                  <p>{formatMoney(item.gross)} gross</p>
                  <p className="text-muted-foreground">{formatMoney(item.net)} net</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
