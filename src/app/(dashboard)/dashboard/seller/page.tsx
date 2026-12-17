"use client";

import { DollarSign, Package, ReceiptText, ShoppingBag } from "lucide-react";

import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { BestSellersChart, SalesChart } from "@/components/dashboard/chart-card";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney } from "@/lib/format";
import { useSellerStats } from "@/lib/queries/seller";

export default function SellerDashboardHomePage() {
  const stats = useSellerStats();

  if (stats.isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Seller overview" description="Your products, sales and earnings." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-24 w-full" />
          ))}
        </div>
      </div>
    );
  }
  if (stats.error) return <ErrorState onRetry={() => void stats.refetch()} />;
  const data = stats.data;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Seller overview"
        description="Your products, sales and earnings at a glance."
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Package} label="Products" value={data.overview.totalProducts} />
        <StatCard icon={ShoppingBag} label="Total sales" value={data.overview.totalSales} />
        <StatCard icon={DollarSign} label="Gross earnings" value={formatMoney(data.overview.grossEarnings)} />
        <StatCard icon={ReceiptText} label="Net earnings" value={formatMoney(data.overview.netEarnings)} />
      </div>

      {data.monthlySales.length === 0 && data.bestSellers.length === 0 ? (
        <EmptyState
          title="No sales data yet"
          description="Sales and earnings will appear after customers complete orders."
        />
      ) : (
        <div className="grid gap-6 xl:grid-cols-2">
          <SalesChart data={data.monthlySales} />
          <BestSellersChart
            data={data.bestSellers.map((item) => ({
              title: item.title,
              totalSales: item.totalSales,
            }))}
          />
        </div>
      )}
    </div>
  );
}
