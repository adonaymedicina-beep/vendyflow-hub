/**
 * VENDY360-DOC — CRM Funil (Kanban por comportamento)
 * Arquivo: src/routes/app/crm-funil.tsx
 *
 * Página kanban para gestão de clientes por segmento de comportamento.
 * Esta versão é apenas UI: dados mockados e botões sem lógica.
 */

import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Plus,
  Send,
  Gift,
  Crown,
  Star,
  Bell,
  RotateCw,
  Archive,
  Users,
  Inbox,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";

export const Route = createFileRoute("/app/crm-funil")({ component: CrmFunilPage });

type Cliente = {
  id: string;
  nome: string;
  valor: number;
  compras?: number;
  diasInativa?: number;
};

type SegmentoKey =
  | "nova"
  | "primeira"
  | "recorrente"
  | "vip"
  | "inativa45"
  | "inativa60"
  | "inativa90";

type Segmento = {
  key: SegmentoKey;
  nome: string;
  badge: string; // classes tailwind para o badge
  acao: { icon: React.ComponentType<{ className?: string }>; label: string };
  clientes: Cliente[];
  emptyMsg: string;
};

const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const iniciais = (nome: string) =>
  nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

const SEGMENTOS: Segmento[] = [
  {
    key: "nova",
    nome: "Nova",
    badge: "bg-sky-100 text-sky-700 border border-sky-200",
    acao: { icon: Send, label: "Enviar mensagem" },
    emptyMsg: "Nenhuma cliente ainda",
    clientes: [
      { id: "n1", nome: "Ana Beatriz", valor: 0 },
      { id: "n2", nome: "Carla Mendes", valor: 0 },
      { id: "n3", nome: "Patrícia Lima", valor: 0 },
    ],
  },
  {
    key: "primeira",
    nome: "1ª compra",
    badge: "bg-emerald-100 text-emerald-700 border border-emerald-200",
    acao: { icon: Gift, label: "Oferta de fidelização" },
    emptyMsg: "Sem primeiras compras",
    clientes: [
      { id: "p1", nome: "Juliana Souza", valor: 189.9, compras: 1 },
      { id: "p2", nome: "Mariana Rocha", valor: 245.5, compras: 1 },
    ],
  },
  {
    key: "recorrente",
    nome: "Recorrente",
    badge: "bg-indigo-100 text-indigo-700 border border-indigo-200",
    acao: { icon: Crown, label: "Promover a VIP" },
    emptyMsg: "Sem clientes recorrentes",
    clientes: [
      { id: "r1", nome: "Fernanda Alves", valor: 1240.0, compras: 5 },
      { id: "r2", nome: "Luciana Pires", valor: 980.3, compras: 4 },
      { id: "r3", nome: "Rafaela Dias", valor: 1560.7, compras: 6 },
    ],
  },
  {
    key: "vip",
    nome: "VIP",
    badge: "bg-amber-100 text-amber-700 border border-amber-200",
    acao: { icon: Star, label: "Critérios VIP" },
    emptyMsg: "Nenhuma VIP",
    clientes: [
      { id: "v1", nome: "Helena Castro", valor: 8420.0, compras: 18 },
      { id: "v2", nome: "Beatriz Nogueira", valor: 6720.5, compras: 14 },
    ],
  },
  {
    key: "inativa45",
    nome: "Inativa 45d+",
    badge: "bg-orange-100 text-orange-700 border border-orange-200",
    acao: { icon: Bell, label: "Criar alerta" },
    emptyMsg: "Sem inativas 45d+",
    clientes: [
      { id: "i45-1", nome: "Tatiana Melo", valor: 540.0, diasInativa: 48 },
      { id: "i45-2", nome: "Camila Rezende", valor: 320.9, diasInativa: 52 },
    ],
  },
  {
    key: "inativa60",
    nome: "Inativa 60d+",
    badge: "bg-rose-100 text-rose-700 border border-rose-200",
    acao: { icon: RotateCw, label: "Campanha Win-back" },
    emptyMsg: "Sem inativas 60d+",
    clientes: [
      { id: "i60-1", nome: "Sabrina Costa", valor: 410.0, diasInativa: 68 },
    ],
  },
  {
    key: "inativa90",
    nome: "Inativa 90d+",
    badge: "bg-slate-200 text-slate-700 border border-slate-300",
    acao: { icon: Archive, label: "Arquivar inativas" },
    emptyMsg: "Sem inativas 90d+",
    clientes: [
      { id: "i90-1", nome: "Renata Vieira", valor: 280.0, diasInativa: 102 },
      { id: "i90-2", nome: "Vanessa Lopes", valor: 195.0, diasInativa: 134 },
    ],
  },
];

const METRICAS = [
  { label: "Total de clientes", valor: "1.284" },
  { label: "Receita total", valor: brl(184320.55) },
  { label: "VIPs ativos", valor: "37" },
  { label: "Em risco (45d+)", valor: "112" },
  { label: "Taxa de retenção", valor: "62%" },
];

function CrmFunilPage() {
  const [tipoFunil, setTipoFunil] = useState("automatico");
  const [openNovo, setOpenNovo] = useState(false);
  const [novo, setNovo] = useState({ nome: "", descricao: "" });

  return (
    <div className="p-6 md:p-8 space-y-6 animate-in fade-in duration-300">
      {/* Barra superior */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Label className="text-sm font-semibold text-slate-700">Funil</Label>
          <Select value={tipoFunil} onValueChange={setTipoFunil}>
            <SelectTrigger className="h-11 w-[260px] rounded-xl bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="automatico">Automático (por comportamento)</SelectItem>
              <SelectItem value="manual">Manual</SelectItem>
              <SelectItem value="valor">Por valor de compra</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Dialog open={openNovo} onOpenChange={setOpenNovo}>
          <DialogTrigger asChild>
            <Button className="h-11 rounded-xl gap-2">
              <Plus className="w-4 h-4" /> Novo funil
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Novo funil</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="funil-nome">Nome</Label>
                <Input
                  id="funil-nome"
                  value={novo.nome}
                  onChange={(e) => setNovo((n) => ({ ...n, nome: e.target.value }))}
                  placeholder="Ex: Funil Black Friday"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="funil-desc">Descrição</Label>
                <Textarea
                  id="funil-desc"
                  value={novo.descricao}
                  onChange={(e) => setNovo((n) => ({ ...n, descricao: e.target.value }))}
                  placeholder="Descreva o objetivo deste funil…"
                />
              </div>
            </div>
            <DialogFooter>
              {/* SEM FUNÇÃO — objetivo: persistir o novo funil no backend */}
              <Button onClick={() => setOpenNovo(false)}>Criar funil</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Faixa de métricas */}
      <div className="flex flex-wrap gap-3">
        {METRICAS.map((m) => (
          <Card
            key={m.label}
            className="flex-1 min-w-[180px] rounded-2xl shadow-sm border-slate-200"
          >
            <CardContent className="p-4">
              <p className="text-[11px] uppercase tracking-wide text-slate-500 font-semibold">
                {m.label}
              </p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{m.valor}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Board kanban */}
      <div className="flex gap-4 overflow-x-auto pb-4">
        {SEGMENTOS.map((seg) => (
          <Coluna key={seg.key} seg={seg} />
        ))}
      </div>
    </div>
  );
}

function Coluna({ seg }: { seg: Segmento }) {
  const AcaoIcon = seg.acao.icon;
  return (
    <div className="w-[210px] shrink-0 flex flex-col gap-3">
      {/* Cabeçalho */}
      <div
        className={`flex items-center justify-between rounded-full px-3 py-1.5 text-xs font-semibold ${seg.badge}`}
      >
        <span className="flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5" />
          {seg.nome}
        </span>
        <span className="bg-white/70 rounded-full px-2 py-0.5 text-[11px]">
          {seg.clientes.length}
        </span>
      </div>

      {/* Lista de cards */}
      <div className="flex flex-col gap-2 max-h-[420px] overflow-y-auto pr-1">
        {seg.clientes.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-10 text-slate-400">
            <Inbox className="w-7 h-7 mb-2" />
            <p className="text-xs">{seg.emptyMsg}</p>
          </div>
        ) : (
          seg.clientes.map((c) => <ClienteCard key={c.id} c={c} />)
        )}
      </div>

      {/* Rodapé com ação contextual */}
      {/* SEM FUNÇÃO — objetivo: executar a ação contextual do segmento ({seg.acao.label}) */}
      <button
        type="button"
        className="flex items-center justify-center gap-1.5 w-full rounded-xl border border-dashed border-slate-300 text-slate-600 hover:text-slate-900 hover:border-slate-400 hover:bg-slate-50 text-xs font-semibold py-2.5 transition-colors"
      >
        <AcaoIcon className="w-3.5 h-3.5" />
        {seg.acao.label}
      </button>
    </div>
  );
}

function ClienteCard({ c }: { c: Cliente }) {
  const sub = c.diasInativa != null
    ? `${c.diasInativa} dias sem comprar`
    : c.compras != null
    ? `${c.compras} ${c.compras === 1 ? "compra" : "compras"}`
    : null;

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition p-3 flex items-start gap-2.5">
      <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold shrink-0">
        {iniciais(c.nome)}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-900 truncate">{c.nome}</p>
        <p className="text-xs font-semibold text-emerald-700 mt-0.5">{brl(c.valor)}</p>
        {sub && <p className="text-[11px] text-slate-500 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}
