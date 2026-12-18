import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";

import { Logo } from "@/components/layout/logo";

/** Public footer (DESIGN_SYSTEM §9.4) — hairline top, muted links, no accent noise. */
export function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 xl:grid-cols-5 lg:px-8">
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

        <section
          aria-label="Contact information"
          className="md:col-span-2 xl:col-span-1"
        >
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Contact information
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <a
                href="mailto:support@pixelmart.com"
                className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
              >
                <Mail aria-hidden="true" className="size-4 shrink-0 text-primary" />
                support@pixelmart.com
              </a>
            </li>
            <li>
              <a
                href="tel:+8801700000000"
                className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
              >
                <Phone aria-hidden="true" className="size-4 shrink-0 text-primary" />
                +880 1700-000000
              </a>
            </li>
            <li>
              <span className="flex items-center gap-2 text-muted-foreground">
                <MapPin aria-hidden="true" className="size-4 shrink-0 text-primary" />
                Dhaka, Bangladesh
              </span>
            </li>
          </ul>

          {/* Social links — amber glyphs, open the platforms' homepages in a new tab. */}
          <div className="mt-4 flex items-center gap-3">
            <a
              href="https://www.linkedin.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn (opens in a new tab)"
              className="text-primary transition-colors hover:text-primary-hover"
            >
              <LinkedInIcon className="size-5" />
            </a>
            <a
              href="https://www.facebook.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook (opens in a new tab)"
              className="text-primary transition-colors hover:text-primary-hover"
            >
              <FacebookIcon className="size-5" />
            </a>
          </div>
        </section>
      </div>

      <div className="border-t border-border">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-muted-foreground sm:px-6 lg:px-8">
          © {new Date().getFullYear()} PixelMart. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

/**
 * Brand marks as inline SVG — lucide ships no social logos, and this keeps
 * the footer dependency-free (client AGENTS: no package without justification).
 */
function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}
