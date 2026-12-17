"use client";

import { PageHeader } from "@/components/dashboard/page-header";
import { ReviewManager } from "@/components/reviews/review-manager";
import { RoleGuard } from "@/lib/guards";

export default function BuyerReviewsPage() {
  return (
    <RoleGuard capability="purchase">
      <div className="space-y-6">
        <PageHeader title="Your reviews" description="Manage reviews you have written." />
        <ReviewManager />
      </div>
    </RoleGuard>
  );
}
