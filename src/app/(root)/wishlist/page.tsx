"use client";

import { WishlistGrid } from "@/components/wishlist/wishlist-grid";
import { RoleGuard } from "@/lib/guards";

export default function WishlistPage() {
  return (
    <RoleGuard capability="purchase">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="font-display text-3xl font-bold">Your wishlist</h1>
        <div className="mt-6">
          <WishlistGrid />
        </div>
      </div>
    </RoleGuard>
  );
}
