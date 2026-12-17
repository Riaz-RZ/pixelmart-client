"use client";

import { useRouter, useSearchParams } from "next/navigation";

import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney } from "@/lib/format";
import { useAdminPayments } from "@/lib/queries/admin";

export default function AdminPaymentsPage() {
  const router = useRouter();
  const params = useSearchParams();
  const page = Number(params.get("page") ?? "1");
  const q = params.get("q") ?? undefined;
  const status = params.get("status") ?? undefined;
  const payments = useAdminPayments({ q, status, page });

  function setParam(name: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(name, value); else next.delete(name);
    next.delete("page");
    router.push(`/dashboard/admin/payments${next.toString() ? `?${next.toString()}` : ""}`);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Payments" description="Read-only Stripe payment summaries." />
      <div className="flex flex-wrap gap-3">
        <input defaultValue={q ?? ""} onBlur={(event) => setParam("q", event.target.value)} placeholder="Transaction or order number" aria-label="Search payments" className="h-10 min-w-56 rounded-sm border border-input bg-card px-3 text-sm" />
        <select value={status ?? ""} onChange={(event) => setParam("status", event.target.value)} className="h-10 rounded-sm border border-input bg-card px-3 text-sm">
          <option value="">All statuses</option><option value="pending">Pending</option><option value="paid">Paid</option><option value="failed">Failed</option><option value="refunded">Refunded</option>
        </select>
      </div>
      {payments.isLoading ? <div className="space-y-3">{[1,2,3].map((item)=><Skeleton key={item} className="h-24 w-full" />)}</div> : payments.error ? <ErrorState onRetry={() => void payments.refetch()} /> : (payments.data?.payments.length ?? 0) === 0 ? <Card><EmptyState title="No payments found" description="Change the search or payment status." /></Card> : (
        <div className="space-y-3">
          {payments.data?.payments.map((payment) => (
            <Card key={`${payment.orderNo}-${payment.transactionId}`} className="p-4">
              <div className="flex flex-wrap justify-between gap-4">
                <div><p className="font-mono text-sm font-semibold">{payment.transactionId}</p><p className="mt-1 text-sm text-muted-foreground">{payment.buyer.name} · {payment.buyer.email}</p><p className="mt-1 font-mono text-xs text-muted-foreground">{payment.orderNo}</p></div>
                <div className="text-right"><p className="font-mono font-semibold">{formatMoney(payment.amount)}</p><p className="mt-1 text-xs capitalize text-muted-foreground">{payment.status} · {payment.gateway}</p></div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
