/**
 * VENDY360-DOC — Encomendas / Pré-vendas
 * Arquivo: src/routes/app/encomendas.tsx
 *
 * Gestão de pedidos sob encomenda e separação.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Package, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/app/encomendas")({
  component: EncomendasPage,
});

type Encomenda = {
  id: string;
  status: string;
  total_estimado: number | null;
  prazo_entrega: string | null;
  created_at: string;
  detalhes: any;
  cliente_id: string;
  clientes: { nome: string | null; telefone: string | null } | null;
};

const STATUS_OPTIONS = ["pendente", "confirmada", "entregue", "cancelada"] as const;
type Status = (typeof STATUS_OPTIONS)[number];
const STATUS_LABEL: Record<Status, string> = {
  pendente: "Pendente",
  confirmada: "Confirmada",
  entregue: "Entregue",
  cancelada: "Cancelada",
};
const STATUS_CLASS: Record<Status, string> = {
  pendente: "bg-amber-100 text-amber-700",
  confirmada: "bg-blue-100 text-blue-700",
  entregue: "bg-green-100 text-green-700",
  cancelada: "bg-slate-200 text-slate-600",
};

function EncomendasPage() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();
  const [filtro, setFiltro] = useState<Status>("pendente");
  const [open, setOpen] = useState(false);

  const encomendas = useQuery({
    queryKey: ["encomendas", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from("encomendas")
        .select(
          "id, status, total_estimado, prazo_entrega, created_at, detalhes, cliente_id, clientes(nome, telefone)",
        )
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Encomenda[];
    },
    enabled: !!tenantId,
  });

  const clientes = useQuery({
    queryKey: ["clientes-select", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data } = await supabase
        .from("clientes")
        .select("id, nome")
        .eq("tenant_id", tenantId)
        .order("nome");
      return data ?? [];
    },
    enabled: !!tenantId,
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Status }) => {
      const { error } = await supabase.from("encomendas").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Status atualizado");
      qc.invalidateQueries({ queryKey: ["encomendas", tenantId] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Erro"),
  });

  const reservas = useQuery({
    queryKey: ["pedidos-reservas", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reservas_pecas")
        .select(
          "id, cliente_nome, quantidade, sinal_centavos, expira_em, status, produto_variantes(tamanho, cor, produtos(nome))",
        )
        .eq("tenant_id", tenantId!)
        .eq("status", "ativa")
        .order("expira_em", { ascending: true })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });
  const espera = useQuery({
    queryKey: ["pedidos-espera", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lista_espera")
        .select("id, cliente_nome, tamanho, cor, status, created_at, produtos(nome)")
        .eq("tenant_id", tenantId!)
        .eq("status", "aguardando")
        .order("created_at", { ascending: true })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });
  const malinhas = useQuery({
    queryKey: ["pedidos-malinhas", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("malinhas")
        .select("id, status, data_entrega, cliente:clientes(nome), malinha_itens(count)")
        .in("status", ["Preparando", "Enviada", "Com Cliente", "Aprovada"])
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });

  const abertas = (encomendas.data ?? []).filter(
    (e) => e.status === "pendente" || e.status === "confirmada",
  );
  const reservasAtivas = reservas.data ?? [];
  const esperaAtiva = espera.data ?? [];
  const malinhasAbertas = malinhas.data ?? [];
  const brl = (c: number) =>
    (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const diasAte = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
  const prazoLabel = (iso: string) => {
    const d = diasAte(iso);
    return d <= 0 ? "Venceu" : d === 1 ? "Expira amanhã" : `${d} dias`;
  };
  const pecasSeparadas =
    reservasAtivas.reduce((n, r) => n + (r.quantidade ?? 1), 0) +
    malinhasAbertas.reduce((n, m) => n + (m.malinha_itens?.[0]?.count ?? 0), 0);
  const vencem24h = reservasAtivas.filter((r) => diasAte(r.expira_em) <= 1);
  const sinais =
    reservasAtivas.reduce((n, r) => n + (r.sinal_centavos ?? 0), 0) +
    abertas.reduce((n, e) => n + Number(e.detalhes?.valor_sinal ?? 0), 0);
  const nomeVar = (v: any) =>
    [v?.produtos?.nome, [v?.tamanho, v?.cor].filter(Boolean).join(" · ")]
      .filter(Boolean)
      .join(" · ") || "Peça";

  const Cartao = ({
    titulo,
    cliente,
    selo,
    seloCls = "bg-[#F2F4F7] text-[#344054]",
    acao,
  }: {
    titulo: string;
    cliente: string;
    selo: string;
    seloCls?: string;
    acao: React.ReactNode;
  }) => (
    <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-3 flex flex-col gap-1.5">
      <div className="flex items-start justify-between gap-2">
        <span className="font-semibold text-sm">{titulo}</span>
        <span
          className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${seloCls}`}
        >
          {selo}
        </span>
      </div>
      <div className="text-[13px] text-[#475467]">{cliente}</div>
      <div className="text-[13px] font-semibold text-[#1A56DB]">{acao}</div>
    </div>
  );
  const Coluna = ({
    titulo,
    n,
    sub,
    vazio,
    children,
  }: {
    titulo: string;
    n: number;
    sub: string;
    vazio: string;
    children: React.ReactNode;
  }) => (
    <div className="bg-[#F2F4F7] rounded-xl p-3.5 flex flex-col gap-2.5 min-w-0">
      <div>
        <div className="flex items-baseline justify-between">
          <span className="font-semibold">{titulo}</span>
          <span className="text-[13px] text-[#475467]">{n}</span>
        </div>
        <div className="text-xs text-[#667085]">{sub}</div>
      </div>
      {n === 0 ? <p className="text-[13px] text-[#667085] py-3">{vazio}</p> : children}
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-9 font-semibold tracking-tight text-[#101828]">
            Pedidos e separações
          </h1>
          <p className="text-sm text-[#475467]">
            Tudo que está guardado ou prometido para uma cliente, em um só quadro.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" className="bg-white">
            <Link to="/app/reservas">Nova reserva</Link>
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="bg-white">
                Nova encomenda
              </Button>
            </DialogTrigger>
            <NovaEncomendaDialog
              tenantId={tenantId}
              clientes={clientes.data ?? []}
              onSuccess={() => {
                setOpen(false);
                qc.invalidateQueries({ queryKey: ["encomendas", tenantId] });
              }}
            />
          </Dialog>
          <Button asChild className="bg-[#1A56DB] hover:bg-[#1A44B4]">
            <Link to="/app/malinhas">Nova malinha</Link>
          </Button>
        </div>
      </div>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#E4E7EC] border border-[#E4E7EC] rounded-xl overflow-hidden">
        {[
          ["Peças separadas", String(pecasSeparadas), "em reservas e malinha"],
          [
            "Vencem em 24h",
            String(vencem24h.length),
            vencem24h[0]?.cliente_nome ?? "nenhuma agora",
          ],
          ["Clientes na espera", String(esperaAtiva.length), "avisadas quando a peça chega"],
          ["Sinais recebidos", brl(sinais), "em reservas e encomendas"],
        ].map(([l, v, sub]) => (
          <div key={l} className="bg-white px-4 py-3.5 flex flex-col gap-0.5">
            <span className="text-[13px] text-[#475467]">{l}</span>
            <span className="text-[20px] leading-7 font-semibold tracking-tight tabular-nums">
              {v}
            </span>
            <span className="text-xs text-[#667085]">{sub}</span>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <Coluna
          titulo="Reservas"
          n={reservasAtivas.length}
          sub="“Separa para mim”, com prazo"
          vazio="Nenhuma reserva ativa."
        >
          {reservasAtivas.map((r) => (
            <Cartao
              key={r.id}
              titulo={nomeVar(r.produto_variantes)}
              cliente={r.cliente_nome ?? "Cliente"}
              selo={prazoLabel(r.expira_em)}
              seloCls={
                diasAte(r.expira_em) <= 1
                  ? "bg-amber-50 text-amber-800"
                  : "bg-[#F2F4F7] text-[#344054]"
              }
              acao={<Link to="/app/reservas">Ver reserva</Link>}
            />
          ))}
        </Coluna>
        <Coluna
          titulo="Lista de espera"
          n={esperaAtiva.length}
          sub="Avisar quando chegar"
          vazio="Ninguém esperando peça."
        >
          {esperaAtiva.map((i) => (
            <Cartao
              key={i.id}
              titulo={[i.produtos?.nome, [i.tamanho, i.cor].filter(Boolean).join(" · ")]
                .filter(Boolean)
                .join(" · ")}
              cliente={i.cliente_nome ?? "Cliente"}
              selo="Aguardando"
              acao={<Link to="/app/lista-espera">Ver lista</Link>}
            />
          ))}
        </Coluna>
        <Coluna
          titulo="Encomendas"
          n={abertas.length}
          sub="Sob pedido ao fornecedor"
          vazio="Nenhuma encomenda aberta."
        >
          {abertas.map((e) => (
            <Cartao
              key={e.id}
              titulo={
                e.detalhes?.observacoes ? String(e.detalhes.observacoes).slice(0, 48) : "Encomenda"
              }
              cliente={`${e.clientes?.nome ?? "Cliente"}${
                e.detalhes?.valor_sinal ? ` · sinal ${brl(Number(e.detalhes.valor_sinal))}` : ""
              }`}
              selo={e.status === "pendente" ? "A pedir" : "Pedido feito"}
              seloCls={
                e.status === "pendente"
                  ? "bg-amber-50 text-amber-800"
                  : "bg-[#EEF3FF] text-[#1A44B4]"
              }
              acao={
                <button
                  type="button"
                  onClick={() =>
                    updateStatus.mutate({
                      id: e.id,
                      status: e.status === "pendente" ? "confirmada" : "entregue",
                    })
                  }
                >
                  {e.status === "pendente" ? "Marcar pedido feito" : "Registrar chegada"}
                </button>
              }
            />
          ))}
        </Coluna>
        <Coluna
          titulo="Malinhas"
          n={malinhasAbertas.length}
          sub="Peças com a cliente"
          vazio="Nenhuma malinha em aberto."
        >
          {malinhasAbertas.map((m) => (
            <Cartao
              key={m.id}
              titulo={`${m.malinha_itens?.[0]?.count ?? 0} peças`}
              cliente={m.cliente?.nome ?? "Cliente"}
              selo={m.status}
              seloCls="bg-amber-50 text-amber-800"
              acao={<Link to="/app/malinhas">Abrir malinha</Link>}
            />
          ))}
        </Coluna>
      </div>
    </div>
  );
}

function NovaEncomendaDialog({
  tenantId,
  clientes,
  onSuccess,
}: {
  tenantId: string | undefined;
  clientes: { id: string; nome: string | null }[];
  onSuccess: () => void;
}) {
  const [clienteId, setClienteId] = useState("");
  const [valorSinal, setValorSinal] = useState("");
  const [valorTotal, setValorTotal] = useState("");
  const [prazo, setPrazo] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [saving, setSaving] = useState(false);

  async function salvar() {
    if (!tenantId || !clienteId || !observacoes.trim()) {
      toast.error("Preencha cliente e descrição");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("encomendas").insert({
      tenant_id: tenantId,
      cliente_id: clienteId,
      status: "pendente",
      total_estimado: valorTotal ? Math.round(parseFloat(valorTotal) * 100) : null,
      prazo_entrega: prazo ? new Date(prazo).toISOString() : null,
      detalhes: {
        observacoes: observacoes.trim(),
        valor_sinal: valorSinal ? Math.round(parseFloat(valorSinal) * 100) : 0,
      },
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Encomenda criada");
    setClienteId("");
    setValorSinal("");
    setValorTotal("");
    setPrazo("");
    setObservacoes("");
    onSuccess();
  }

  return (
    <DialogContent className="max-w-lg">
      <DialogHeader>
        <DialogTitle className="font-black text-2xl">Nova encomenda</DialogTitle>
      </DialogHeader>
      <div className="space-y-3 pt-2">
        <div>
          <Label className="font-bold">Cliente</Label>
          <Select value={clienteId} onValueChange={setClienteId}>
            <SelectTrigger>
              <SelectValue placeholder="Selecionar cliente" />
            </SelectTrigger>
            <SelectContent>
              {clientes.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.nome ?? "Sem nome"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="font-bold">Descrição do pedido</Label>
          <Textarea
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value.slice(0, 1000))}
            placeholder="O que o cliente deseja encomendar?"
            maxLength={1000}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="font-bold">Valor total (R$)</Label>
            <Input
              type="number"
              step="0.01"
              value={valorTotal}
              onChange={(e) => setValorTotal(e.target.value)}
            />
          </div>
          <div>
            <Label className="font-bold">Sinal (R$)</Label>
            <Input
              type="number"
              step="0.01"
              value={valorSinal}
              onChange={(e) => setValorSinal(e.target.value)}
            />
          </div>
        </div>
        <div>
          <Label className="font-bold">Prazo de entrega</Label>
          <Input type="date" value={prazo} onChange={(e) => setPrazo(e.target.value)} />
        </div>
        <Button onClick={salvar} disabled={saving} className="w-full font-black rounded-full">
          {saving ? "Salvando..." : "Criar encomenda"}
        </Button>
      </div>
    </DialogContent>
  );
}
