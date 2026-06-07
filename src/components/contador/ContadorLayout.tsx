import { Outlet, useParams } from "@tanstack/react-router";
import { ContadorSidebar } from "./ContadorSidebar";

export function ContadorLayout() {
  const { tenantSlug } = useParams({ from: "/portal-contador/$tenantSlug" });

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-[#020617] overflow-hidden">
      <ContadorSidebar tenantSlug={tenantSlug} />
      <main className="flex-1 overflow-y-auto">
        <div className="p-8 max-w-[1600px] mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
