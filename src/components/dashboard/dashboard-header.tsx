"use client";

import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";

import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { getNavSections, type Role } from "@/lib/rbac";

/** Resolves the page title from the current path (falls back to "Dashboard"). */
function usePageTitle(role: Role): string {
  const pathname = usePathname();
  const items = getNavSections(role).flatMap((section) => section.items);

  const exact = items.find((item) => item.href === pathname);
  if (exact) return exact.label;

  const nested = items.find(
    (item) => item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`),
  );
  return nested?.label ?? "Dashboard";
}

/**
 * Dashboard header (DESIGN_SYSTEM §11.1): identical anatomy for all three
 * roles — hamburger + title on the left, theme + account on the right.
 * Below `lg` the hamburger opens the sidebar in a Sheet.
 */
export function DashboardHeader({ role = "buyer" }: { role?: Role }) {
  const title = usePageTitle(role);

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-md sm:px-6">
      <Sheet>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Open dashboard menu"
            className="lg:hidden"
          >
            <Menu className="size-5" aria-hidden="true" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="flex flex-col gap-0 p-0">
          <SheetHeader className="px-6 py-4">
            <SheetTitle>Menu</SheetTitle>
          </SheetHeader>
          <DashboardSidebar role={role} />
        </SheetContent>
      </Sheet>

      <h1 className="truncate font-display text-base font-semibold sm:text-lg">
        {title}
      </h1>

      <div className="ml-auto flex items-center gap-2">
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  );
}
