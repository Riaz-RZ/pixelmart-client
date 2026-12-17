import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/states/empty-state";

/**
 * Seller overview placeholder — reachable only with the `sell` capability
 * (guarded by the section layout). Real stats land in Phase 3.
 */
export default function SellerDashboardHomePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Seller overview"
        description="Your products, sales and earnings at a glance."
      />
      <Card>
        <EmptyState
          title="Seller data arrives in Phase 3"
          description="Product management, sales and earnings connect to the API in the seller dashboard phase — the shell, navigation and access rules you see now are final."
        />
      </Card>
    </div>
  );
}
