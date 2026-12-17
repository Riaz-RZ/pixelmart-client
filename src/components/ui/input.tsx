import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Input — DESIGN_SYSTEM §6.1 (h-11 comfortable, h-9 compact via `size`).
 * Errors set `aria-invalid` + `border-destructive` on the consumer side.
 */
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      className={cn(
        "flex h-11 w-full min-w-0 rounded-sm border border-input bg-input px-3.5 text-sm text-foreground",
        "placeholder:text-muted-foreground",
        "transition-[border-color,box-shadow] duration-tap",
        "focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/40",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
