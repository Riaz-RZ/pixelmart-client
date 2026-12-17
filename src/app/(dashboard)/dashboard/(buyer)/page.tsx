"use client";

import Link from "next/link";
import { PackageCheck, ReceiptText, Star, WalletCards } from "lucide-react";

import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/dashboard/stat-card";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { RoleGuard } from "@/lib/guards";
import { useBuyerStats } from "@/lib/queries/orders";
import { formatMoney, formatDate } from "@/lib/format";

export default function DashboardHomePage() {
  return (
    <RoleGuard capability="purchase">
      <BuyerOverview />
    </RoleGuard>
  );
}

function BuyerOverview() {
  const stats = useBuyerStats();

  if (stats.isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Overview" description="Your account purchase summary." />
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
      <PageHeader title="Overview" description="Your purchases, account and review activity." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={ReceiptText} label="Purchases" value={data.overview.totalPurchases} />
        <StatCard icon={WalletCards} label="Total spent" value={formatMoney(data.overview.totalSpent)} />
        <StatCard icon={PackageCheck} label="Products owned" value={data.overview.purchasedProducts} />
        <StatCard icon={Star} label="Reviews" value={data.overview.totalReviews} />
      </div>

      <Card className="p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold">Recent purchases</h2>
          <Link href="/dashboard/orders" className="text-sm font-medium text-brand-text hover:underline">
            View all
          </Link>
        </div>
        {data.recentPurchases.length === 0 ? (
          <EmptyState
            title="No purchases yet"
            description="Your completed orders will appear here."
          />
        ) : (
          <div className="mt-4 divide-y divide-border">
            {data.recentPurchases.map((order) => (
              <Link
                key={order.orderNo}
                href={`/dashboard/orders/${encodeURIComponent(order.orderNo)}`}
                className="flex items-center justify-between gap-4 py-4 hover:text-brand-text"
              >
                <div>
                  <p className="font-mono text-sm font-semibold">{order.orderNo}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{formatDate(order.createdAt)}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm">{formatMoney(order.total)}</p>
                  <p className="mt-1 text-xs capitalize text-muted-foreground">
                    {order.paymentStatus}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
