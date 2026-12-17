import { PaymentStatus } from "@/components/checkout/payment-status";

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const sessionIdValue =
    typeof params.session_id === "string"
      ? params.session_id
      : typeof params.sessionId === "string"
        ? params.sessionId
        : "";

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
      <PaymentStatus sessionId={sessionIdValue} />
    </div>
  );
}
