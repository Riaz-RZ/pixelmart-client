"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/states/error-state";
import { CATEGORIES } from "@/lib/constants";
import {
  useSellerProduct,
  useUpdateSellerProduct,
} from "@/lib/queries/seller";
import type { ProductCategory } from "@/types/models";

export default function EditSellerProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const productQuery = useSellerProduct(id);

  if (productQuery.isLoading) return <Skeleton className="h-96 w-full" />;
  if (productQuery.error) return <ErrorState onRetry={() => void productQuery.refetch()} />;
  const product = productQuery.data?.product;
  if (!product) return null;

  return <EditSellerProductForm id={id} product={product} />;
}

function EditSellerProductForm({
  id,
  product,
}: {
  id: string;
  product: import("@/types/models").Product;
}) {
  const router = useRouter();
  const update = useUpdateSellerProduct();
  const [form, setForm] = useState<{
    name: string;
    category: ProductCategory;
    software: string;
    shortDescription: string;
    fullDescription: string;
    thumbnail: string;
    regularPrice: string;
    discountPrice: string;
    tags: string;
  }>({
    name: product.name,
    category: product.category,
    software: product.software ?? "",
    shortDescription: product.shortDescription,
    fullDescription: product.fullDescription,
    thumbnail: product.thumbnail,
    regularPrice: String(product.regularPrice),
    discountPrice:
      product.discountPrice === null ? "" : String(product.discountPrice),
    tags: product.tags.join(", "),
  });

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    update.mutate(
      {
        id,
        body: {
          name: form.name,
          category: form.category,
          software: form.software || null,
          shortDescription: form.shortDescription,
          fullDescription: form.fullDescription,
          thumbnail: form.thumbnail,
          regularPrice: Number(form.regularPrice),
          discountPrice: form.discountPrice.trim()
            ? Number(form.discountPrice)
            : null,
          tags: form.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
        },
      },
      {
        onSuccess: () => {
          toast.success("Product updated and returned to the review queue.");
          router.push("/dashboard/seller/products");
        },
        onError: () => toast.error("Could not update the product."),
      },
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Edit product" description="Important edits return the product to pending review." />
      <Card className="p-6">
        <form className="grid gap-5 md:grid-cols-2" onSubmit={submit}>
          <div className="md:col-span-2">
            <Label htmlFor="edit-name">Product name</Label>
            <Input id="edit-name" required minLength={3} maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="mt-2" />
          </div>
          <div>
            <Label htmlFor="edit-category">Category</Label>
            <select
              id="edit-category"
              value={form.category}
              onChange={(event) => {
                const category = CATEGORIES.find((item) => item.value === event.target.value);
                if (category) setForm({ ...form, category: category.value });
              }}
              className="mt-2 h-11 w-full rounded-sm border border-input bg-input px-3"
            >
              {CATEGORIES.map((category) => (
                <option key={category.value} value={category.value}>{category.label}</option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="edit-software">Software</Label>
            <Input id="edit-software" value={form.software} onChange={(event) => setForm({ ...form, software: event.target.value })} className="mt-2" />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="edit-short">Short description</Label>
            <Textarea id="edit-short" required minLength={10} maxLength={300} value={form.shortDescription} onChange={(event) => setForm({ ...form, shortDescription: event.target.value })} className="mt-2" />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="edit-full">Full description</Label>
            <Textarea id="edit-full" required minLength={20} maxLength={5000} value={form.fullDescription} onChange={(event) => setForm({ ...form, fullDescription: event.target.value })} className="mt-2 min-h-40" />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="edit-thumbnail">Thumbnail HTTPS URL</Label>
            <Input id="edit-thumbnail" type="url" required value={form.thumbnail} onChange={(event) => setForm({ ...form, thumbnail: event.target.value })} className="mt-2" />
          </div>
          <div>
            <Label htmlFor="edit-regular">Regular price</Label>
            <Input id="edit-regular" type="number" min="0" max="9999" step="0.01" required value={form.regularPrice} onChange={(event) => setForm({ ...form, regularPrice: event.target.value })} className="mt-2" />
          </div>
          <div>
            <Label htmlFor="edit-discount">Discount price</Label>
            <Input id="edit-discount" type="number" min="0" max="9999" step="0.01" value={form.discountPrice} onChange={(event) => setForm({ ...form, discountPrice: event.target.value })} className="mt-2" />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="edit-tags">Tags</Label>
            <Input id="edit-tags" value={form.tags} onChange={(event) => setForm({ ...form, tags: event.target.value })} className="mt-2" />
          </div>
          <div className="md:col-span-2">
            <Button type="submit" loading={update.isPending}>Save changes</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
