"use client";

import { useEffect } from "react";

import { ErrorState } from "@/components/states/error-state";

/** Public segment error boundary (plan §13.2). */
export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return <ErrorState onRetry={reset} />;
}
