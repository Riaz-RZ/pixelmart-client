import { requireCapability } from "@/lib/session";
import { CheckoutForm } from "@/components/checkout/checkout-form";

export default async function CheckoutPage() {
  await requireCapability("purchase");

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <header>
        <h1 className="font-display text-3xl font-bold">Checkout</h1>
        <p className="mt-2 text-muted-foreground">
          Review your order before continuing to secure payment.
        </p>
      </header>
      <div className="mt-8">
        <CheckoutForm />
      </div>
    </div>
  );
}
