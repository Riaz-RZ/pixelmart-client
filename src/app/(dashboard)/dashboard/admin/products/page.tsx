"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/dashboard/page-header";
import { PaginationBar } from "@/components/catalog/pagination-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { CATEGORIES } from "@/lib/constants";
import { formatMoney } from "@/lib/format";
import {
  useAdminProducts,
  useDeleteAdminProduct,
  useModerateProduct,
} from "@/lib/queries/admin";
import type { ProductCategory, ProductStatus } from "@/types/models";

export default function AdminProductsPage() {
  const router = useRouter();
  const params = useSearchParams();
  const page = Number(params.get("page") ?? "1");
  const q = params.get("q") ?? undefined;
  const rawStatus = params.get("status");
  const status: ProductStatus | undefined =
    rawStatus === "pending" ||
    rawStatus === "approved" ||
    rawStatus === "rejected" ||
    rawStatus === "archived"
      ? rawStatus
      : undefined;
  const rawCategory = params.get("category");
  const category: ProductCategory | undefined =
    CATEGORIES.some((item) => item.value === rawCategory)
      ? CATEGORIES.find((item) => item.value === rawCategory)?.value
      : undefined;
  const products = useAdminProducts({ q, status, category, page });
  const moderate = useModerateProduct();
  const remove = useDeleteAdminProduct();
  const [reason, setReason] = useState("");

  function setParam(name: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(name, value); else next.delete(name);
    next.delete("page");
    router.push(`/dashboard/admin/products${next.toString() ? `?${next.toString()}` : ""}`);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Products" description="Moderate product listings." />
      <div className="flex flex-wrap gap-3">
        <input defaultValue={q ?? ""} onBlur={(event) => setParam("q", event.target.value)} placeholder="Search products" aria-label="Search products" className="h-10 min-w-56 rounded-sm border border-input bg-card px-3 text-sm" />
        <select value={status ?? ""} onChange={(event) => setParam("status", event.target.value)} className="h-10 rounded-sm border border-input bg-card px-3 text-sm">
          <option value="">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="archived">Archived</option>
        </select>
        <select value={category ?? ""} onChange={(event) => setParam("category", event.target.value)} className="h-10 rounded-sm border border-input bg-card px-3 text-sm">
          <option value="">All categories</option>{CATEGORIES.map((item)=><option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
      </div>
      {products.isLoading ? <div className="space-y-3">{[1,2,3].map((item)=><Skeleton key={item} className="h-28 w-full" />)}</div> : products.error ? <ErrorState onRetry={() => void products.refetch()} /> : (products.data?.products.length ?? 0) === 0 ? <Card><EmptyState title="No products found" description="Change the moderation filters." /></Card> : (
        <>
        <div className="space-y-3">
          {products.data?.products.map((product) => (
            <Card key={product._id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-display text-lg font-semibold">{product.name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{product.sellerName} · {product.category} · <span className="capitalize">{product.status}</span></p>
                  {product.rejectionReason ? <p className="mt-2 text-sm text-destructive">{product.rejectionReason}</p> : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-2 font-mono text-sm font-semibold">{formatMoney(product.effectivePrice)}</span>
                  {product.status !== "approved" ? <Button size="sm" onClick={() => moderate.mutate({ id: product._id, action: "approve" }, { onSuccess: () => toast.success("Product approved."), onError: (error) => toast.error(error.message) })}>Approve</Button> : null}
                  {product.status !== "rejected" ? (
                    <Dialog>
                      <DialogTrigger asChild><Button size="sm" variant="destructive">Reject</Button></DialogTrigger>
                      <DialogContent>
                        <DialogHeader><DialogTitle>Reject product</DialogTitle><DialogDescription>Provide a reason for the seller.</DialogDescription></DialogHeader>
                        <Textarea value={reason} onChange={(event) => setReason(event.target.value)} minLength={5} maxLength={500} className="mt-4" />
                        <div className="mt-5 flex justify-end gap-2"><DialogClose asChild><Button variant="secondary">Cancel</Button></DialogClose><Button variant="destructive" loading={moderate.isPending} disabled={reason.trim().length < 5} onClick={() => moderate.mutate({ id: product._id, action: "reject", reason }, { onSuccess: () => toast.success("Product rejected."), onError: (error) => toast.error(error.message) })}>Reject product</Button></div>
                      </DialogContent>
                    </Dialog>
                  ) : null}
                  {product.status !== "archived" ? <Button size="sm" variant="secondary" onClick={() => moderate.mutate({ id: product._id, action: "archive" })}>Archive</Button> : <Button size="sm" variant="secondary" onClick={() => moderate.mutate({ id: product._id, action: "restore" })}>Restore</Button>}
                  <Button size="sm" variant="destructive" loading={remove.isPending} onClick={() => remove.mutate(product._id, { onSuccess: () => toast.success("Product deleted."), onError: (error) => toast.error(error.message) })}>Delete</Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
        {products.data?.pagination ? (
          <PaginationBar
            pagination={products.data.pagination}
            searchParams={params}
            basePath="/dashboard/admin/products"
          />
        ) : null}
        </>
      )}
    </div>
  );
}
