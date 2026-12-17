"use client";

import { Package, ShoppingBag, Users, WalletCards } from "lucide-react";

import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { SalesChart } from "@/components/dashboard/chart-card";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney } from "@/lib/format";
import { useAdminStats } from "@/lib/queries/admin";

export default function AdminDashboardHomePage() {
  const stats = useAdminStats();
  if (stats.isLoading) return <Skeleton className="h-96 w-full" />;
  if (stats.error) return <ErrorState onRetry={() => void stats.refetch()} />;
  const data = stats.data;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin overview"
        description="Platform health, pending work and moderation queues."
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Users" value={data.totals.users} />
        <StatCard icon={Package} label="Approved products" value={data.totals.products} />
        <StatCard icon={ShoppingBag} label="Orders" value={data.totals.orders} />
        <StatCard icon={WalletCards} label="Verified revenue" value={formatMoney(data.totals.verifiedRevenue)} />
      </div>
      <SalesChart
        data={data.monthlySales.map((item) => ({
          month: item.month,
          gross: item.revenue,
          net: item.revenue,
        }))}
      />
    </div>
  );
}
