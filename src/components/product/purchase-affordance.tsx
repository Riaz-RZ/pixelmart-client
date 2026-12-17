"use client";

import { ShoppingBag } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";
import { useCartStore } from "@/store/cart";

export function PurchaseAffordance({ productId }: { productId: string }) {
  const { data: session } = useSession();
  const add = useCartStore((state) => state.add);
  const role = session?.user.role;

  if (role === "seller" || role === "admin") {
    return (
      <p role="note" className="rounded-md border border-border bg-surface-2 p-4 text-sm text-muted-foreground">
        Seller accounts cannot purchase. Sign in with a buyer account to add this
        item to your cart.
      </p>
    );
  }

  return (
    <Button
      size="lg"
      className="w-full"
      onClick={() => {
        add(productId, 1);
        toast.success("Added to cart.");
      }}
    >
      <ShoppingBag aria-hidden="true" />
      Add to cart
    </Button>
  );
}
