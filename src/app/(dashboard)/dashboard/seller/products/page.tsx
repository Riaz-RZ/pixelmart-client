"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney } from "@/lib/format";
import {
  useDeleteSellerProduct,
  useSellerProducts,
} from "@/lib/queries/seller";
import type { ProductStatus } from "@/types/models";

const statuses: (" " | ProductStatus)[] = [
  " ",
  "approved",
  "pending",
  "rejected",
  "archived",
];

export default function SellerProductsPage() {
  const router = useRouter();
  const params = useSearchParams();
  const page = Number(params.get("page") ?? "1");
  const rawStatus = params.get("status");
  const status =
    rawStatus === "approved" ||
    rawStatus === "pending" ||
    rawStatus === "rejected" ||
    rawStatus === "archived"
      ? rawStatus
      : undefined;
  const q = params.get("q") ?? undefined;
  const products = useSellerProducts({ page, status, q });
  const remove = useDeleteSellerProduct();

  function setParam(name: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value.trim()) next.set(name, value);
    else next.delete(name);
    next.delete("page");
    router.push(`/dashboard/seller/products${next.toString() ? `?${next.toString()}` : ""}`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader title="Products" description="Create and manage your digital products." />
        <Button asChild>
          <Link href="/dashboard/seller/products/new">New product</Link>
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          defaultValue={q ?? ""}
          onBlur={(event) => setParam("q", event.target.value)}
          placeholder="Search products"
          aria-label="Search seller products"
          className="h-10 min-w-56 rounded-sm border border-input bg-card px-3 text-sm"
        />
        <select
          value={status ?? " "}
          onChange={(event) =>
            setParam("status", event.target.value === " " ? "" : event.target.value)
          }
          className="h-10 rounded-sm border border-input bg-card px-3 text-sm"
        >
          {statuses.map((item) => (
            <option key={item} value={item}>
              {item.trim() ? item : "All statuses"}
            </option>
          ))}
        </select>
      </div>

      {products.isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-28 w-full" />
          ))}
        </div>
      ) : products.error ? (
        <ErrorState onRetry={() => void products.refetch()} />
      ) : (products.data?.products.length ?? 0) === 0 ? (
        <Card>
          <EmptyState
            title="No products found"
            description="Create a product or change your filters."
            action={
              <Button asChild>
                <Link href="/dashboard/seller/products/new">Create product</Link>
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {products.data?.products.map((product) => (
            <Card key={product._id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-semibold">{product.name}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {product.category} · {product.status} · {product.totalSales} sales
                  </p>
                  {product.rejectionReason ? (
                    <p className="mt-2 text-sm text-destructive">{product.rejectionReason}</p>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <span className="mr-2 font-mono font-semibold">
                    {formatMoney(product.effectivePrice)}
                  </span>
                  <Button asChild variant="secondary" size="sm">
                    <Link href={`/dashboard/seller/products/${product._id}/edit`}>Edit</Link>
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    loading={remove.isPending}
                    onClick={() =>
                      remove.mutate(product._id, {
                        onSuccess: () => toast.success("Product updated."),
                        onError: () => toast.error("Could not update the product."),
                      })
                    }
                  >
                    {product.totalSales > 0 ? "Archive" : "Delete"}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
