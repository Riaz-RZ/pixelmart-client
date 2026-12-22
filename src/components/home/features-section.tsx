import { Download, FileText, ShieldCheck, Store } from "lucide-react";

import { SectionHeading } from "@/components/home/section-heading";
import { FadeUp } from "@/components/motion/fade-up";
import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { Card, CardContent } from "@/components/ui/card";

/**
 * The four trust pillars from the assignment brief: secure purchases,
 * instant downloads, creator-friendly selling tools and transparent
 * product information.
 */
const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Secure purchases",
    description:
      "Checkout runs through Stripe and every payment is verified server-side by a signed webhook — prices and roles are never trusted from the browser.",
  },
  {
    icon: Download,
    title: "Instant downloads",
    description:
      "Pay once and your asset is unlocked right away, with every purchase kept in your dashboard for later.",
  },
  {
    icon: Store,
    title: "Creator-friendly selling",
    description:
      "List a product in minutes, moderate it with your admin team, and track sales, commission and net earnings on one dashboard.",
  },
  {
    icon: FileText,
    title: "Transparent product info",
    description:
      "Honest pricing, discount history, ratings and buyer reviews on every listing — you always know what you are getting.",
  },
] as const;

/**
 * Trust/features band (DESIGN_SYSTEM §5.1 FeatureCard): static cards —
 * no hover lift — under one `h2`, each card titled `h3` so the outline
 * stays h1 → h2 → h3.
 */
export function FeaturesSection() {
  return (
    <section aria-labelledby="features-heading" className="border-t border-border">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <FadeUp>
          <SectionHeading
            id="features-heading"
            title="Why PixelMart"
            description="A marketplace that behaves like a tool, not a bazaar."
          />
          <Stagger className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => (
              <StaggerItem key={feature.title}>
                <Card className="h-full border-primary/10">
                  <CardContent className="p-6">
                    <span className="flex size-10 items-center justify-center rounded-md bg-surface-3 text-brand-text">
                      <feature.icon className="size-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 font-display text-lg font-semibold">
                      {feature.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              </StaggerItem>
            ))}
          </Stagger>
        </FadeUp>
      </div>
    </section>
  );
}
