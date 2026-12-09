import { Suspense, type ReactNode } from "react";
import { AdminNav, AdminNavLinks } from "@/components/admin/admin-nav";
import { PageShell } from "@/components/layout/page-shell";
import { areasFor } from "@/lib/auth/staff";
import { getStaffAccess } from "@/lib/supabase/session";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <PageShell>
      <div className="space-y-8">
        <div className="space-y-4">
          <p className="text-muted-foreground text-sm font-medium tracking-wide uppercase">
            Administración
          </p>
          <Suspense fallback={<AdminNavLinks links={[]} pathname={null} />}>
            <StaffNav />
          </Suspense>
        </div>
        {children}
      </div>
    </PageShell>
  );
}

async function StaffNav() {
  const access = await getStaffAccess();
  return (
    <AdminNav
      links={areasFor(access).map(({ href, label }) => ({ href, label }))}
    />
  );
}
