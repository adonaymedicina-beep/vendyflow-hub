/**
 * VENDY360-DOC — Trocas e Devoluções
 * Arquivo: src/routes/app/trocas.tsx
 *
 * Registro e acompanhamento de trocas/devoluções de produtos vendidos.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { GridTable, PageHeader, Pill, V2Card, type PillTone } from "@/components/layout/v2";
import { RefreshCw, Plus, Check, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogFooter,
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

export const Route = createFileRoute("/app/trocas")({
  component: TrocasPage,
});

type Troca = {
  id: string;
  tipo: "troca" | "devolucao";
  motivo: string;
  status: "pendente" | "aprovada" | "rejeitada" | "concluida";
  observacoes: string | null;
  created_at: string;
  cliente_id: string | null;
  venda_id: string | null;
  clientes: { nome: string | null } | null;
};

const STATUS_OPTIONS = ["pendente", "aprovada", "rejeitada", "concluida"] as const;
type Status = (typeof STATUS_OPTIONS)[number];
const STATUS_LABEL: Record<Status, string> = {
  pendente: "Pendente",
  aprovada: "Aprovada",
  rejeitada: "Rejeitada",
  concluida: "Concluída",
};
const STATUS_CLASS: Record<Status, string> = {
  pendente: "bg-amber-100 text-amber-700",
  aprovada: "bg-green-100 text-green-700",
  rejeitada: "bg-rose-100 text-rose-700",
  concluida: "bg-blue-100 text-blue-700",
};

function TrocasPage() {
  const { tenantId } = useTenant();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [filtro, setFiltro] = useState<Status>("pendente");
  const [open, setOpen] = useState(false);
  const [devolucaoAlvo, setDevolucaoAlvo] = useState<Troca | null>(null);

  const trocas = useQuery({
    queryKey: ["trocas", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from("trocas")
        .select(
          "id, tipo, motivo, status, observacoes, created_at, cliente_id, venda_id, clientes(nome)",
        )
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Troca[];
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

  const aprovar = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("trocas")
        .update({ status: "aprovada", aprovada_por: user?.id ?? null })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Troca aprovada");
      qc.invalidateQueries({ queryKey: ["trocas", tenantId] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Erro"),
  });

  const rejeitar = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("trocas").update({ status: "rejeitada" }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.info("Troca rejeitada");
      qc.invalidateQueries({ queryKey: ["trocas", tenantId] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Erro"),
  });

  const concluir = useMutation({
    mutationFn: async (payload: {
      id: string;
      itens?: { variante_id: string; quantidade: number; preco_unitario: number }[];
    }) => {
      const { id, itens: itensSelecionados } = payload;
      // 1. Busca a troca com dados da venda original
      const { data: troca, error: errTroca } = await supabase
        .from("trocas")
        .select("id, tipo, venda_id, cliente_id")
        .eq("id", id)
        .single();
      if (errTroca || !troca) throw new Error("Troca não encontrada");

      // 1.5 Camada FISCAL (só roda se módulo fiscal estiver ativo)
      const fiscalInfo: { skipped: boolean; status?: string; motivo?: string } = { skipped: true };
      if (troca.venda_id && tenantId) {
        const { data: cfg } = await supabase
          .from("configuracoes_fiscais")
          .select("ativo")
          .eq("tenant_id", tenantId)
          .maybeSingle();

        if (cfg?.ativo) {
          // Busca nota original autorizada vinculada à venda
          const { data: notaOriginal } = await supabase
            .from("notas_fiscais")
            .select("id, chave_acesso, data_emissao, status")
            .eq("venda_id", troca.venda_id)
            .eq("status", "autorizada")
            .in("tipo", ["nfce", "nfe"])
            .order("data_emissao", { ascending: false })
            .limit(1)
            .maybeSingle();

          if (notaOriginal && notaOriginal.data_emissao) {
            const horas = (Date.now() - new Date(notaOriginal.data_emissao).getTime()) / 36e5;
            fiscalInfo.skipped = false;

            if (horas <= 24) {
              // Dentro de 24h: cancelamento direto na SEFAZ
              const { data: cancRes, error: cancErr } = await supabase.functions.invoke(
                "cancelar-nfce",
                {
                  body: {
                    nota_id: notaOriginal.id,
                    justificativa: `Cancelamento por ${troca.tipo} solicitada pelo cliente`,
                  },
                },
              );
              if (cancErr) throw new Error(`Falha ao cancelar NF: ${cancErr.message}`);
              fiscalInfo.status = (cancRes as any)?.status;
              fiscalInfo.motivo = (cancRes as any)?.motivo;
              if (fiscalInfo.status !== "cancelada") {
                throw new Error(
                  `Cancelamento fiscal não autorizado: ${fiscalInfo.motivo ?? fiscalInfo.status ?? "erro"}`,
                );
              }
            } else {
              // Após 24h: emite NF-e de devolução referenciando a original
              const { data: emRes, error: emErr } = await supabase.functions.invoke("emitir-nfce", {
                body: {
                  venda_id: troca.venda_id,
                  tipo: "nfe_devolucao",
                  nota_referenciada_id: notaOriginal.id,
                },
              });
              if (emErr) throw new Error(`Falha ao emitir NF de devolução: ${emErr.message}`);
              fiscalInfo.status = (emRes as any)?.status;
              fiscalInfo.motivo = (emRes as any)?.motivo;
              if (fiscalInfo.status !== "autorizada" && fiscalInfo.status !== "processando") {
                throw new Error(
                  `NF de devolução rejeitada: ${fiscalInfo.motivo ?? fiscalInfo.status ?? "erro"}`,
                );
              }
            }
          }
        }
      }

      // 2. Devolução transacional e idempotente via RPC.
      //    Passa APENAS os itens/quantidades que o operador selecionou.
      if (troca.tipo === "devolucao" && troca.venda_id) {
        const _itens = itensSelecionados ?? [];
        if (_itens.length === 0) {
          throw new Error("Selecione ao menos um item para devolução");
        }
        const { error: rpcErr } = await supabase.rpc(
          "processar_devolucao" as never,
          { _troca_id: id, _itens } as never,
        );
        if (rpcErr) throw new Error(rpcErr.message);
        return fiscalInfo;
      }

      // Sem itens de venda vinculados: apenas marca a troca como concluída.
      const { error } = await supabase.from("trocas").update({ status: "concluida" }).eq("id", id);
      if (error) throw error;

      return fiscalInfo;
    },
    onSuccess: (fiscalInfo) => {
      if (fiscalInfo?.skipped) {
        toast.success("Troca concluída — estoque e crédito atualizados");
      } else if (fiscalInfo?.status === "cancelada") {
        toast.success("Troca concluída — NF original cancelada na SEFAZ");
      } else if (fiscalInfo?.status === "autorizada") {
        toast.success("Troca concluída — NF de devolução autorizada");
      } else if (fiscalInfo?.status === "processando") {
        toast.info("Troca concluída — NF de devolução em processamento na SEFAZ");
      } else {
        toast.success("Troca concluída");
      }
      setDevolucaoAlvo(null);
      qc.invalidateQueries({ queryKey: ["trocas", tenantId] });
      qc.invalidateQueries({ queryKey: ["kpi-card"] });
      qc.invalidateQueries({ queryKey: ["estoque-classificacao"] });
      qc.invalidateQueries({ queryKey: ["notas-fiscais"] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Erro ao concluir troca"),
  });

  function handleConcluir(t: Troca) {
    if (t.tipo === "devolucao" && t.venda_id) {
      setDevolucaoAlvo(t);
      return;
    }
    concluir.mutate({ id: t.id });
  }

  const filtradas = (trocas.data ?? []).filter((t) => t.status === filtro);

  const todas = trocas.data ?? [];
  const PILL_TONE: Record<Status, PillTone> = {
    pendente: "amber",
    aprovada: "green",
    rejeitada: "red",
    concluida: "blue",
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Trocas e devoluções"
        sub="Devolveu? Trocou? O estoque e o dinheiro acertam sozinhos."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#1A56DB] hover:bg-[#1A44B4]">Nova troca</Button>
            </DialogTrigger>
            <NovaTrocaDialog
              tenantId={tenantId}
              clientes={clientes.data ?? []}
              onSuccess={() => {
                setOpen(false);
                qc.invalidateQueries({ queryKey: ["trocas", tenantId] });
              }}
            />
          </Dialog>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)] gap-5 items-start">
        <V2Card title="Trocas e devoluções" right={`${todas.length} no total`} className="min-w-0">
          <div className="flex gap-2 overflow-x-auto pb-3">
            {STATUS_OPTIONS.map((st) => (
              <button
                key={st}
                onClick={() => setFiltro(st)}
                className={cn(
                  "shrink-0 h-8 px-3.5 rounded-full border text-[13px] font-semibold",
                  filtro === st
                    ? "bg-[#101828] text-white border-[#101828]"
                    : "bg-white text-[#344054] border-[#E4E7EC] hover:border-[#D0D5DD]",
                )}
              >
                {STATUS_LABEL[st]} ({todas.filter((t) => t.status === st).length})
              </button>
            ))}
          </div>
          {trocas.isLoading ? (
            <p className="py-8 text-center text-sm text-[#667085]">Carregando...</p>
          ) : (
            <GridTable
              cols={[
                ["Venda", "70px"],
                ["Cliente", "1.1fr"],
                ["Motivo", "1.4fr"],
                ["Tipo", "100px"],
                ["Situação", "100px"],
                ["", "190px"],
              ]}
              empty={`Nenhuma troca ${STATUS_LABEL[filtro].toLowerCase()}.`}
              rows={filtradas.map((t) => ({
                key: t.id,
                cells: [
                  <span className="tabular-nums text-[#475467]">
                    {t.venda_id ? t.venda_id.slice(0, 6) : "—"}
                  </span>,
                  <span className="font-semibold">{t.clientes?.nome ?? "Cliente"}</span>,
                  <span className="text-[#475467]" title={t.motivo ?? ""}>
                    {t.motivo || "—"}
                  </span>,
                  <Pill tone={t.tipo === "troca" ? "blue" : "violet"}>
                    {t.tipo === "troca" ? "Troca" : "Devolução"}
                  </Pill>,
                  <Pill tone={PILL_TONE[t.status]}>{STATUS_LABEL[t.status]}</Pill>,
                  <div className="flex justify-end gap-3 text-sm font-semibold">
                    {t.status === "pendente" && (
                      <>
                        <button
                          className="text-red-600 hover:underline"
                          onClick={() => rejeitar.mutate(t.id)}
                        >
                          Rejeitar
                        </button>
                        <button
                          className="text-[#1A56DB] hover:underline"
                          onClick={() => aprovar.mutate(t.id)}
                        >
                          Aprovar
                        </button>
                      </>
                    )}
                    {t.status === "aprovada" && (
                      <button
                        className="text-[#1A56DB] hover:underline"
                        onClick={() => handleConcluir(t)}
                      >
                        Concluir
                      </button>
                    )}
                  </div>,
                ],
              }))}
            />
          )}
        </V2Card>

        <V2Card title="Como funciona">
          <ol className="space-y-3 text-sm text-[#475467]">
            <li>
              <b className="text-[#101828]">1. Registre</b> a troca ou devolução pelo botão “Nova
              troca”, com a cliente e o motivo.
            </li>
            <li>
              <b className="text-[#101828]">2. Aprove</b> (gerente ou dona). Rejeitar encerra o
              pedido sem mexer em nada.
            </li>
            <li>
              <b className="text-[#101828]">3. Conclua</b> escolhendo as peças devolvidas. A peça
              volta ao estoque sozinha e o valor vira crédito na loja ou estorno.
            </li>
          </ol>
          <p className="mt-4 rounded-lg bg-[#EEF3FF] text-[#1A44B4] text-[13px] px-3 py-2.5">
            Se a venda tiver nota fiscal, a nota é cancelada ou a devolução é emitida
            automaticamente.
          </p>
        </V2Card>
      </div>

      {devolucaoAlvo && (
        <SelecionarItensDevolucaoDialog
          troca={devolucaoAlvo}
          onCancel={() => setDevolucaoAlvo(null)}
          onConfirm={(itens) => concluir.mutate({ id: devolucaoAlvo.id, itens })}
          pending={concluir.isPending}
        />
      )}
    </div>
  );
}

type ItemVendaRow = {
  variante_id: string;
  quantidade: number;
  preco_unitario: number;
  produto_id: string | null;
  produtos: { nome: string | null } | null;
  produto_variantes: { nome: string | null } | null;
};

function SelecionarItensDevolucaoDialog({
  troca,
  onCancel,
  onConfirm,
  pending,
}: {
  troca: Troca;
  onCancel: () => void;
  onConfirm: (itens: { variante_id: string; quantidade: number; preco_unitario: number }[]) => void;
  pending: boolean;
}) {
  const [quantidades, setQuantidades] = useState<Record<string, number>>({});

  const itens = useQuery({
    queryKey: ["itens-venda-devolucao", troca.venda_id],
    queryFn: async () => {
      if (!troca.venda_id) return [];
      const { data, error } = await supabase
        .from("itens_venda")
        .select(
          "variante_id, quantidade, preco_unitario, produto_id, produtos(nome), produto_variantes(nome)",
        )
        .eq("venda_id", troca.venda_id);
      if (error) throw error;
      return (data ?? []) as unknown as ItemVendaRow[];
    },
    enabled: !!troca.venda_id,
  });

  useEffect(() => {
    if (itens.data && Object.keys(quantidades).length === 0) {
      const init: Record<string, number> = {};
      for (const i of itens.data) if (i.variante_id) init[i.variante_id] = i.quantidade;
      setQuantidades(init);
    }
  }, [itens.data, quantidades]);

  function confirmar() {
    const selecionados = (itens.data ?? [])
      .filter((i) => i.variante_id)
      .map((i) => ({
        variante_id: i.variante_id,
        quantidade: Math.max(0, Math.min(i.quantidade, quantidades[i.variante_id] ?? 0)),
        preco_unitario: i.preco_unitario,
      }))
      .filter((i) => i.quantidade > 0);
    if (selecionados.length === 0) {
      toast.error("Informe a quantidade a devolver em ao menos um item");
      return;
    }
    onConfirm(selecionados);
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-black text-2xl">Itens da devolução</DialogTitle>
        </DialogHeader>
        <div className="space-y-2 pt-2 max-h-[60vh] overflow-y-auto">
          {itens.isLoading ? (
            <p className="text-slate-400 font-bold">Carregando itens...</p>
          ) : (itens.data ?? []).length === 0 ? (
            <p className="text-slate-500 font-bold">Nenhum item na venda original.</p>
          ) : (
            (itens.data ?? []).map((i) => {
              const nome = i.produtos?.nome ?? i.produto_variantes?.nome ?? "Produto";
              const varianteNome = i.produto_variantes?.nome;
              const label =
                varianteNome && varianteNome !== nome ? `${nome} · ${varianteNome}` : nome;
              const disabled = !i.variante_id;
              return (
                <div
                  key={i.variante_id ?? Math.random().toString(36)}
                  className="flex items-center gap-3 border rounded-xl p-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-black truncate">{label}</div>
                    <div className="text-xs font-bold text-slate-500">
                      Vendido: {i.quantidade} · R$ {(i.preco_unitario / 100).toFixed(2)}
                    </div>
                  </div>
                  <div className="shrink-0 flex items-center gap-2">
                    <Label className="text-xs font-bold text-slate-500">Devolver</Label>
                    <Input
                      type="number"
                      min={0}
                      max={i.quantidade}
                      disabled={disabled}
                      value={disabled ? 0 : (quantidades[i.variante_id] ?? 0)}
                      onChange={(e) => {
                        const v = Math.max(0, Math.min(i.quantidade, Number(e.target.value) || 0));
                        setQuantidades((q) => ({ ...q, [i.variante_id]: v }));
                      }}
                      className="w-20 text-center font-black"
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel} disabled={pending}>
            Cancelar
          </Button>
          <Button onClick={confirmar} disabled={pending} className="font-black">
            {pending ? "Processando..." : "Confirmar devolução"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function NovaTrocaDialog({
  tenantId,
  clientes,
  onSuccess,
}: {
  tenantId: string | undefined;
  clientes: { id: string; nome: string | null }[];
  onSuccess: () => void;
}) {
  const [clienteId, setClienteId] = useState("");
  const [vendaId, setVendaId] = useState<string>("");
  const [tipo, setTipo] = useState<"troca" | "devolucao">("troca");
  const [motivo, setMotivo] = useState("");
  const [saving, setSaving] = useState(false);

  const vendasCliente = useQuery({
    queryKey: ["vendas-cliente", tenantId, clienteId],
    queryFn: async () => {
      if (!tenantId || !clienteId) return [];
      const { data } = await supabase
        .from("vendas")
        .select("id, total, created_at")
        .eq("tenant_id", tenantId)
        .eq("cliente_id", clienteId)
        .neq("status", "cancelada")
        .order("created_at", { ascending: false })
        .limit(20);
      return data ?? [];
    },
    enabled: !!tenantId && !!clienteId,
  });

  async function salvar() {
    if (!tenantId || !clienteId || !motivo.trim()) {
      toast.error("Preencha cliente e motivo");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("trocas").insert({
      tenant_id: tenantId,
      cliente_id: clienteId,
      venda_id: vendaId || null,
      tipo,
      motivo: motivo.trim(),
      status: "pendente",
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Solicitação registrada");
    setClienteId("");
    setVendaId("");
    setTipo("troca");
    setMotivo("");
    onSuccess();
  }

  return (
    <DialogContent className="max-w-lg">
      <DialogHeader>
        <DialogTitle className="font-black text-2xl">Nova troca / devolução</DialogTitle>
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
        {clienteId && (vendasCliente.data?.length ?? 0) > 0 && (
          <div>
            <Label className="font-bold">Venda original (opcional)</Label>
            <Select value={vendaId} onValueChange={setVendaId}>
              <SelectTrigger>
                <SelectValue placeholder="Sem venda vinculada" />
              </SelectTrigger>
              <SelectContent>
                {vendasCliente.data!.map((v: any) => (
                  <SelectItem key={v.id} value={v.id}>
                    {new Date(v.created_at).toLocaleDateString("pt-BR")} · R${" "}
                    {(v.total / 100).toFixed(2)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <div>
          <Label className="font-bold">Tipo</Label>
          <Select value={tipo} onValueChange={(v) => setTipo(v as "troca" | "devolucao")}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="troca">Troca</SelectItem>
              <SelectItem value="devolucao">Devolução</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="font-bold">Motivo</Label>
          <Textarea
            value={motivo}
            onChange={(e) => setMotivo(e.target.value.slice(0, 1000))}
            placeholder="Descreva o motivo da troca ou devolução"
            maxLength={1000}
          />
        </div>
        <Button onClick={salvar} disabled={saving} className="w-full font-black rounded-full">
          {saving ? "Salvando..." : "Registrar solicitação"}
        </Button>
      </div>
    </DialogContent>
  );
}
