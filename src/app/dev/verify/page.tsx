import { notFound } from "next/navigation";

import { VerifyPanel } from "@/components/dev/verify-panel";

/**
 * Dev-only verification route (plan §13.1 acceptance + R2 contract smoke):
 * renders every §13.1 error code through `ErrorState`, and runs the mock
 * contract endpoints end-to-end through the real `apiFetch` seam.
 *
 * Hard-gated: `next build` prerenders this as a 404 in production.
 */
export const metadata = { title: "Dev · Contract verify" };

export default function DevVerifyPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <VerifyPanel />;
}
