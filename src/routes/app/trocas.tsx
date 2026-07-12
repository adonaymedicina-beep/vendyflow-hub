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
import { useState } from "react";
import { RefreshCw, Plus, Check, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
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
    mutationFn: async (id: string) => {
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

      // 2. Se há venda vinculada e é devolução, restaura estoque dos itens
      if (troca.venda_id && troca.tipo === "devolucao") {
        const { data: itens } = await supabase
          .from("itens_venda")
          .select("variante_id, quantidade")
          .eq("venda_id", troca.venda_id);

        if (itens && itens.length > 0) {
          for (const item of itens) {
            if (item.variante_id) {
              await supabase
                .rpc("increment_estoque" as any, {
                  p_variante_id: item.variante_id,
                  p_quantidade: item.quantidade,
                })
                .maybeSingle();
              // Fallback direto caso o RPC não exista ainda:
              const { data: variante } = await supabase
                .from("produto_variantes")
                .select("estoque")
                .eq("id", item.variante_id)
                .single();
              if (variante) {
                await supabase
                  .from("produto_variantes")
                  .update({ estoque: (variante.estoque ?? 0) + item.quantidade })
                  .eq("id", item.variante_id);
              }
            }
          }
        }
      }

      // 3. Se há cliente vinculado e há venda, gera crédito de carteira
      if (troca.cliente_id && troca.venda_id) {
        const { data: venda } = await supabase
          .from("vendas")
          .select("total")
          .eq("id", troca.venda_id)
          .eq("tenant_id", tenantId!)
          .neq("status", "cancelada")
          .single();

        if (venda && venda.total > 0) {
          // Upsert no saldo de crédito do cliente
          const { data: credito } = await supabase
            .from("credito_cliente")
            .select("saldo")
            .eq("cliente_id", troca.cliente_id)
            .eq("tenant_id", tenantId!)
            .maybeSingle();

          if (credito) {
            await supabase
              .from("credito_cliente")
              .update({ saldo: (credito.saldo ?? 0) + venda.total })
              .eq("cliente_id", troca.cliente_id)
              .eq("tenant_id", tenantId!);
          } else {
            await supabase
              .from("credito_cliente")
              .insert({ tenant_id: tenantId!, cliente_id: troca.cliente_id, saldo: venda.total });
          }

          await supabase.from("credito_movimentos").insert({
            tenant_id: tenantId!,
            cliente_id: troca.cliente_id,
            tipo: "entrada",
            valor: venda.total,
            motivo: `Crédito por ${troca.tipo} - Venda #${troca.venda_id.slice(0, 8)}`,
          });
        }
      }

      // 4. Atualiza status da troca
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
      qc.invalidateQueries({ queryKey: ["trocas", tenantId] });
      qc.invalidateQueries({ queryKey: ["kpi-card"] });
      qc.invalidateQueries({ queryKey: ["estoque-classificacao"] });
      qc.invalidateQueries({ queryKey: ["notas-fiscais"] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Erro ao concluir troca"),
  });

  const filtradas = (trocas.data ?? []).filter((t) => t.status === filtro);

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-slate-900">Trocas & Devoluções</h1>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="rounded-full font-black">
              <Plus className="w-4 h-4 mr-1" /> Nova solicitação
            </Button>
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
      </div>

      <Tabs value={filtro} onValueChange={(v) => setFiltro(v as Status)}>
        <TabsList className="bg-white border rounded-full">
          {STATUS_OPTIONS.map((s) => (
            <TabsTrigger key={s} value={s} className="rounded-full font-black">
              {STATUS_LABEL[s]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {trocas.isLoading ? (
        <p className="text-slate-400 font-bold">Carregando...</p>
      ) : filtradas.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-dashed text-center">
          <RefreshCw className="w-12 h-12 mx-auto text-slate-300 mb-2" />
          <p className="font-black text-slate-500">
            Nenhuma troca {STATUS_LABEL[filtro].toLowerCase()}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtradas.map((t) => (
            <div
              key={t.id}
              className="bg-white p-4 rounded-2xl border flex items-center justify-between gap-4"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-black truncate">{t.clientes?.nome ?? "Cliente"}</span>
                  <Badge variant="outline" className="font-bold text-xs">
                    {t.tipo === "troca" ? "Troca" : "Devolução"}
                  </Badge>
                </div>
                <div className="text-xs font-bold text-slate-500 mt-1 line-clamp-2">{t.motivo}</div>
                <div className="text-[10px] font-bold text-slate-400 mt-1">
                  {new Date(t.created_at).toLocaleString("pt-BR")}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge className={`${STATUS_CLASS[t.status]} font-black`}>
                  {STATUS_LABEL[t.status]}
                </Badge>
                {t.status === "pendente" && (
                  <>
                    <Button size="sm" variant="outline" onClick={() => rejeitar.mutate(t.id)}>
                      <X className="w-4 h-4" />
                    </Button>
                    <Button size="sm" onClick={() => aprovar.mutate(t.id)}>
                      <Check className="w-4 h-4 mr-1" /> Aprovar
                    </Button>
                  </>
                )}
                {t.status === "aprovada" && (
                  <Button size="sm" onClick={() => concluir.mutate(t.id)}>
                    Concluir
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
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
