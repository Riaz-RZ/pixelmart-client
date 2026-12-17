"use client";

import { useTheme } from "next-themes";
import { Toaster as SonnerToaster } from "sonner";

/**
 * Toast host (DESIGN_SYSTEM §15 rule 9): top-right, max 3 stacked (sonner
 * default), success auto-dismisses, errors persist via `toast.error`.
 */
export function Toaster() {
  const { resolvedTheme } = useTheme();

  return (
    <SonnerToaster
      position="top-right"
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      offset={16}
      toastOptions={{
        style: {
          borderRadius: "12px",
        },
      }}
    />
  );
}
