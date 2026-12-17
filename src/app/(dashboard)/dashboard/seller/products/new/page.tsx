"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORIES } from "@/lib/constants";
import { useCreateSellerProduct } from "@/lib/queries/seller";

export default function NewSellerProductPage() {
  const router = useRouter();
  const create = useCreateSellerProduct();
  const [form, setForm] = useState({
    name: "",
    category: "ui-kits",
    software: "",
    shortDescription: "",
    fullDescription: "",
    thumbnail: "",
    regularPrice: "",
    discountPrice: "",
    tags: "",
  });

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const regularPrice = Number(form.regularPrice);
    const discountPrice =
      form.discountPrice.trim() ? Number(form.discountPrice) : undefined;
    create.mutate(
      {
        name: form.name,
        category: form.category,
        software: form.software || null,
        shortDescription: form.shortDescription,
        fullDescription: form.fullDescription,
        thumbnail: form.thumbnail,
        previewImages: [],
        regularPrice,
        discountPrice,
        tags: form.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
      },
      {
        onSuccess: () => {
          toast.success("Product submitted for review.");
          router.push("/dashboard/seller/products");
        },
        onError: () => toast.error("Could not create the product."),
      },
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="New product"
        description="Create a product. New submissions enter the pending moderation queue."
      />
      <Card className="p-6">
        <form className="grid gap-5 md:grid-cols-2" onSubmit={submit}>
          <div className="md:col-span-2">
            <Label htmlFor="name">Product name</Label>
            <Input id="name" required minLength={3} maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="mt-2" />
          </div>
          <div>
            <Label htmlFor="category">Category</Label>
            <select id="category" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="mt-2 h-11 w-full rounded-sm border border-input bg-input px-3">
              {CATEGORIES.map((category) => (
                <option key={category.value} value={category.value}>{category.label}</option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="software">Software</Label>
            <Input id="software" value={form.software} onChange={(event) => setForm({ ...form, software: event.target.value })} className="mt-2" />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="short-description">Short description</Label>
            <Textarea id="short-description" required minLength={10} maxLength={300} value={form.shortDescription} onChange={(event) => setForm({ ...form, shortDescription: event.target.value })} className="mt-2" />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="full-description">Full description</Label>
            <Textarea id="full-description" required minLength={20} maxLength={5000} value={form.fullDescription} onChange={(event) => setForm({ ...form, fullDescription: event.target.value })} className="mt-2 min-h-40" />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="thumbnail">Thumbnail HTTPS URL</Label>
            <Input id="thumbnail" type="url" required value={form.thumbnail} onChange={(event) => setForm({ ...form, thumbnail: event.target.value })} className="mt-2" />
          </div>
          <div>
            <Label htmlFor="regular-price">Regular price</Label>
            <Input id="regular-price" type="number" min="0" max="9999" step="0.01" required value={form.regularPrice} onChange={(event) => setForm({ ...form, regularPrice: event.target.value })} className="mt-2" />
          </div>
          <div>
            <Label htmlFor="discount-price">Discount price (optional)</Label>
            <Input id="discount-price" type="number" min="0" max="9999" step="0.01" value={form.discountPrice} onChange={(event) => setForm({ ...form, discountPrice: event.target.value })} className="mt-2" />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="tags">Tags, separated by commas</Label>
            <Input id="tags" value={form.tags} onChange={(event) => setForm({ ...form, tags: event.target.value })} className="mt-2" />
          </div>
          {create.error ? (
            <p role="alert" className="text-sm text-destructive md:col-span-2">
              Product details could not be submitted. Check the fields and try again.
            </p>
          ) : null}
          <div className="md:col-span-2">
            <Button type="submit" loading={create.isPending}>Create product</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
