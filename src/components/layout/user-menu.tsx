import Link from "next/link";

import { Button } from "@/components/ui/button";

/**
 * Navbar auth actions.
 *
 * TODO(Phase 1 — auth): once Better Auth lands, signed-in users get the
 * avatar dropdown (Dashboard / Profile / Sign out) described in
 * DESIGN_SYSTEM §9.2 instead of these two links.
 */
export function UserMenu() {
  return (
    <div className="flex items-center gap-2">
      <Button asChild variant="ghost" size="sm">
        <Link href="/login">Sign in</Link>
      </Button>
      <Button asChild size="sm" className="hidden sm:inline-flex">
        <Link href="/signup">Get started</Link>
      </Button>
    </div>
  );
}
