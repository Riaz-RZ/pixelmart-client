"use client";

import Link from "next/link";

import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import type { Role } from "@/lib/rbac";

/**
 * Dashboard shell (DESIGN_SYSTEM §11.1): persistent sidebar ≥ lg, header +
 * content column below. One shell for buyer/seller/admin — only nav data and
 * page content differ. The `role` comes from the server session (plan §8);
 * Express still re-checks role + ownership on every request (AGENTS §5).
 */
export function DashboardShell({
  children,
  role,
}: {
  children: React.ReactNode;
  role: Role;
}) {
  return (
    <div className="flex min-h-screen bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-sm focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-border bg-card lg:flex">
        <div className="flex h-16 items-center border-b border-border px-5">
          <Link
            href="/"
            aria-label="PixelMart — go to home page"
            className="cursor-pointer font-display text-base font-bold tracking-tight transition-colors hover:text-primary-hover"
          >
            Pixel<span className="text-brand-text">Mart</span>
          </Link>
          <span className="ml-2 rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {role}
          </span>
        </div>
        <DashboardSidebar role={role} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardHeader role={role} />
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}
