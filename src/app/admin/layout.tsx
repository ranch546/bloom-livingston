import { requireAdmin } from "@/lib/auth";
import { AdminNav } from "@/components/admin-nav";

export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div>
      <div className="mb-6"><p className="text-sm font-medium text-forest">Admin</p><h1 className="h1">Control center</h1></div>
      <AdminNav />
      {children}
    </div>
  );
}
