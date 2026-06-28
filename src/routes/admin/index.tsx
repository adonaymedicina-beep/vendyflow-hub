/**
 * VENDY360-DOC — Dashboard /admin
 * Arquivo: src/routes/admin/index.tsx
 *
 * Home do painel administrativo. Compõe KPIs, gráfico de MRR,
 * tabela de tenants recentes e painel de alertas. Todos os dados
 * vêm do Supabase via React Query.
 */

import { createFileRoute } from "@tanstack/react-router";
import { KpiCards } from "@/components/admin/dashboard/KpiCards";
import { MrrChart } from "@/components/admin/dashboard/MrrChart";
import { RecentTenants } from "@/components/admin/dashboard/RecentTenants";
import { AlertsList } from "@/components/admin/dashboard/AlertsList";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboard,
});

function AdminDashboard() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl md:text-3xl font-semibold text-slate-900">Dashboard</h1>
        <p className="text-xs md:text-sm font-semibold text-slate-500 mt-1">
          Visão consolidada da plataforma em tempo real.
        </p>
      </header>

      <KpiCards />

      <MrrChart />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <RecentTenants />
        </div>
        <div>
          <AlertsList />
        </div>
      </div>
    </div>
  );
}
