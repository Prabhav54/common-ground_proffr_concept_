import { Sidebar } from "@/components/layout/sidebar";

/** Every working screen shares the sidebar; the landing page at / does not. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
