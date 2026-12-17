import Link from "next/link";

import { Logo } from "@/components/layout/logo";

/** Public footer (DESIGN_SYSTEM §9.4) — hairline top, muted links, no accent noise. */
export function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-muted-foreground">
            A curated marketplace for premium digital craft — templates, UI kits,
            icons and mockups made by working designers.
          </p>
        </div>

        <nav aria-label="Footer">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Marketplace
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/products" className="text-muted-foreground hover:text-foreground">
                Explore
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-label="Account">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Account
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/login" className="text-muted-foreground hover:text-foreground">
                Sign in
              </Link>
            </li>
            <li>
              <Link href="/signup" className="text-muted-foreground hover:text-foreground">
                Create account
              </Link>
            </li>
          </ul>
        </nav>
      </div>

      <div className="border-t border-border">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-muted-foreground sm:px-6 lg:px-8">
          © {new Date().getFullYear()} PixelMart. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
