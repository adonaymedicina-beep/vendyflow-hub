/**
 * VENDY360 — Tela de Compras / Entrada de Mercadoria
 * Arquivo: src/routes/app/compras.tsx
 *
 * Lista compras registradas + formulário de nova compra que insere
 * `compras` + `compras_itens` e chama a RPC `fn_registrar_entrada_compra`
 * para efetivar a entrada de estoque e atualização de custo.
 *
 * Design system oficial: @tabler/icons-react (outline), font-semibold máx,
 * mínimo text-xs, sem shadows. Cor primária de referência: #1A56DB.
 */

import * as React from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  IconPlus,
  IconTruckDelivery,
  IconTrash,
  IconSearch,
  IconFileInvoice,
  IconFileOff,
  IconUserPlus,
  IconLoader2,
} from "@tabler/icons-react";
import { toast } from "sonner";

import { toDateISO } from "@/lib/format";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";

import { GridTable, Pill, V2Card } from "@/components/layout/v2";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export const Route = createFileRoute("/app/compras")({
  component: ComprasPage,
});

// ---------- helpers ----------
const brl = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const parseBrlToCents = (raw: string): number => {
  const clean = raw
    .replace(/[^\d,.-]/g, "")
    .replace(/\./g, "")
    .replace(",", ".");
  const n = Number(clean);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
};

interface Fornecedor {
  id: string;
  nome: string;
  documento: string | null;
  telefone: string | null;
}

interface CompraItemDraft {
  variante_id: string;
  produto_id: string;
  label: string;
  quantidade: number;
  custo_unitario_cents: number;
}

interface VarianteBusca {
  id: string;
  nome: string | null;
  cor: string | null;
  tamanho: string | null;
  produto_id: string;
  produto_nome: string;
  produto_sku: string | null;
}

// ---------- página ----------
function ComprasPage() {
  const { tenant } = useTenant();
  const tenantId = tenant?.id;
  const [dialogOpen, setDialogOpen] = React.useState(false);

  const { data: compras = [], isLoading } = useQuery({
    queryKey: ["compras", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("compras")
        .select(
          "id, numero, data_compra, valor_total_cents, possui_documento_fiscal, numero_nota_fiscal, processada, status, previsao_chegada, fornecedor:fornecedores(nome), compras_itens(quantidade, quantidade_recebida)",
        )
        .eq("tenant_id", tenantId!)
        .order("data_compra", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });

  const [receberId, setReceberId] = React.useState<string | null>(null);

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1>Compras</h1>
          <p className="text-sm text-[#475467]">
            Peça ao fornecedor, receba e já deixe o estoque e o custo certos.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link to="/app/estoque-inteligente">Sugerir pedido</Link>
          </Button>
          <Button
            onClick={() => setDialogOpen(true)}
            className="bg-[#1A56DB] hover:bg-[#1A44B4] text-white font-semibold"
          >
            <IconPlus className="w-4 h-4 mr-1" stroke={1.5} />
            Novo pedido
          </Button>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr] items-start">
        <V2Card title="Pedidos de compra" right={`${compras.length} no total`}>
          {isLoading ? (
            <div className="p-6 flex items-center justify-center text-[#667085] text-sm">
              <IconLoader2 className="w-4 h-4 mr-2 animate-spin" stroke={1.5} />
              Carregando compras…
            </div>
          ) : (
            <GridTable
              cols={[
                ["Nº", "60px"],
                ["Fornecedor", "1.2fr"],
                ["Itens", "1fr"],
                ["Valor", "110px"],
                ["Situação", "120px"],
              ]}
              empty="Nenhuma compra registrada. Comece registrando a primeira entrada de mercadoria."
              rows={compras.map((c: any) => {
                const pecas = (c.compras_itens ?? []).reduce(
                  (a: number, i: any) => a + (i.quantidade || 0),
                  0,
                );
                const aReceber =
                  !c.processada && (c.status === "a_caminho" || c.status === "parcial");
                return {
                  key: c.id,
                  cells: [
                    <span className="tabular-nums">{String(c.numero ?? "").padStart(4, "0")}</span>,
                    <span className="font-semibold text-[#101828]">
                      {c.fornecedor?.nome ?? "—"}
                    </span>,
                    <span className="text-[#475467]">{pecas} peças</span>,
                    <span className="font-semibold">{brl(c.valor_total_cents ?? 0)}</span>,
                    c.processada ? (
                      <Pill tone="green">Recebido</Pill>
                    ) : aReceber ? (
                      <div className="flex flex-col items-start gap-1">
                        <Pill tone={c.status === "parcial" ? "violet" : "blue"}>
                          {c.status === "parcial" ? "Parcial" : "A caminho"}
                        </Pill>
                        <button
                          type="button"
                          className="text-[12px] font-medium text-[#1A56DB] hover:underline"
                          onClick={() => setReceberId(c.id)}
                        >
                          Receber
                        </button>
                      </div>
                    ) : (
                      <Pill tone="amber">Pendente</Pill>
                    ),
                  ],
                };
              })}
            />
          )}
        </V2Card>
        <ReceberPedidoPanel
          compra={compras.find((c: any) => c.id === receberId) ?? null}
          onNovo={() => setDialogOpen(true)}
          onClose={() => setReceberId(null)}
        />
      </div>

      {dialogOpen && (
        <NovaCompraDialog open={dialogOpen} onOpenChange={setDialogOpen} tenantId={tenantId} />
      )}
    </div>
  );
}

function EmptyState({ onNew }: { onNew: () => void }) {
  return (
    <div className="p-14 flex flex-col items-center text-center gap-3">
      <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center">
        <IconTruckDelivery className="w-6 h-6 text-slate-400" stroke={1.5} />
      </div>
      <div>
        <div className="font-semibold text-slate-800">Nenhuma compra registrada</div>
        <div className="text-xs text-slate-500 mt-1">
          Comece registrando a primeira entrada de mercadoria do fornecedor.
        </div>
      </div>
      <Button
        onClick={onNew}
        className="bg-[#1A56DB] hover:bg-[#4335d1] text-white font-semibold mt-2"
      >
        <IconPlus className="w-4 h-4 mr-1" stroke={1.5} />
        Nova Compra
      </Button>
    </div>
  );
}

// ---------- Painel receber pedido (total ou parcial) ----------
function ReceberPedidoPanel({
  compra,
  onNovo,
  onClose,
}: {
  compra: any | null;
  onNovo: () => void;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const compraId: string | null = compra?.id ?? null;
  const [qtds, setQtds] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  const { data: itensData } = useQuery({
    queryKey: ["compra-itens-receber", compraId],
    enabled: !!compraId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("compras_itens")
        .select(
          "id, quantidade, quantidade_recebida, produto_variantes(nome, cor, tamanho, produtos(nome))",
        )
        .eq("compra_id", compraId!);
      if (error) throw error;
      return (data as any[]) ?? [];
    },
  });
  // referência estável: um default `= []` novo a cada render reativaria o efeito em loop
  const itens = React.useMemo(() => (itensData ?? []) as any[], [itensData]);
  React.useEffect(() => {
    const init: Record<string, string> = {};
    (itens as any[]).forEach((i) => (init[i.id] = String(i.quantidade - i.quantidade_recebida)));
    setQtds(init);
  }, [itens]);

  const total = itens.reduce((a, i) => a + i.quantidade, 0);
  const chegou = itens.reduce(
    (a, i) =>
      a +
      i.quantidade_recebida +
      Math.min(
        i.quantidade - i.quantidade_recebida,
        Math.max(0, parseInt(qtds[i.id] || "0", 10) || 0),
      ),
    0,
  );

  const confirmar = async () => {
    if (!compraId) return;
    setSaving(true);
    const payload = (itens as any[]).map((i) => ({
      item_id: i.id,
      quantidade: Math.max(0, parseInt(qtds[i.id] || "0", 10) || 0),
    }));
    const { data, error } = await supabase.rpc("receber_compra" as any, {
      p_compra_id: compraId,
      p_itens: payload,
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(
      (data as any)?.status === "parcial"
        ? "Recebimento parcial registrado. O restante continua a caminho."
        : "Mercadoria recebida e estoque atualizado.",
    );
    qc.invalidateQueries({ queryKey: ["compras"] });
    qc.invalidateQueries({ queryKey: ["produtos"] });
    onClose();
  };

  if (!compra) {
    return (
      <V2Card title="Receber mercadoria">
        <div className="space-y-3 text-sm text-[#475467]">
          <p>
            Escolha um pedido “A caminho” na lista e clique em <b>Receber</b> para conferir o que
            chegou.
          </p>
          <div className="rounded-lg bg-[#EEF3FF] px-3 py-2 text-[#1A44B4]">
            Ao confirmar, o estoque sobe, o custo médio é recalculado e as etiquetas ficam prontas
            para imprimir.
          </div>
          <Button
            onClick={onNovo}
            className="w-full bg-[#1A56DB] hover:bg-[#1A44B4] text-white font-semibold"
          >
            Nova compra
          </Button>
        </div>
      </V2Card>
    );
  }

  return (
    <V2Card title={`Receber o pedido ${String(compra.numero ?? "").padStart(4, "0")}`}>
      <div className="space-y-3 text-sm">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-[#667085]">
            Nota fiscal do fornecedor
          </div>
          <div className="text-[#101828]">
            {compra.possui_documento_fiscal
              ? `NF${compra.numero_nota_fiscal ? ` ${compra.numero_nota_fiscal}` : ""} · ${new Date(compra.data_compra + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}`
              : "Sem nota fiscal"}
          </div>
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-[#667085]">Chegou</div>
          <div className="text-[#101828]">
            {chegou} de {total} peças
          </div>
        </div>
        <div className="max-h-56 space-y-2 overflow-y-auto">
          {itens.map((i) => {
            const v = i.produto_variantes;
            const falta = i.quantidade - i.quantidade_recebida;
            return (
              <div
                key={i.id}
                className="flex items-center justify-between gap-3 border-b border-[#EAECF0] pb-2"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">
                    {v?.produtos?.nome ?? v?.nome ?? "Peça"}
                  </div>
                  <div className="text-xs text-[#667085]">
                    {[v?.cor, v?.tamanho].filter(Boolean).join(" · ")} · pedido {i.quantidade}, já
                    recebido {i.quantidade_recebida}
                  </div>
                </div>
                {falta > 0 ? (
                  <input
                    type="number"
                    min={0}
                    max={falta}
                    aria-label="Quantidade que chegou"
                    value={qtds[i.id] ?? ""}
                    onChange={(e) => setQtds({ ...qtds, [i.id]: e.target.value })}
                    className="h-9 w-16 rounded border border-[#D0D5DD] px-2 text-center"
                  />
                ) : (
                  <span className="text-xs text-[#067647]">completo</span>
                )}
              </div>
            );
          })}
        </div>
        <div className="rounded-lg bg-[#EEF3FF] px-3 py-2 text-[#1A44B4]">
          Ao confirmar, o estoque sobe, o custo médio é recalculado e as etiquetas ficam prontas
          para imprimir.
        </div>
        <Button
          disabled={saving || chegou === 0}
          onClick={confirmar}
          className="w-full bg-[#1A56DB] hover:bg-[#1A44B4] text-white font-semibold"
        >
          {saving ? "Confirmando..." : "Confirmar recebimento"}
        </Button>
        <button
          type="button"
          onClick={onClose}
          className="w-full text-center text-xs font-medium text-[#667085] hover:underline"
        >
          Fechar sem receber
        </button>
      </div>
    </V2Card>
  );
}

// ---------- Dialog nova compra ----------
function NovaCompraDialog({
  open,
  onOpenChange,
  tenantId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  tenantId: string | undefined;
}) {
  const qc = useQueryClient();
  const { data: lojas = [] } = useQuery({
    queryKey: ["compras-lojas", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lojas")
        .select("id, nome")
        .eq("tenant_id", tenantId!)
        .order("nome");
      if (error) throw error;
      return data ?? [];
    },
  });

  const [fornecedorId, setFornecedorId] = React.useState<string | null>(null);
  const [lojaId, setLojaId] = React.useState<string>("");
  const [dataCompra, setDataCompra] = React.useState<string>(toDateISO());
  const [possuiNF, setPossuiNF] = React.useState(false);
  const [numeroNF, setNumeroNF] = React.useState("");
  const [chaveAcesso, setChaveAcesso] = React.useState("");
  const [observacoes, setObservacoes] = React.useState("");
  const [aCaminho, setACaminho] = React.useState(false);
  const [previsao, setPrevisao] = React.useState("");
  const [itens, setItens] = React.useState<CompraItemDraft[]>([]);

  const total = itens.reduce((s, i) => s + i.quantidade * i.custo_unitario_cents, 0);

  const salvar = useMutation({
    mutationFn: async () => {
      if (!tenantId) throw new Error("tenant não carregado");
      if (!fornecedorId) throw new Error("Selecione um fornecedor");
      if (!lojaId) throw new Error("Selecione a loja de destino");
      if (itens.length === 0) throw new Error("Adicione ao menos 1 item");

      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { data: compra, error: e1 } = await supabase
        .from("compras")
        .insert({
          tenant_id: tenantId,
          fornecedor_id: fornecedorId,
          loja_id: lojaId,
          data_compra: dataCompra,
          possui_documento_fiscal: possuiNF,
          numero_nota_fiscal: possuiNF ? numeroNF || null : null,
          chave_acesso_nota: possuiNF ? chaveAcesso || null : null,
          xml_url: null,
          valor_total_cents: total,
          observacoes: observacoes || null,
          usuario_id: user?.id ?? null,
          status: aCaminho ? "a_caminho" : "recebida",
          previsao_chegada: aCaminho && previsao ? previsao : null,
        } as any)
        .select("id")
        .single();
      if (e1) throw e1;

      const { error: e2 } = await supabase.from("compras_itens").insert(
        itens.map((it) => ({
          compra_id: compra.id,
          tenant_id: tenantId,
          variante_id: it.variante_id,
          quantidade: it.quantidade,
          custo_unitario_cents: it.custo_unitario_cents,
        })),
      );
      if (e2) throw e2;

      if (aCaminho) return null;
      const { data: rpcData, error: e3 } = await supabase.rpc("fn_registrar_entrada_compra", {
        p_compra_id: compra.id,
      });
      if (e3) throw e3;
      return rpcData;
    },
    onSuccess: () => {
      toast.success(
        aCaminho ? "Pedido registrado como a caminho." : "Compra registrada e estoque atualizado.",
      );
      qc.invalidateQueries({ queryKey: ["compras"] });
      qc.invalidateQueries({ queryKey: ["produtos"] });
      onOpenChange(false);
    },
    onError: (err: any) => {
      toast.error(err?.message ?? "Falha ao registrar compra");
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-semibold text-lg">Nova Compra</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          <FornecedorSelector tenantId={tenantId} value={fornecedorId} onChange={setFornecedorId} />

          <div className="flex flex-wrap items-center gap-4 rounded-lg border border-[#E4E7EC] px-3 py-2 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={aCaminho}
                onChange={(e) => setACaminho(e.target.checked)}
              />
              Mercadoria ainda a caminho (não dar entrada no estoque agora)
            </label>
            {aCaminho && (
              <label className="flex items-center gap-2">
                Chega em
                <input
                  type="date"
                  value={previsao}
                  onChange={(e) => setPrevisao(e.target.value)}
                  className="rounded border border-[#D0D5DD] px-2 py-1"
                />
              </label>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-semibold">Loja de destino</Label>
              <Select value={lojaId} onValueChange={setLojaId}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Selecione a loja" />
                </SelectTrigger>
                <SelectContent>
                  {lojas.map((l: any) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs font-semibold">Data da compra</Label>
              <Input
                type="date"
                value={dataCompra}
                onChange={(e) => setDataCompra(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-sm">
                  Esta compra possui nota fiscal do fornecedor?
                </div>
                <div className="text-xs text-slate-500">
                  Compras sem documento fiscal são registradas normalmente para controle interno.
                </div>
              </div>
              <Switch checked={possuiNF} onCheckedChange={setPossuiNF} />
            </div>

            {possuiNF && (
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <Label className="text-xs font-semibold">Número da NF</Label>
                  <Input
                    value={numeroNF}
                    onChange={(e) => setNumeroNF(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold">Chave de acesso (opcional)</Label>
                  <Input
                    value={chaveAcesso}
                    onChange={(e) => setChaveAcesso(e.target.value)}
                    className="mt-1"
                  />
                </div>
              </div>
            )}
          </div>

          <ItensSection tenantId={tenantId} itens={itens} setItens={setItens} total={total} />

          <div>
            <Label className="text-xs font-semibold">Observações</Label>
            <Textarea
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              rows={2}
              className="mt-1"
            />
          </div>
        </div>

        <DialogFooter className="mt-6">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="font-semibold">
            Cancelar
          </Button>
          <Button
            onClick={() => salvar.mutate()}
            disabled={salvar.isPending}
            className="bg-[#1A56DB] hover:bg-[#4335d1] text-white font-semibold"
          >
            {salvar.isPending && <IconLoader2 className="w-4 h-4 mr-1 animate-spin" stroke={1.5} />}
            Registrar Compra
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Fornecedor selector ----------
function FornecedorSelector({
  tenantId,
  value,
  onChange,
}: {
  tenantId: string | undefined;
  value: string | null;
  onChange: (v: string) => void;
}) {
  const qc = useQueryClient();
  const [busca, setBusca] = React.useState("");
  const [criando, setCriando] = React.useState(false);
  const [novoNome, setNovoNome] = React.useState("");
  const [novoDoc, setNovoDoc] = React.useState("");
  const [novoTel, setNovoTel] = React.useState("");

  const { data: fornecedores = [] } = useQuery({
    queryKey: ["fornecedores", tenantId, busca],
    enabled: !!tenantId,
    queryFn: async () => {
      let q = supabase
        .from("fornecedores")
        .select("id, nome, documento, telefone")
        .eq("tenant_id", tenantId!)
        .order("nome")
        .limit(20);
      if (busca) q = q.ilike("nome", `%${busca}%`);
      const { data, error } = await q;
      if (error) throw error;
      return data as Fornecedor[];
    },
  });

  const selecionado = fornecedores.find((f) => f.id === value);

  const criar = useMutation({
    mutationFn: async () => {
      if (!tenantId) throw new Error("tenant");
      if (!novoNome.trim()) throw new Error("Informe o nome do fornecedor");
      const { data, error } = await supabase
        .from("fornecedores")
        .insert({
          tenant_id: tenantId,
          nome: novoNome.trim(),
          documento: novoDoc.trim() || null,
          telefone: novoTel.trim() || null,
        })
        .select("id")
        .single();
      if (error) throw error;
      return data.id as string;
    },
    onSuccess: (id) => {
      toast.success("Fornecedor cadastrado.");
      qc.invalidateQueries({ queryKey: ["fornecedores"] });
      onChange(id);
      setCriando(false);
      setNovoNome("");
      setNovoDoc("");
      setNovoTel("");
    },
    onError: (err: any) => toast.error(err?.message ?? "Erro"),
  });

  return (
    <div>
      <Label className="text-xs font-semibold">Fornecedor</Label>
      <div className="flex gap-2 mt-1">
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="flex-1 justify-start font-normal">
              <IconSearch className="w-4 h-4 mr-2" stroke={1.5} />
              {selecionado ? selecionado.nome : "Buscar fornecedor…"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[400px] p-2" align="start">
            <Input
              placeholder="Digite o nome…"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="mb-2"
            />
            <div className="max-h-60 overflow-y-auto">
              {fornecedores.length === 0 ? (
                <div className="text-xs text-slate-400 p-3 text-center">
                  Nenhum fornecedor encontrado.
                </div>
              ) : (
                fornecedores.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => onChange(f.id)}
                    className="w-full text-left px-3 py-2 hover:bg-slate-50 rounded-md"
                  >
                    <div className="font-semibold text-sm text-slate-800">{f.nome}</div>
                    <div className="text-xs text-slate-500">
                      {f.documento ?? "sem doc"} · {f.telefone ?? "sem tel"}
                    </div>
                  </button>
                ))
              )}
            </div>
          </PopoverContent>
        </Popover>
        <Button variant="outline" onClick={() => setCriando(true)} className="font-semibold">
          <IconUserPlus className="w-4 h-4 mr-1" stroke={1.5} />
          Novo
        </Button>
      </div>

      <Dialog open={criando} onOpenChange={setCriando}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-semibold">Novo Fornecedor</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs font-semibold">Nome *</Label>
              <Input
                value={novoNome}
                onChange={(e) => setNovoNome(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Documento (CNPJ/CPF)</Label>
              <Input
                value={novoDoc}
                onChange={(e) => setNovoDoc(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Telefone</Label>
              <Input
                value={novoTel}
                onChange={(e) => setNovoTel(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCriando(false)} className="font-semibold">
              Cancelar
            </Button>
            <Button
              onClick={() => criar.mutate()}
              disabled={criar.isPending}
              className="bg-[#1A56DB] hover:bg-[#4335d1] text-white font-semibold"
            >
              Cadastrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ---------- Itens ----------
function ItensSection({
  tenantId,
  itens,
  setItens,
  total,
}: {
  tenantId: string | undefined;
  itens: CompraItemDraft[];
  setItens: React.Dispatch<React.SetStateAction<CompraItemDraft[]>>;
  total: number;
}) {
  const [busca, setBusca] = React.useState("");
  const [popoverOpen, setPopoverOpen] = React.useState(false);

  const { data: variantes = [] } = useQuery({
    queryKey: ["compras-variantes-busca", tenantId, busca],
    enabled: !!tenantId && busca.length >= 2,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("produto_variantes")
        .select("id, nome, cor, tamanho, produto_id, produto:produtos!inner(nome, sku, tenant_id)")
        .eq("tenant_id", tenantId!)
        .eq("ativo", true)
        .limit(20);
      if (error) throw error;
      const termo = busca.toLowerCase();
      return (data ?? [])
        .map((v: any) => ({
          id: v.id,
          nome: v.nome,
          cor: v.cor,
          tamanho: v.tamanho,
          produto_id: v.produto_id,
          produto_nome: v.produto?.nome ?? "",
          produto_sku: v.produto?.sku ?? null,
        }))
        .filter(
          (v: VarianteBusca) =>
            v.produto_nome.toLowerCase().includes(termo) ||
            (v.produto_sku ?? "").toLowerCase().includes(termo) ||
            (v.nome ?? "").toLowerCase().includes(termo),
        ) as VarianteBusca[];
    },
  });

  const addItem = (v: VarianteBusca) => {
    if (itens.some((i) => i.variante_id === v.id)) {
      toast.info("Item já adicionado. Edite a quantidade abaixo.");
      return;
    }
    const label = [v.produto_nome, v.cor, v.tamanho, v.nome].filter(Boolean).join(" · ");
    setItens((prev) => [
      ...prev,
      {
        variante_id: v.id,
        produto_id: v.produto_id,
        label,
        quantidade: 1,
        custo_unitario_cents: 0,
      },
    ]);
    setBusca("");
    setPopoverOpen(false);
  };

  const removeItem = (id: string) => setItens((prev) => prev.filter((i) => i.variante_id !== id));

  const updateItem = (id: string, patch: Partial<CompraItemDraft>) =>
    setItens((prev) => prev.map((i) => (i.variante_id === id ? { ...i, ...patch } : i)));

  return (
    <div className="border border-slate-200 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="font-semibold text-sm">Itens da compra</div>
        <div className="text-xs text-slate-500">
          Total: <span className="font-semibold text-slate-800">{brl(total)}</span>
        </div>
      </div>

      <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" className="w-full justify-start font-normal">
            <IconSearch className="w-4 h-4 mr-2" stroke={1.5} />
            Buscar produto por nome ou SKU…
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[500px] p-2" align="start">
          <Input
            autoFocus
            placeholder="Digite ao menos 2 caracteres…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="mb-2"
          />
          <div className="max-h-64 overflow-y-auto">
            {busca.length < 2 ? (
              <div className="text-xs text-slate-400 p-3 text-center">Digite para buscar.</div>
            ) : variantes.length === 0 ? (
              <div className="text-xs text-slate-400 p-3 text-center">
                Nenhuma variante encontrada.
              </div>
            ) : (
              variantes.map((v) => (
                <button
                  key={v.id}
                  onClick={() => addItem(v)}
                  className="w-full text-left px-3 py-2 hover:bg-slate-50 rounded-md"
                >
                  <div className="font-semibold text-sm text-slate-800">{v.produto_nome}</div>
                  <div className="text-xs text-slate-500">
                    {[v.cor, v.tamanho, v.nome].filter(Boolean).join(" · ") || "sem variação"}
                    {v.produto_sku ? ` · SKU ${v.produto_sku}` : ""}
                  </div>
                </button>
              ))
            )}
          </div>
        </PopoverContent>
      </Popover>

      {itens.length > 0 && (
        <div className="space-y-2">
          {itens.map((it) => (
            <div
              key={it.variante_id}
              className="grid grid-cols-12 gap-2 items-center bg-slate-50 rounded-lg p-2"
            >
              <div className="col-span-5 text-sm font-semibold text-slate-800 truncate">
                {it.label}
              </div>
              <div className="col-span-2">
                <Input
                  type="number"
                  min={1}
                  value={it.quantidade}
                  onChange={(e) =>
                    updateItem(it.variante_id, {
                      quantidade: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="h-9 text-xs"
                />
              </div>
              <div className="col-span-3">
                <Input
                  placeholder="R$ 0,00"
                  value={
                    it.custo_unitario_cents
                      ? (it.custo_unitario_cents / 100).toLocaleString("pt-BR", {
                          minimumFractionDigits: 2,
                        })
                      : ""
                  }
                  onChange={(e) =>
                    updateItem(it.variante_id, {
                      custo_unitario_cents: parseBrlToCents(e.target.value),
                    })
                  }
                  className="h-9 text-xs"
                />
              </div>
              <div className="col-span-1 text-right text-xs font-semibold text-slate-700">
                {brl(it.quantidade * it.custo_unitario_cents)}
              </div>
              <div className="col-span-1 text-right">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => removeItem(it.variante_id)}
                  className="h-8 w-8"
                >
                  <IconTrash className="w-4 h-4 text-slate-400" stroke={1.5} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
