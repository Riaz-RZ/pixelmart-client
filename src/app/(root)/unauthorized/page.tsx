import Link from "next/link";
import { Lock } from "lucide-react";

import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";

/**
 * Capability failure target (ROUTE_MAP §11): returned by
 * `requireCapability()` when a session lacks the needed capability.
 * The API's own 403 is what actually protects the data (AGENTS §5).
 */
export default function UnauthorizedPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <EmptyState
        as="h1"
        icon={Lock}
        title="This section isn't for your account"
        description="Your current role doesn't have access to this page. If you believe that's a mistake, check your account or sign in with a different one."
        action={
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button asChild>
              <Link href="/dashboard">Go to my dashboard</Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/">Back to home</Link>
            </Button>
          </div>
        }
      />
    </div>
  );
}
