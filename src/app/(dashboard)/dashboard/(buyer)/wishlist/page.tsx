"use client";

import { PageHeader } from "@/components/dashboard/page-header";
import { WishlistGrid } from "@/components/wishlist/wishlist-grid";
import { RoleGuard } from "@/lib/guards";

export default function BuyerWishlistPage() {
  return (
    <RoleGuard capability="purchase">
      <div className="space-y-6">
        <PageHeader title="Wishlist" description="Products saved for later." />
        <WishlistGrid />
      </div>
    </RoleGuard>
  );
}
