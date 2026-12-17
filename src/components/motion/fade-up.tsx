"use client";

import { motion } from "framer-motion";

/**
 * Section reveal (plan §15): fade + 16px rise on scroll, once, -80px
 * margin. Content is rendered immediately — the animation is decoration
 * on top (guardrail 3), and `MotionConfig` handles reduced motion.
 */
export function FadeUp({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
    >
      {children}
    </motion.div>
  );
}
