import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/states/empty-state";

/**
 * Admin overview placeholder — reachable only with the `moderate`
 * capability (guarded by the section layout). Real stats land in Phase 4.
 */
export default function AdminDashboardHomePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin overview"
        description="Platform health, pending work and moderation queues."
      />
      <Card>
        <EmptyState
          title="Admin data arrives in Phase 4"
          description="User, application, order and payment moderation connect to the API in the admin phase — the shell, navigation and access rules you see now are final."
        />
      </Card>
    </div>
  );
}
