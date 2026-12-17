import { Download, ShieldCheck, Sparkles } from "lucide-react";

import { SectionHeading } from "@/components/home/section-heading";
import { FadeUp } from "@/components/motion/fade-up";
import { Stagger, StaggerItem } from "@/components/motion/stagger";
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
          <Stagger className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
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
