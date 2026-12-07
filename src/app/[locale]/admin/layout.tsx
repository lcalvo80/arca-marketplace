import { Suspense, type ReactNode } from "react";
import { AdminNav, AdminNavLinks } from "@/components/admin/admin-nav";
import { PageShell } from "@/components/layout/page-shell";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <PageShell>
      <div className="space-y-8">
        <div className="space-y-4">
          <p className="text-muted-foreground text-sm font-medium tracking-wide uppercase">
            Administración
          </p>
          <Suspense fallback={<AdminNavLinks pathname={null} />}>
            <AdminNav />
          </Suspense>
        </div>
        {children}
      </div>
    </PageShell>
  );
}
