import { cn } from "@/lib/utils";

/**
 * Editorial section header (DESIGN_SYSTEM §15): heading + optional
 * description + one right-aligned action ("View all"). `id` lets the
 * wrapping `<section>` use `aria-labelledby`.
 */
export function SectionHeading({
  id,
  title,
  description,
  action,
  as: Heading = "h2",
  className,
}: {
  id: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  as?: "h2" | "h3";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-x-4 gap-y-3",
        className,
      )}
    >
      <div className="max-w-xl">
        <Heading
          id={id}
          className="font-display text-2xl font-semibold tracking-tight"
        >
          {title}
        </Heading>
        {description ? (
          <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
