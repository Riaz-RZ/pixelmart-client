"use client";

import { Heart } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";
import { useAddWishlist, useRemoveWishlist, useWishlist } from "@/lib/queries/wishlist";

export function WishlistButton({ productId }: { productId: string }) {
  const { data: session } = useSession();
  const enabled = session?.user.role === "buyer";
  const wishlist = useWishlist(enabled);
  const add = useAddWishlist();
  const remove = useRemoveWishlist();
  const wished = wishlist.data?.products.some((product) => product._id === productId) ?? false;

  if (!enabled) return null;

  function toggle() {
    const mutation = wished ? remove : add;
    mutation.mutate(productId, {
      onSuccess: () => {
        toast.success(wished ? "Removed from wishlist." : "Added to wishlist.");
      },
      onError: () => {
        toast.error("Could not update your wishlist.");
      },
    });
  }

  return (
    <Button
      type="button"
      variant={wished ? "secondary" : "outline"}
      className="w-full"
      loading={add.isPending || remove.isPending}
      onClick={toggle}
    >
      <Heart aria-hidden="true" className={wished ? "fill-current" : ""} />
      {wished ? "Remove from wishlist" : "Add to wishlist"}
    </Button>
  );
}
