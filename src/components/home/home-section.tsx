import { FadeUp } from "@/components/motion/fade-up";
import { SectionHeading } from "@/components/home/section-heading";

/**
 * Home section shell: full-width hairline + constrained inner container,
 * editorial heading, and content that reveals on scroll (plan §15).
 * `id` doubles as the `/#…` anchor target (scroll-mt clears the navbar).
 * When empty, the `empty` state replaces the content and the heading's
 * action is dropped — one action per view (DESIGN_SYSTEM §15).
 */
export function HomeSection({
  id,
  title,
  description,
  action,
  isEmpty = false,
  empty,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  /** No data for this section → render `empty` instead of `children`. */
  isEmpty?: boolean;
  empty?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="scroll-mt-20 border-t border-border"
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <FadeUp>
          <SectionHeading
            id={`${id}-heading`}
            title={title}
            description={description}
            action={isEmpty ? undefined : action}
          />
          <div className="mt-6">{isEmpty && empty ? empty : children}</div>
        </FadeUp>
      </div>
    </section>
  );
}
