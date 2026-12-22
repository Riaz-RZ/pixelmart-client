"use client";

import { Clock3, Package, ShoppingBag, UserCheck, Users, WalletCards, Store } from "lucide-react";

import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import {
  CategoryDistributionChart,
  RegistrationsChart,
  SalesChart,
} from "@/components/dashboard/chart-card";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { CATEGORIES } from "@/lib/constants";
import { formatMoney } from "@/lib/format";
import { useAdminStats } from "@/lib/queries/admin";

/** Category enum value → display label (falls back to the raw value). */
function categoryLabel(value: string) {
  return CATEGORIES.find((item) => item.value === value)?.label ?? value;
}

export default function AdminDashboardHomePage() {
  const stats = useAdminStats();
  if (stats.isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Admin overview" description="Platform health, pending work and moderation queues." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7].map((item) => (
            <Skeleton key={item} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }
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
        <StatCard icon={Users} label="Total users" value={data.totals.users} />
        <StatCard icon={Store} label="Sellers" value={data.totals.sellers} />
        <StatCard icon={UserCheck} label="Buyers" value={data.totals.buyers} />
        <StatCard icon={Package} label="Total products" value={data.totals.products} />
        <StatCard icon={Clock3} label="Pending approvals" value={data.totals.pendingApprovals} />
        <StatCard icon={ShoppingBag} label="Total orders" value={data.totals.orders} />
        <StatCard icon={WalletCards} label="Verified revenue" value={formatMoney(data.totals.verifiedRevenue)} />
      </div>

      <SalesChart
        data={data.monthlySales.map((item) => ({
          month: item.month,
          gross: item.revenue,
          net: item.revenue,
        }))}
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <RegistrationsChart data={data.monthlyRegistrations} />
        <CategoryDistributionChart
          data={data.categoryDistribution.map((item) => ({
            category: categoryLabel(item.category),
            count: item.count,
          }))}
        />
      </div>
    </div>
  );
}
