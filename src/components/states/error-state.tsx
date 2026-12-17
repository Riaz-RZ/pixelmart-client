"use client";

import Link from "next/link";
import { AlertCircle, Home, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { describeApiError } from "@/lib/error-map";

/**
 * Error state (DESIGN_SYSTEM §10 / plan §13.1): what happened + what to do
 * next. Raw codes/stack traces never reach the screen.
 *
 * Pass `error` and the §13.1 error map picks the copy; explicit
 * `title`/`description` override it for custom messaging.
 */
export function ErrorState({
  error,
  title,
  description,
  onRetry,
}: {
  error?: unknown;
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  const presented = error !== undefined ? describeApiError(error) : undefined;
  const resolvedTitle = title ?? presented?.title ?? "Something went wrong";
  const resolvedDescription =
    description ??
    presented?.description ??
    "We couldn't load this content. Check your connection and try again.";

  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center"
    >
      <span className="flex size-12 items-center justify-center rounded-md bg-destructive/10 text-destructive">
        <AlertCircle className="size-6" aria-hidden="true" />
      </span>
      <div className="max-w-md space-y-1.5">
        <h3 className="font-display text-lg font-semibold">{resolvedTitle}</h3>
        <p className="text-sm text-muted-foreground">{resolvedDescription}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {onRetry ? (
          <Button variant="secondary" onClick={onRetry}>
            <RotateCcw aria-hidden="true" />
            Try again
          </Button>
        ) : null}
        <Button asChild variant="ghost">
          <Link href="/">
            <Home aria-hidden="true" />
            Go home
          </Link>
        </Button>
      </div>
    </div>
  );
}
