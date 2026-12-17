"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { getNavSections, type Role } from "@/lib/rbac";
import { cn } from "@/lib/utils";

/** Dashboard index roots — these highlight only on an exact URL match. */
const INDEX_HREFS = ["/dashboard", "/dashboard/seller", "/dashboard/admin"];

/**
 * Sidebar nav (DESIGN_SYSTEM §9.3): hairline right border, 9px items, gold
 * active bar (`aria-current="page"`), uppercase section eyebrows.
 *
 * TODO(Phase 1 — auth): `role` comes from the server session; until then the
 * scaffold renders the buyer sections. Guards are UX only — the API is
 * authoritative (AGENTS §5).
 */
export function DashboardSidebar({ role = "buyer" }: { role?: Role }) {
  const pathname = usePathname();
  const sections = getNavSections(role);

  return (
    <nav aria-label="Dashboard" className="flex flex-1 flex-col gap-0 overflow-y-auto px-3 py-4">
      {sections.map((section, i) => (
        <div key={section.title ?? i} className={cn(i > 0 && "mt-4")}>
          {section.title ? (
            <p className="px-3 pb-1.5 pt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {section.title}
            </p>
          ) : null}
          <ul className="flex flex-col gap-0.5">
            {section.items.map((item) => {
              const active = INDEX_HREFS.includes(item.href)
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex h-9 items-center gap-2.5 rounded-sm px-3 text-sm transition-colors duration-tap",
                      active
                        ? "bg-primary/10 font-medium text-brand-text"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground",
                    )}
                  >
                    {active ? (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-primary"
                      />
                    ) : null}
                    <item.icon className="size-[18px] shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
