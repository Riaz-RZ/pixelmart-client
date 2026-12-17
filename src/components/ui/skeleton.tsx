import { cn } from "@/lib/utils";

/** Skeleton block — CSS shimmer only (DESIGN_SYSTEM §10). Geometry must match final content. */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-shimmer rounded-md bg-surface-2", className)}
      {...props}
    />
  );
}

export { Skeleton };
