/**
 * VENDY360-DOC — CRM Funil (Kanban)
 * Arquivo: src/routes/app/crm.funil.tsx
 */

import { createFileRoute, Link } from "@tanstack/react-router";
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
    nome: "Novas",
    badge: { bg: "#EEF3FF", fg: "#1A56DB" },
    avatarBg: "#EEF3FF",
    avatarFg: "#1A56DB",
    match: (s: string | null) => !s || s === "novo",
  },
  {
    key: "primeira_compra",
    nome: "Primeira compra",
    badge: { bg: "#E1F5EE", fg: "#1D9E75" },
    avatarBg: "#E1F5EE",
    avatarFg: "#1D9E75",
    match: (s: string | null) => s === "primeira_compra",
  },
  {
    key: "recorrente",
    nome: "Recorrentes",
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
        .select("id, nome, segmento, total_compras, ultima_compra")
        .eq("tenant_id", tenantId!)
        .order("nome");
      return (data ?? []) as {
        id: string;
        nome: string | null;
        segmento: string | null;
        total_compras: number | null;
        ultima_compra: string | null;
      }[];
    },
  });

  const segmentos: Seg[] = SEG_CONFIG.slice(0, 4).map((cfg) => {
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

  const sumindo = clientesData
    .filter((c) => c.segmento === "em_risco" || c.segmento === "inativo")
    .map((c) => ({
      id: c.id,
      nome: c.nome ?? "Cliente",
      dias: c.ultima_compra
        ? Math.floor((Date.now() - new Date(c.ultima_compra).getTime()) / 86400000)
        : null,
    }))
    .sort((a, b) => (b.dias ?? 0) - (a.dias ?? 0));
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
        <Link
          to="/app/crm"
          className="inline-flex items-center rounded-lg bg-[#1A56DB] px-4 py-2 text-sm font-medium text-white hover:bg-[#1A44B4]"
        >
          Nova cliente
        </Link>
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-sm text-[#667085]">Carregando clientes...</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {segmentos.map((seg) => (
              <Coluna key={seg.key} seg={seg} />
            ))}
          </div>
          <div className="rounded-xl bg-[#F2F4F7] p-3.5">
            <div className="mb-2.5 flex items-baseline justify-between">
              <span className="font-semibold text-[#101828]">Sumindo</span>
              <span className="rounded-full bg-[#FFF7ED] px-2 py-0.5 text-xs font-medium text-[#C2410C]">
                {sumindo.length}
              </span>
            </div>
            {sumindo.length === 0 ? (
              <div className="py-6 text-center text-sm text-[#667085]">
                Nenhuma cliente sumindo. Bom sinal.
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {sumindo.slice(0, 10).map((c) => (
                  <Link
                    key={c.id}
                    to="/app/crm/cliente/$id"
                    params={{ id: c.id }}
                    className="block rounded-[10px] border border-[#E4E7EC] bg-white p-3 hover:border-[#D0D5DD]"
                  >
                    <div className="truncate font-semibold text-[#101828]">{c.nome}</div>
                    <div className="text-xs text-[#667085]">
                      {c.dias != null ? `${c.dias} dias sem comprar` : "sem compras registradas"}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function Coluna({ seg }: { seg: Seg }) {
  return (
    <div className="bg-[#F2F4F7] rounded-xl p-3.5 flex flex-col gap-2.5 max-h-[640px] min-w-0">
      <div className="flex items-baseline justify-between">
        <span className="font-semibold text-[#101828]">{seg.nome}</span>
        <span
          className="text-xs font-medium px-2 py-0.5 rounded-full"
          style={{ background: seg.badge.bg, color: seg.badge.fg }}
        >
          {seg.count}
        </span>
      </div>
      <div className="flex flex-col gap-2.5 overflow-y-auto">
        {seg.clientes.length === 0 ? (
          <div className="py-8 text-center text-sm text-[#667085]">Vazio</div>
        ) : (
          seg.clientes.map((c) => <CardCliente key={c.id} c={c} />)
        )}
      </div>
    </div>
  );
}

function CardCliente({ c }: { c: Cliente }) {
  return (
    <Link
      to="/app/crm/cliente/$id"
      params={{ id: c.id }}
      className="block bg-white border border-[#E4E7EC] rounded-[10px] p-3 hover:border-[#D0D5DD]"
    >
      <div className="font-semibold text-[#101828] truncate" title={c.nome}>
        {c.nome}
      </div>
      <div className="text-xs text-[#667085]">{fmtBRL(c.valor)} gastos</div>
    </Link>
  );
}
