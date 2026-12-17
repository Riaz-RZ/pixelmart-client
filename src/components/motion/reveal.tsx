"use client";

import { motion } from "framer-motion";

/**
 * Opacity-only reveal for supporting blocks (feature panels, CTA bands) —
 * the quieter sibling of `FadeUp` when a rise would be too much motion.
 */
export function Reveal({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, margin: "-80px" }}
    >
      {children}
    </motion.div>
  );
}
