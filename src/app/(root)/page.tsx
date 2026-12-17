import Link from "next/link";
import { Download, ShieldCheck, Sparkles } from "lucide-react";

import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Verified creators",
    description:
      "Every seller is reviewed before their work lands in the catalog.",
  },
  {
    icon: Download,
    title: "Instant downloads",
    description:
      "Pay once, download immediately — files stay available in your dashboard.",
  },
  {
    icon: Sparkles,
    title: "AI-assisted discovery",
    description:
      "Describe what you need and get a shortlist of matching assets.",
  },
] as const;

/**
 * Home — scaffold placeholder (Phase 0). Hero + trust features + featured
 * slot; the real catalog grid arrives with Phase 3.
 */
export default function HomePage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 md:pt-24 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-text">
            Curated digital marketplace
          </p>
          <h1 className="mt-4 font-display text-4xl font-bold leading-[1.05] tracking-tighter sm:text-5xl md:text-6xl">
            Premium assets for people who ship.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            Templates, UI kits, icons and mockups from working designers —
            reviewed, versioned and ready to use.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <Link href="/products">Explore products</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/login">Sign in</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="border-t border-border">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-16 sm:px-6 md:grid-cols-3 lg:px-8">
          {FEATURES.map((feature) => (
            <Card key={feature.title} className="border-primary/10">
              <CardContent className="p-6">
                <span className="flex size-10 items-center justify-center rounded-md bg-surface-3 text-brand-text">
                  <feature.icon className="size-5" aria-hidden="true" />
                </span>
                <h2 className="mt-4 font-display text-lg font-semibold">
                  {feature.title}
                </h2>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {feature.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="border-t border-border">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            Featured this week
          </h2>
          <Card className="mt-6">
            <EmptyState
              title="The catalog lands in Phase 3"
              description="Product data renders here as soon as the API integration phase wires the featured, trending and recent queries."
              action={
                <Button asChild variant="secondary">
                  <Link href="/products">Preview the catalog page</Link>
                </Button>
              }
            />
          </Card>
        </div>
      </section>
    </>
  );
}
