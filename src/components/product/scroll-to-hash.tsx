"use client";

import { useEffect } from "react";

/**
 * Scrolls to `location.hash` once after mount.
 *
 * Browsers scroll to a fragment before hydration, but Next's App Router can
 * reset that scroll while the page hydrates — so deep links like
 * `/products/:id#reviews` (dashboard "Write review") landed at the top.
 * Running the scroll after mount makes the anchor deterministic.
 */
export function ScrollToHash() {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const target = document.getElementById(id);
    if (target) target.scrollIntoView({ block: "start" });
  }, []);

  return null;
}
