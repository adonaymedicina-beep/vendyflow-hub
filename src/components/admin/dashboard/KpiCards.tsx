/**
 * VENDY360-DOC — KPIs do dashboard /admin
 * Arquivo: src/components/admin/dashboard/KpiCards.tsx
 *
 * 6 KPIs com dados reais (subscriptions, tenants, waitlist).
 */

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Wallet,
  Building2,
  Hourglass,
  TrendingDown,
  ArrowUpRight,
  Clock,
  type LucideIcon,
} from "lucide-react";

const fmtBRL = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });

const fmtPct = (n: number) =>
  `${(Number.isFinite(n) ? n : 0).toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;

type Kpis = {
  mrr: number;
  activeTenants: number;
  activeTrials: number;
  churnPct: number;
  conversionPct: number;
  waitlist: number;
};

async function fetchKpis(): Promise<Kpis> {
  const now = new Date();
  const startMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const days30 = new Date(Date.now() - 30 * 86400_000).toISOString();

  const [subsActive, tActive, tTrial, tCanceledMonth, tActiveTotal, conv30, trials30, wl] =
    await Promise.all([
      supabase.from("subscriptions").select("price_cents").eq("status", "active"),
      supabase.from("tenants").select("id", { count: "exact", head: true }).eq("status", "active"),
      supabase.from("tenants").select("id", { count: "exact", head: true }).eq("status", "trial"),
      supabase
        .from("tenants")
        .select("id", { count: "exact", head: true })
        .gte("canceled_at", startMonth),
      supabase.from("tenants").select("id", { count: "exact", head: true }).in("status", ["active", "trial"]),
      supabase
        .from("tenants")
        .select("id", { count: "exact", head: true })
        .eq("status", "active")
        .gte("updated_at", days30)
        .not("trial_ends_at", "is", null),
      supabase
        .from("tenants")
        .select("id", { count: "exact", head: true })
        .gte("created_at", days30)
        .not("trial_ends_at", "is", null),
      supabase.from("waitlist").select("id", { count: "exact", head: true }),
    ]);

  const mrr = (subsActive.data ?? []).reduce(
    (s: number, r: { price_cents: number | null }) => s + (r.price_cents ?? 0),
    0,
  );
  const cancMonth = tCanceledMonth.count ?? 0;
  const baseChurn = (tActiveTotal.count ?? 0) + cancMonth;
  const churnPct = baseChurn > 0 ? (cancMonth / baseChurn) * 100 : 0;
  const convertedTrials = conv30.count ?? 0;
  const totalTrials = trials30.count ?? 0;
  const conversionPct = totalTrials > 0 ? (convertedTrials / totalTrials) * 100 : 0;

  return {
    mrr,
    activeTenants: tActive.count ?? 0,
    activeTrials: tTrial.count ?? 0,
    churnPct,
    conversionPct,
    waitlist: wl.count ?? 0,
  };
}

type Card = { label: string; value: string; icon: LucideIcon; accent: string };

function KpiCard({ c, loading }: { c: Card | null; loading?: boolean }) {
  return (
    <div className="bg-white border border-slate-100 rounded-2xl p-5">
      {loading || !c ? (
        <div className="space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-32" />
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-bold text-slate-500">{c.label}</p>
            <div
              className="w-8 h-8 rounded-lg grid place-items-center"
              style={{ background: c.accent }}
            >
              <c.icon className="w-4 h-4 text-[#3C3489]" strokeWidth={1.75} />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900">{c.value}</p>
        </>
      )}
    </div>
  );
}

export function KpiCards() {
  const { data, isLoading } = useQuery({ queryKey: ["admin", "kpis"], queryFn: fetchKpis });

  const cards: Card[] = data
    ? [
        { label: "MRR", value: fmtBRL(data.mrr), icon: Wallet, accent: "#EEEDFE" },
        {
          label: "Tenants ativos",
          value: String(data.activeTenants),
          icon: Building2,
          accent: "#EEEDFE",
        },
        {
          label: "Trials ativos",
          value: String(data.activeTrials),
          icon: Hourglass,
          accent: "#EEEDFE",
        },
        { label: "Churn do mês", value: fmtPct(data.churnPct), icon: TrendingDown, accent: "#FEF2F2" },
        {
          label: "Conversão trial→pago",
          value: fmtPct(data.conversionPct),
          icon: ArrowUpRight,
          accent: "#ECFDF5",
        },
        { label: "Lista de espera", value: String(data.waitlist), icon: Clock, accent: "#EEEDFE" },
      ]
    : [];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {(isLoading ? Array.from({ length: 6 }) : cards).map((c, i) => (
        <KpiCard key={i} c={(c as Card) ?? null} loading={isLoading} />
      ))}
    </div>
  );
}
