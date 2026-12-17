import { Store } from "lucide-react";

import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/states/empty-state";
import { RoleGuard } from "@/lib/guards";

/**
 * Become-a-seller route scaffold (ROUTE_MAP §7). The route, buyer guard
 * and nav entry exist now so the navbar "Sell" CTA never dead-ends; the
 * application form (`POST /api/seller-applications`, contract §6.6) and
 * its `none/pending/approved/rejected` states land with Phase 7.
 */
export default function BecomeSellerPage() {
  return (
    <RoleGuard capability="purchase">
      <div className="space-y-6">
        <PageHeader
          title="Become a seller"
          description="Apply to open your own store on PixelMart."
        />
        <Card>
          <EmptyState
            icon={Store}
            title="Applications open in Phase 7"
            description="The application form — store name, description and motivation — plus its pending, approved and rejected states connect to the API in the seller phase."
          />
        </Card>
      </div>
    </RoleGuard>
  );
}
