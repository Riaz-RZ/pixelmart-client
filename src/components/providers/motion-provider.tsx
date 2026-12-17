"use client";

import { MotionConfig } from "framer-motion";

/**
 * Global motion policy (plan §15 / DESIGN_SYSTEM §13):
 * - `reducedMotion="user"` → OS preference disables transforms everywhere.
 * - Default entrance transition for every wrapper in `components/motion/`.
 *   Only `opacity`/`transform` are ever animated (compositor-only).
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </MotionConfig>
  );
}
