import { EmptyState } from "@/components/states/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";

/**
 * Buyer overview placeholder (Phase 0). Stat cards and the purchase summary
 * render here once `GET /api/users/me/stats` is wired in Phase 2.
 */
export default function DashboardHomePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description="Your purchases, downloads and account at a glance."
      />
      <Card>
        <EmptyState
          title="Dashboard data arrives in Phase 2"
          description="Stat cards, recent purchases and download activity connect to the API in the auth + data phase — the shell, navigation and states you see now are final."
        />
      </Card>
    </div>
  );
}
