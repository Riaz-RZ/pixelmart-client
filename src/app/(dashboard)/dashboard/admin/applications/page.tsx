"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminApplications,
  useApproveApplication,
  useRejectApplication,
} from "@/lib/queries/admin";

export default function AdminApplicationsPage() {
  const router = useRouter();
  const params = useSearchParams();
  const page = Number(params.get("page") ?? "1");
  const statusParam = params.get("status");
  const status = statusParam === "pending" || statusParam === "approved" || statusParam === "rejected" ? statusParam : undefined;
  const applications = useAdminApplications({ status, page });
  const approve = useApproveApplication();
  const reject = useRejectApplication();
  const [reason, setReason] = useState("");

  return (
    <div className="space-y-6">
      <PageHeader title="Seller applications" description="Approve or reject seller requests." />
      <select value={status ?? ""} onChange={(event) => {
        const next = new URLSearchParams(params.toString());
        if (event.target.value) next.set("status", event.target.value); else next.delete("status");
        next.delete("page");
        router.push(`/dashboard/admin/applications${next.toString() ? `?${next.toString()}` : ""}`);
      }} className="h-10 rounded-sm border border-input bg-card px-3 text-sm">
        <option value="">All applications</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
      </select>
      {applications.isLoading ? <div className="space-y-3">{[1,2,3].map((item)=><Skeleton key={item} className="h-28 w-full" />)}</div> : applications.error ? <ErrorState onRetry={() => void applications.refetch()} /> : (applications.data?.applications.length ?? 0) === 0 ? <Card><EmptyState title="No applications found" description="Applications matching this status will appear here." /></Card> : (
        <div className="space-y-3">
          {applications.data?.applications.map((application) => (
            <Card key={application.userId} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-display text-lg font-semibold">{application.storeName}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{application.storeDescription}</p>
                  {application.rejectionReason ? <p className="mt-2 text-sm text-destructive">Reason: {application.rejectionReason}</p> : null}
                  <p className="mt-2 text-xs capitalize text-muted-foreground">Status: {application.status}</p>
                </div>
                {application.status === "pending" ? (
                  <div className="flex gap-2">
                    <Button size="sm" loading={approve.isPending} onClick={() => approve.mutate(application.userId, { onSuccess: () => toast.success("Application approved."), onError: (error) => toast.error(error.message) })}>Approve</Button>
                    <Dialog>
                      <DialogTrigger asChild><Button size="sm" variant="destructive">Reject</Button></DialogTrigger>
                      <DialogContent>
                        <DialogHeader><DialogTitle>Reject application</DialogTitle><DialogDescription>Provide a reason for the applicant.</DialogDescription></DialogHeader>
                        <Textarea value={reason} onChange={(event) => setReason(event.target.value)} minLength={5} maxLength={500} className="mt-4" />
                        <div className="mt-5 flex justify-end gap-2">
                          <DialogClose asChild><Button variant="secondary">Cancel</Button></DialogClose>
                          <Button variant="destructive" loading={reject.isPending} disabled={reason.trim().length < 5} onClick={() => reject.mutate({ id: application.userId, reason }, { onSuccess: () => toast.success("Application rejected."), onError: (error) => toast.error(error.message) })}>Reject application</Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
