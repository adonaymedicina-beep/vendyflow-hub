/**
 * VENDY360-DOC — CRM Funil (Kanban)
 * Arquivo: src/routes/app/crm.funil.tsx
 */

import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { IconPlus, IconUsers, IconCash, IconCrown, IconAlertTriangle } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useDashboardRealtime } from "@/hooks/use-dashboard-realtime";

export const Route = createFileRoute("/app/crm/funil")({ component: CrmFunilPage });

const BRAND = "#1A56DB";

type Cliente = { id: string; nome: string; valor: number };

type Seg = {
  key: string;
  nome: string;
  badge: { bg: string; fg: string };
  avatarBg: string;
  avatarFg: string;
  count: number;
  clientes: Cliente[];
};

const fmtBRL = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const iniciais = (nome: string) =>
  nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

const SEG_CONFIG = [
  {
    key: "novo",
    nome: "Nova",
    badge: { bg: "#EEF3FF", fg: "#1A56DB" },
    avatarBg: "#EEF3FF",
    avatarFg: "#1A56DB",
    match: (s: string | null) => !s || s === "novo",
  },
  {
    key: "primeira_compra",
    nome: "1ª compra",
    badge: { bg: "#E1F5EE", fg: "#1D9E75" },
    avatarBg: "#E1F5EE",
    avatarFg: "#1D9E75",
    match: (s: string | null) => s === "primeira_compra",
  },
  {
    key: "recorrente",
    nome: "Recorrente",
    badge: { bg: "#E6F1FB", fg: "#1E6CB8" },
    avatarBg: "#E6F1FB",
    avatarFg: "#1E6CB8",
    match: (s: string | null) => s === "recorrente",
  },
  {
    key: "VIP",
    nome: "VIP",
    badge: { bg: "#FAEEDA", fg: "#B07815" },
    avatarBg: "#FAEEDA",
    avatarFg: "#B07815",
    match: (s: string | null) => s === "VIP",
  },
  {
    key: "em_risco",
    nome: "Em risco",
    badge: { bg: "#FFF7ED", fg: "#C2410C" },
    avatarBg: "#FFF7ED",
    avatarFg: "#C2410C",
    match: (s: string | null) => s === "em_risco",
  },
  {
    key: "inativo",
    nome: "Inativo",
    badge: { bg: "#FEF2F2", fg: "#B91C1C" },
    avatarBg: "#FEF2F2",
    avatarFg: "#B91C1C",
    match: (s: string | null) => s === "inativo",
  },
];

function CrmFunilPage() {
  const { tenantId } = useTenant();
  useDashboardRealtime(tenantId);
  const [tipo, setTipo] = useState("automatico");

  const { data: clientesData = [], isLoading } = useQuery({
    queryKey: ["crm-funil-clientes", tenantId],
    enabled: !!tenantId,
    staleTime: 2 * 60 * 1000,
    queryFn: async () => {
      const { data } = await supabase
        .from("clientes")
        .select("id, nome, segmento, total_compras")
        .eq("tenant_id", tenantId!)
        .order("nome");
      return (data ?? []) as {
        id: string;
        nome: string | null;
        segmento: string | null;
        total_compras: number | null;
      }[];
    },
  });

  const segmentos: Seg[] = SEG_CONFIG.map((cfg) => {
    const todos = clientesData.filter((c) => cfg.match(c.segmento));
    return {
      ...cfg,
      count: todos.length,
      clientes: todos.slice(0, 10).map((c) => ({
        id: c.id,
        nome: c.nome ?? "Cliente",
        valor: c.total_compras ?? 0,
      })),
    };
  });

  const total = clientesData.length;
  const receita = clientesData.reduce((s, c) => s + (c.total_compras ?? 0), 0);
  const vips = clientesData.filter((c) => c.segmento === "VIP").length;
  const emRisco = clientesData.filter(
    (c) => c.segmento === "em_risco" || c.segmento === "inativo",
  ).length;

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div className="min-w-0">
          <h1>Funil de clientes</h1>
          <p className="text-sm text-[#475467]">
            Veja em que etapa cada cliente está e quem precisa de atenção.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={tipo} onValueChange={setTipo}>
            <SelectTrigger className="h-11 rounded-xl bg-white min-w-[240px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="automatico">Automático (por comportamento)</SelectItem>
              <SelectItem value="manual">Manual</SelectItem>
              <SelectItem value="valor">Por valor de compra</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard
          label="Total de clientes"
          value={String(total)}
          icon={<IconUsers size={18} />}
          color="text-slate-900"
        />
        <KpiCard
          label="Receita total"
          value={fmtBRL(receita)}
          icon={<IconCash size={18} />}
          color="text-emerald-600"
        />
        <KpiCard
          label="VIPs ativos"
          value={String(vips)}
          icon={<IconCrown size={18} />}
          color="text-amber-600"
        />
        <KpiCard
          label="Em risco (inativas)"
          value={String(emRisco)}
          icon={<IconAlertTriangle size={18} />}
          color="text-orange-600"
        />
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 overflow-x-auto">
        {isLoading ? (
          <div className="py-12 text-center text-sm text-slate-400">Carregando clientes...</div>
        ) : (
          <div className="flex gap-3 min-w-max pb-2">
            {segmentos.map((seg) => (
              <Coluna key={seg.key} seg={seg} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <span className="text-slate-400">{icon}</span>
      </div>
      <div className={`text-2xl font-semibold ${color}`}>{value}</div>
    </div>
  );
}

function Coluna({ seg }: { seg: Seg }) {
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl w-[240px] shrink-0 flex flex-col max-h-[640px]">
      <div className="px-3 py-3 flex items-center justify-between border-b border-slate-200">
        <span
          className="text-[11px] font-semibold px-2.5 py-1 rounded-full"
          style={{ background: seg.badge.bg, color: seg.badge.fg }}
        >
          {seg.nome}
        </span>
        <span className="text-sm font-semibold text-slate-600">{seg.count}</span>
      </div>
      <div className="p-2 flex flex-col gap-2 overflow-y-auto flex-1">
        {seg.clientes.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400">Vazio</div>
        ) : (
          seg.clientes.map((c) => <CardCliente key={c.id} c={c} seg={seg} />)
        )}
      </div>
    </div>
  );
}

function CardCliente({ c, seg }: { c: Cliente; seg: Seg }) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-2.5 flex items-center gap-2.5 hover:border-slate-300 transition-colors">
      <div
        className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0"
        style={{ background: seg.avatarBg, color: seg.avatarFg }}
      >
        {iniciais(c.nome)}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[12.5px] font-semibold text-slate-900 truncate" title={c.nome}>
          {c.nome}
        </div>
        <div className="text-[11px] text-slate-500 mt-0.5">{fmtBRL(c.valor)}</div>
      </div>
    </div>
  );
}
