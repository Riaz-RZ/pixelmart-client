"use client";

import { useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { toast } from "sonner";

import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import {
  useAdminUsers,
  useChangeUserRole,
  useChangeUserStatus,
} from "@/lib/queries/admin";
import type { Role, User, UserStatus } from "@/types/models";

export default function AdminUsersPage() {
  const router = useRouter();
  const params = useSearchParams();
  const page = Number(params.get("page") ?? "1");
  const q = params.get("q") ?? undefined;
  const role = ["buyer", "seller", "admin"].includes(params.get("role") ?? "")
    ? params.get("role") as Role
    : undefined;
  const status = ["active", "blocked"].includes(params.get("status") ?? "")
    ? params.get("status") as UserStatus
    : undefined;
  const users = useAdminUsers({ q, role, status, page });
  const changeRole = useChangeUserRole();
  const changeStatus = useChangeUserStatus();

  function setParam(name: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(name, value);
    else next.delete(name);
    next.delete("page");
    router.push(`/dashboard/admin/users${next.toString() ? `?${next.toString()}` : ""}`);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Users" description="Review roles and account status." />
      <div className="flex flex-wrap gap-3">
        <input defaultValue={q ?? ""} onBlur={(event) => setParam("q", event.target.value)} placeholder="Search users" aria-label="Search users" className="h-10 min-w-56 rounded-sm border border-input bg-card px-3 text-sm" />
        <select value={role ?? ""} onChange={(event) => setParam("role", event.target.value)} className="h-10 rounded-sm border border-input bg-card px-3 text-sm">
          <option value="">All roles</option><option value="buyer">Buyer</option><option value="seller">Seller</option><option value="admin">Admin</option>
        </select>
        <select value={status ?? ""} onChange={(event) => setParam("status", event.target.value)} className="h-10 rounded-sm border border-input bg-card px-3 text-sm">
          <option value="">All statuses</option><option value="active">Active</option><option value="blocked">Blocked</option>
        </select>
      </div>
      {users.isLoading ? <div className="space-y-3">{[1, 2, 3].map((item) => <Skeleton key={item} className="h-24 w-full" />)}</div> : users.error ? <ErrorState onRetry={() => void users.refetch()} /> : (users.data?.users.length ?? 0) === 0 ? <Card><EmptyState title="No users found" description="Change the filters to see more users." /></Card> : (
        <div className="space-y-3">
          {users.data?.users.map((user) => (
            <Card key={user._id} className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div><p className="font-display font-semibold">{user.name}</p><p className="text-sm text-muted-foreground">{user.email}</p></div>
                <div className="flex flex-wrap gap-2">
                  <select aria-label={`Role for ${user.name}`} value={user.role} onChange={(event) => changeRole.mutate({ id: user._id, role: event.target.value as Role }, { onSuccess: () => toast.success("User role updated."), onError: (error) => toast.error(error.message) })} className="h-9 rounded-sm border border-input bg-card px-2 text-sm">
                    <option value="buyer">Buyer</option><option value="seller">Seller</option><option value="admin">Admin</option>
                  </select>
                  <StatusControl user={user} changeStatus={changeStatus} />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Status control: clicking "Blocked" on an active user opens a Popover where
 * the admin must write a 5–500 char reason before confirming (contract §6.9).
 * Unblock needs no reason — the server clears the stored one.
 */
function StatusControl({
  user,
  changeStatus,
}: {
  user: User;
  changeStatus: ReturnType<typeof useChangeUserStatus>;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const isBlocked = user.status === "blocked";
  const canBlock = reason.trim().length >= 5;

  function close() {
    setOpen(false);
    setReason("");
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setReason("");
      }}
    >
      <PopoverTrigger asChild>
        <button
          aria-label={`Status for ${user.name}`}
          className="h-9 cursor-pointer rounded-sm border border-input bg-card px-3 text-sm"
        >
          {isBlocked ? "Blocked" : "Active"}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="space-y-3">
        {isBlocked ? (
          <>
            <div>
              <p className="font-display text-sm font-semibold">Unblock user</p>
              <p className="text-sm text-muted-foreground">
                {user.name} can sign in again immediately.
              </p>
            </div>
            {user.blockReason ? (
              <p className="rounded-sm border border-border bg-muted p-2 text-sm text-muted-foreground">
                <span className="font-medium text-foreground">Reason: </span>
                {user.blockReason}
              </p>
            ) : null}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={close}>
                Cancel
              </Button>
              <Button
                size="sm"
                loading={changeStatus.isPending}
                onClick={() =>
                  changeStatus.mutate(
                    { id: user._id, status: "active" },
                    {
                      onSuccess: () => {
                        toast.success("User unblocked.");
                        close();
                      },
                      onError: (error) => toast.error(error.message),
                    },
                  )
                }
              >
                Unblock
              </Button>
            </div>
          </>
        ) : (
          <>
            <div>
              <p className="font-display text-sm font-semibold">Block user</p>
              <p className="text-sm text-muted-foreground">
                {user.name} loses every authenticated action immediately. A reason
                is required (5–500 characters).
              </p>
            </div>
            <Textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Why are you blocking this user?"
              minLength={5}
              maxLength={500}
              aria-label={`Block reason for ${user.name}`}
            />
            <p className="text-xs text-muted-foreground">
              {reason.trim().length}/500 characters
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={close}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                loading={changeStatus.isPending}
                disabled={!canBlock}
                onClick={() =>
                  changeStatus.mutate(
                    { id: user._id, status: "blocked", reason: reason.trim() },
                    {
                      onSuccess: () => {
                        toast.success("User blocked.");
                        close();
                      },
                      onError: (error) => toast.error(error.message),
                    },
                  )
                }
              >
                Block
              </Button>
            </div>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
