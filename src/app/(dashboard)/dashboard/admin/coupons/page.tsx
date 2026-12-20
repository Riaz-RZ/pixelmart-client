"use client";

import { useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminCoupons,
  useCreateCoupon,
  useUpdateCoupon,
  useDeleteCoupon,
} from "@/lib/queries/admin";
import type { Coupon } from "@/types/models";

/**
 * Admin coupons (contract §6.11 — optional feature): definitions live in
 * `user.platform.coupons` on the platform admin, so this page only renders
 * the CRUD the server already enforces (unique uppercased codes, value
 * rules, expiry, usage limit). Checkout re-validates every coupon
 * server-side — nothing here is trusted (AGENTS §5).
 */
export default function AdminCouponsPage() {
  const coupons = useAdminCoupons();
  const create = useCreateCoupon();
  const update = useUpdateCoupon();
  const remove = useDeleteCoupon();
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Coupons"
        description="Create and manage platform discount codes buyers can apply at checkout."
        actions={
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button>New coupon</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create coupon</DialogTitle>
                <DialogDescription>
                  Codes are uppercased automatically and must be unique.
                </DialogDescription>
              </DialogHeader>
              <CouponForm
                pending={create.isPending}
                submitLabel="Create coupon"
                onSubmit={(body) =>
                  create.mutate(body, {
                    onSuccess: () => {
                      toast.success("Coupon created.");
                      setCreateOpen(false);
                    },
                    onError: (error) => toast.error(error.message),
                  })
                }
              />
            </DialogContent>
          </Dialog>
        }
      />

      {coupons.isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-20 w-full" />
          ))}
        </div>
      ) : coupons.error ? (
        <ErrorState onRetry={() => void coupons.refetch()} />
      ) : (coupons.data?.coupons.length ?? 0) === 0 ? (
        <Card>
          <EmptyState
            title="No coupons yet"
            description="Create your first discount code to use at checkout."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {coupons.data?.coupons.map((coupon) => (
            <CouponRow
              key={coupon._id}
              coupon={coupon}
              update={update}
              remove={remove}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function CouponRow({
  coupon,
  update,
  remove,
}: {
  coupon: Coupon;
  update: ReturnType<typeof useUpdateCoupon>;
  remove: ReturnType<typeof useDeleteCoupon>;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const expired = new Date(coupon.expiresAt) <= new Date();
  const usedUp = coupon.usedCount >= coupon.usageLimit;

  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="rounded-sm border border-primary/20 bg-primary/5 px-2 py-1 font-mono text-sm font-semibold">
            {coupon.code}
          </span>
          <span className="text-sm font-medium">
            {coupon.type === "percent"
              ? `${coupon.value}% off`
              : `$${coupon.value} off`}
          </span>
          <span className="text-sm text-muted-foreground">
            Expires {new Date(coupon.expiresAt).toLocaleDateString()}
          </span>
          <span className="text-sm text-muted-foreground">
            {coupon.usedCount}/{coupon.usageLimit} used
          </span>
          <span
            className={`rounded-sm px-2 py-0.5 text-xs font-medium ${
              coupon.active && !expired && !usedUp
                ? "bg-primary/10 text-primary"
                : "bg-muted text-muted-foreground"
            }`}
          >
            {!coupon.active
              ? "Inactive"
              : expired
                ? "Expired"
                : usedUp
                  ? "Limit reached"
                  : "Active"}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            loading={update.isPending}
            onClick={() =>
              update.mutate(
                { id: coupon._id, active: !coupon.active },
                {
                  onSuccess: () =>
                    toast.success(
                      coupon.active ? "Coupon deactivated." : "Coupon activated.",
                    ),
                  onError: (error) => toast.error(error.message),
                },
              )
            }
          >
            {coupon.active ? "Deactivate" : "Activate"}
          </Button>
          <Dialog open={editOpen} onOpenChange={setEditOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="secondary">
                Edit
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit coupon</DialogTitle>
                <DialogDescription>
                  Change any field; the code stays unique across coupons.
                </DialogDescription>
              </DialogHeader>
              <CouponForm
                initial={coupon}
                pending={update.isPending}
                submitLabel="Save changes"
                onSubmit={(body) =>
                  update.mutate(
                    { id: coupon._id, ...body },
                    {
                      onSuccess: () => {
                        toast.success("Coupon updated.");
                        setEditOpen(false);
                      },
                      onError: (error) => toast.error(error.message),
                    },
                  )
                }
              />
            </DialogContent>
          </Dialog>
          <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="destructive">
                Delete
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete coupon</DialogTitle>
                <DialogDescription>
                  &ldquo;{coupon.code}&rdquo; stops working immediately. Buyers
                  with it applied at checkout will need another code.
                </DialogDescription>
              </DialogHeader>
              <div className="mt-4 flex justify-end gap-2">
                <DialogClose asChild>
                  <Button variant="secondary">Cancel</Button>
                </DialogClose>
                <Button
                  variant="destructive"
                  loading={remove.isPending}
                  onClick={() =>
                    remove.mutate(coupon._id, {
                      onSuccess: () => {
                        toast.success("Coupon deleted.");
                        setDeleteOpen(false);
                      },
                      onError: (error) => toast.error(error.message),
                    })
                  }
                >
                  Delete coupon
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </Card>
  );
}

type CouponBody = {
  code: string;
  type: "percent" | "fixed";
  value: number;
  expiresAt: string;
  usageLimit: number;
};

type FormValues = {
  code: string;
  type: "percent" | "fixed";
  value: string;
  expiresAt: string;
  usageLimit: string;
};

/**
 * Shared create/edit form. Validation mirrors the server's rules
 * (couponService.parseCreate) so mistakes surface before the request, but
 * the server stays the authority — its errors toast below.
 */
function CouponForm({
  initial,
  pending,
  submitLabel,
  onSubmit,
}: {
  initial?: Coupon;
  pending: boolean;
  submitLabel: string;
  onSubmit: (body: CouponBody & { active?: boolean }) => void;
}) {
  const [values, setValues] = useState<FormValues>({
    code: initial?.code ?? "",
    type: initial?.type ?? "percent",
    value: initial ? String(initial.value) : "",
    expiresAt: initial ? initial.expiresAt.slice(0, 10) : "",
    usageLimit: initial ? String(initial.usageLimit) : "100",
  });
  const [active, setActive] = useState(initial?.active ?? true);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = values.code.trim().toUpperCase();
    const value = Number(values.value);
    const usageLimit = Number(values.usageLimit);
    const expiresAt = values.expiresAt
      ? new Date(`${values.expiresAt}T23:59:59`)
      : null;

    if (code.length < 2 || code.length > 40) {
      setError("Code must be 2–40 characters.");
      return;
    }
    if (!Number.isFinite(value) || value <= 0) {
      setError("Value must be greater than 0.");
      return;
    }
    if (values.type === "percent" && value > 100) {
      setError("Percent value must not exceed 100.");
      return;
    }
    if (!expiresAt || Number.isNaN(expiresAt.getTime())) {
      setError("Pick a valid expiry date.");
      return;
    }
    if (!Number.isInteger(usageLimit) || usageLimit < 1) {
      setError("Usage limit must be an integer of at least 1.");
      return;
    }

    setError(null);
    onSubmit({
      code,
      type: values.type,
      value,
      expiresAt: expiresAt.toISOString(),
      usageLimit,
      ...(initial ? { active } : {}),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="coupon-code">Code</Label>
        <Input
          id="coupon-code"
          value={values.code}
          onChange={(event) => set("code", event.target.value.toUpperCase())}
          placeholder="SAVE10"
          minLength={2}
          maxLength={40}
          autoComplete="off"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="coupon-type">Type</Label>
          <select
            id="coupon-type"
            value={values.type}
            onChange={(event) =>
              set("type", event.target.value as FormValues["type"])
            }
            className="h-10 w-full rounded-sm border border-input bg-card px-3 text-sm"
          >
            <option value="percent">Percent (%)</option>
            <option value="fixed">Fixed ($)</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="coupon-value">Value</Label>
          <Input
            id="coupon-value"
            type="number"
            min={0.01}
            max={values.type === "percent" ? 100 : undefined}
            step="0.01"
            value={values.value}
            onChange={(event) => set("value", event.target.value)}
            placeholder={values.type === "percent" ? "10" : "5"}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="coupon-expires">Expires</Label>
          <Input
            id="coupon-expires"
            type="date"
            value={values.expiresAt}
            onChange={(event) => set("expiresAt", event.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="coupon-limit">Usage limit</Label>
          <Input
            id="coupon-limit"
            type="number"
            min={1}
            step={1}
            value={values.usageLimit}
            onChange={(event) => set("usageLimit", event.target.value)}
          />
        </div>
      </div>
      {initial ? (
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={active}
            onChange={(event) => setActive(event.target.checked)}
            className="h-4 w-4 accent-primary"
          />
          Active (buyers can apply this code)
        </label>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <div className="flex justify-end gap-2">
        <DialogClose asChild>
          <Button type="button" variant="secondary">
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" loading={pending}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
