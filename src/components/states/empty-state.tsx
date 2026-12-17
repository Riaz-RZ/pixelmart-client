import type { LucideIcon } from "lucide-react";
import { Inbox } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Empty state (DESIGN_SYSTEM §10) — icon + heading + one CTA.
 * "Empty" never looks like "error": no destructive colors, calm copy.
 */
export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  as: Heading = "h3",
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  /** One action at most (DESIGN_SYSTEM §15 rule 4). */
  action?: React.ReactNode;
  /** Heading level — set to "h1" when this is the page's only heading. */
  as?: "h1" | "h2" | "h3";
  className?: string;
}) {
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col items-center justify-center gap-3 px-6 py-14 text-center",
        className,
      )}
    >
      <span className="flex size-12 items-center justify-center rounded-md bg-surface-2 text-muted-foreground">
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <div className="max-w-md space-y-1.5">
        <Heading className="font-display text-lg font-semibold">{title}</Heading>
        {description ? (
          <p className="text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
