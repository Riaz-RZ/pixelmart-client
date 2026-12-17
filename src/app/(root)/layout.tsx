import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";

/** Public shell: navbar + main + footer (ROUTE_MAP §3, group `(root)`). */
export default function RootShellLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}
