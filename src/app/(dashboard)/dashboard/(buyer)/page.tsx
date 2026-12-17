import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/states/empty-state";
import { RoleGuard } from "@/lib/guards";

/**
 * Buyer overview placeholder (Phase 0 shell, Phase 1 guard). Stat cards and
 * the purchase summary render here once `GET /api/users/me/stats` is wired
 * in Phase 2. `RoleGuard` mirrors the layout's purchase guard client-side
 * (UX only — API is authoritative, AGENTS §5).
 */
export default function DashboardHomePage() {
  return (
    <RoleGuard capability="purchase">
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
    </RoleGuard>
  );
}
