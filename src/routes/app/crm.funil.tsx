/**
 * VENDY360-DOC — CRM Funil (Kanban)
 * Arquivo: src/routes/app/crm.funil.tsx
 *
 * Kanban de clientes por comportamento — padronizado no Design System v2
 * (mesmo header/tipografia/containers das demais páginas).
 */

import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  IconPlus,
  IconUsers,
  IconCash,
  IconCrown,
  IconAlertTriangle,
} from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/app/crm/funil")({ component: CrmFunilPage });

const BRAND = "#4F3EF5";

type Cliente = { id: string; nome: string; valor: number };
type SegKey = "nova" | "primeira" | "recorrente" | "vip" | "i45" | "i60" | "i90";

type Seg = {
  key: SegKey;
  nome: string;
  badge: { bg: string; fg: string };
  avatarBg: string;
  avatarFg: string;
  count: number;
  clientes: Cliente[];
};

const fmtBRL = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const iniciais = (nome: string) =>
  nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

const SEGMENTOS: Seg[] = [
  {
    key: "nova",
    nome: "Nova",
    badge: { bg: "#EEEDFE", fg: "#4F3EF5" },
    avatarBg: "#EEEDFE",
    avatarFg: "#4F3EF5",
    count: 288,
    clientes: [
      { id: "n1", nome: "Wannyele", valor: 0 },
      { id: "n2", nome: "Mara Thais", valor: 0 },
      { id: "n3", nome: "Julia Trabulsi", valor: 0 },
      { id: "n4", nome: "Monica Jamily", valor: 0 },
      { id: "n5", nome: "Tais Sousa Lima", valor: 0 },
      { id: "n6", nome: "Alexia Veras Abreu", valor: 0 },
      { id: "n7", nome: "Kauane Vitoria Sousa", valor: 0 },
    ],
  },
  {
    key: "primeira",
    nome: "1ª compra",
    badge: { bg: "#E1F5EE", fg: "#1D9E75" },
    avatarBg: "#E1F5EE",
    avatarFg: "#1D9E75",
    count: 52,
    clientes: [
      { id: "p1", nome: "Marcinara Lopes", valor: 162.6 },
      { id: "p2", nome: "Keliane", valor: 193.7 },
      { id: "p3", nome: "Myla Nathalia Felix Monteiro", valor: 99.9 },
      { id: "p4", nome: "Adriele", valor: 59.9 },
      { id: "p5", nome: "Jainara Santana Conceição", valor: 429.6 },
      { id: "p6", nome: "Edilenny Costa", valor: 64.9 },
      { id: "p7", nome: "Juliana Gomes", valor: 119.9 },
    ],
  },
  {
    key: "recorrente",
    nome: "Recorrente",
    badge: { bg: "#E6F1FB", fg: "#1E6CB8" },
    avatarBg: "#E6F1FB",
    avatarFg: "#1E6CB8",
    count: 2,
    clientes: [
      { id: "r1", nome: "Joao Mateus de Sousa", valor: 390 },
      { id: "r2", nome: "Maria Clara Salgado", valor: 291.91 },
    ],
  },
  {
    key: "vip",
    nome: "VIP",
    badge: { bg: "#FAEEDA", fg: "#B07815" },
    avatarBg: "#FAEEDA",
    avatarFg: "#B07815",
    count: 0,
    clientes: [],
  },
  {
    key: "i45",
    nome: "Inativa 45d+",
    badge: { bg: "#FAECE7", fg: "#D85A30" },
    avatarBg: "#FAECE7",
    avatarFg: "#D85A30",
    count: 0,
    clientes: [],
  },
  {
    key: "i60",
    nome: "Inativa 60d+",
    badge: { bg: "#FBEAF0", fg: "#D4537E" },
    avatarBg: "#FBEAF0",
    avatarFg: "#D4537E",
    count: 0,
    clientes: [],
  },
  {
    key: "i90",
    nome: "Inativa 90d+",
    badge: { bg: "#FCEBEB", fg: "#E24B4A" },
    avatarBg: "#FCEBEB",
    avatarFg: "#E24B4A",
    count: 0,
    clientes: [],
  },
];

function CrmFunilPage() {
  const [tipo, setTipo] = useState("automatico");

  const total = SEGMENTOS.reduce((s, c) => s + c.count, 0);
  const receita = SEGMENTOS.reduce(
    (s, c) => s + c.clientes.reduce((a, b) => a + b.valor, 0),
    0,
  );
  const vips = SEGMENTOS.find((s) => s.key === "vip")?.count ?? 0;
  const emRisco =
    (SEGMENTOS.find((s) => s.key === "i45")?.count ?? 0) +
    (SEGMENTOS.find((s) => s.key === "i60")?.count ?? 0) +
    (SEGMENTOS.find((s) => s.key === "i90")?.count ?? 0);

  return (
    <div className="space-y-6 animate-in fade-in duration-500 p-4 md:p-6">
      {/* HEADER */}
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Funil de Clientes
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Kanban comportamental · {total} clientes classificadas
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={tipo} onValueChange={setTipo}>
            <SelectTrigger className="h-11 rounded-xl bg-white min-w-[240px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="automatico">
                Automático (por comportamento)
              </SelectItem>
              <SelectItem value="manual">Manual</SelectItem>
              <SelectItem value="valor">Por valor de compra</SelectItem>
            </SelectContent>
          </Select>
          {/* SEM FUNÇÃO — abrir modal de novo funil */}
          <Button
            className="h-11 rounded-xl gap-2 text-white"
            style={{ background: BRAND }}
          >
            <IconPlus size={16} /> Novo funil
          </Button>
        </div>
      </div>

      {/* KPIs */}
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

      {/* KANBAN — scroll horizontal real */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 overflow-x-auto">
        <div className="flex gap-3 min-w-max pb-2">
          {SEGMENTOS.map((seg) => (
            <Coluna key={seg.key} seg={seg} />
          ))}
        </div>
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
        <div
          className="text-[12.5px] font-semibold text-slate-900 truncate"
          title={c.nome}
        >
          {c.nome}
        </div>
        <div className="text-[11px] text-slate-500 mt-0.5">{fmtBRL(c.valor)}</div>
      </div>
    </div>
  );
}
