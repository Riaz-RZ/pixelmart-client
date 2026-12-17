"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

/**
 * next-themes wrapper (DESIGN_SYSTEM §15 rule 10): dark is the signature
 * theme; `class` attribute drives the `.dark` token block in globals.css.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
