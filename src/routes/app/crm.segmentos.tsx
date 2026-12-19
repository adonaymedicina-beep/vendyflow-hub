/**
 * VENDY360-DOC — Segmentos de Clientes (Construtor Dinâmico)
 * Arquivo: src/routes/app/crm.segmentos.tsx
 */

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  IconListDetails,
  IconPlus,
  IconPencil,
  IconTrash,
  IconFilter,
  IconEye,
  IconSend,
  IconTicket,
  IconX,
  IconDeviceFloppy,
} from "@tabler/icons-react";

export const Route = createFileRoute("/app/crm/segmentos")({ component: SegmentosPage });

type Operador = "gt" | "gte" | "lt" | "lte" | "eq" | "neq" | "between" | "is_true" | "is_false";

type Condicao = {
  id: string;
  field: string;
  op: Operador;
  value: string;
  value2?: string;
};

type Regras = {
  match: "all" | "any";
  conditions: Condicao[];
};

type Segmento = {
  id: string;
  nome: string;
  descricao: string | null;
  cor: string;
  tipo: string;
  regras: Regras;
  total_clientes: number;
  ativo: boolean;
  created_at: string;
};

const CAMPOS = [
  { value: "ticket_medio", label: "Ticket médio", tipo: "numero", unidade: "R$", grupo: "Compras" },
  { value: "total_gasto", label: "Total gasto", tipo: "numero", unidade: "R$", grupo: "Compras" },
  {
    value: "vendas_count",
    label: "Número de compras",
    tipo: "numero",
    unidade: "vezes",
    grupo: "Compras",
  },
  {
    value: "dias_sem_comprar",
    label: "Dias sem comprar",
    tipo: "numero",
    unidade: "dias",
    grupo: "Compras",
  },
  { value: "score_rfv", label: "Score RFV", tipo: "numero", unidade: "pts", grupo: "Compras" },
  {
    value: "categoria_comprada",
    label: "Categoria comprada",
    tipo: "texto",
    unidade: "",
    grupo: "Produtos",
  },
  {
    value: "produto_comprado",
    label: "Produto comprado",
    tipo: "texto",
    unidade: "",
    grupo: "Produtos",
  },
  {
    value: "forma_pagamento",
    label: "Forma de pagamento",
    tipo: "select",
    unidade: "",
    grupo: "Produtos",
    opcoes: ["PIX", "Dinheiro", "Crédito", "Débito", "Crediário"],
  },
  {
    value: "aniversario_mes",
    label: "Aniversário no mês",
    tipo: "mes",
    unidade: "",
    grupo: "Cadastro",
  },
  { value: "cidade", label: "Cidade", tipo: "texto", unidade: "", grupo: "Cadastro" },
  {
    value: "saldo_fidelidade",
    label: "Saldo de pontos",
    tipo: "numero",
    unidade: "pts",
    grupo: "Análise",
  },
  {
    value: "segmento_rfv",
    label: "Segmento RFV",
    tipo: "select",
    unidade: "",
    grupo: "Análise",
    opcoes: ["novo", "recorrente", "vip", "premium", "inativo", "em_risco"],
  },
  { value: "inadimplente", label: "Inadimplente", tipo: "booleano", unidade: "", grupo: "Análise" },
] as const;

const CAMPOS_MONETARIOS = new Set(["ticket_medio", "total_gasto"]);

const OPERADORES_NUMERO = [
  { value: "gt", label: "maior que" },
  { value: "gte", label: "maior ou igual a" },
  { value: "lt", label: "menor que" },
  { value: "lte", label: "menor ou igual a" },
  { value: "between", label: "está entre" },
];
const OPERADORES_TEXTO = [
  { value: "eq", label: "contém" },
  { value: "neq", label: "não contém" },
];
const OPERADORES_SELECT = [
  { value: "eq", label: "é" },
  { value: "neq", label: "não é" },
];
const MESES = [
  { value: "1", label: "Janeiro" },
  { value: "2", label: "Fevereiro" },
  { value: "3", label: "Março" },
  { value: "4", label: "Abril" },
  { value: "5", label: "Maio" },
  { value: "6", label: "Junho" },
  { value: "7", label: "Julho" },
  { value: "8", label: "Agosto" },
  { value: "9", label: "Setembro" },
  { value: "10", label: "Outubro" },
  { value: "11", label: "Novembro" },
  { value: "12", label: "Dezembro" },
];

const GRUPOS = ["Compras", "Produtos", "Cadastro", "Análise"] as const;

function brl(cents: number | null | undefined) {
  const v = (cents ?? 0) / 100;
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");
}

function SegmentosPage() {
  const { tenantId } = useTenant();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: segmentos = [], isLoading } = useQuery({
    queryKey: ["segmentos", tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("segmentos")
        .select("*")
        .eq("tenant_id", tenantId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Segmento[];
    },
    enabled: !!tenantId,
  });

  const [editando, setEditando] = useState<Partial<Segmento> | null>(null);
  const [regras, setRegras] = useState<Regras>({ match: "all", conditions: [] });
  const [nomeForm, setNomeForm] = useState("");
  const [corForm, setCorForm] = useState("#1A56DB");
  const [preview, setPreview] = useState<{ count: number; nomes: string[] } | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetSegmento, setSheetSegmento] = useState<Segmento | null>(null);

  function abrirNovo() {
    setEditando({});
    setRegras({ match: "all", conditions: [] });
    setNomeForm("");
    setCorForm("#1A56DB");
    setPreview(null);
  }

  function abrirEditar(seg: Segmento) {
    setEditando(seg);
    const r = seg.regras ?? { match: "all", conditions: [] };
    // converter monetários de centavos pra reais ao exibir
    const conds = (r.conditions ?? []).map((c) => {
      if (CAMPOS_MONETARIOS.has(c.field)) {
        return {
          ...c,
          value: c.value ? String(Number(c.value) / 100) : "",
          value2: c.value2 ? String(Number(c.value2) / 100) : "",
        };
      }
      return c;
    });
    setRegras({ match: r.match ?? "all", conditions: conds });
    setNomeForm(seg.nome);
    setCorForm(seg.cor || "#1A56DB");
  }

  function adicionarRegra() {
    setRegras((r) => ({
      ...r,
      conditions: [
        ...r.conditions,
        { id: crypto.randomUUID(), field: "ticket_medio", op: "gt", value: "" },
      ],
    }));
  }

  function removerRegra(id: string) {
    setRegras((r) => ({ ...r, conditions: r.conditions.filter((c) => c.id !== id) }));
  }

  function atualizarRegra(id: string, patch: Partial<Condicao>) {
    setRegras((r) => ({
      ...r,
      conditions: r.conditions.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }

  // serializa regras com monetários em centavos para envio à RPC / banco
  function serializarRegras(r: Regras): Regras {
    return {
      match: r.match,
      conditions: r.conditions.map((c) => {
        if (CAMPOS_MONETARIOS.has(c.field)) {
          return {
            ...c,
            value: c.value ? String(Math.round(Number(c.value) * 100)) : "",
            value2: c.value2 ? String(Math.round(Number(c.value2) * 100)) : "",
          };
        }
        return c;
      }),
    };
  }

  // Preview com debounce
  useEffect(() => {
    if (editando === null || !tenantId) return;
    setPreviewLoading(true);
    const handle = setTimeout(async () => {
      try {
        const { data, error } = await supabase.rpc("preview_segmento" as any, {
          _tenant_id: tenantId,
          _regras: serializarRegras(regras) as any,
        });
        if (error) throw error;
        const res = data as any;
        setPreview({ count: res?.count ?? 0, nomes: res?.nomes ?? [] });
      } catch (e: any) {
        setPreview({ count: 0, nomes: [] });
      } finally {
        setPreviewLoading(false);
      }
    }, 600);
    return () => clearTimeout(handle);
  }, [regras, tenantId, editando]);

  async function salvar() {
    if (!tenantId || !nomeForm.trim()) {
      toast.error("Nome obrigatório");
      return;
    }
    const payload = {
      nome: nomeForm.trim(),
      cor: corForm,
      regras: serializarRegras(regras) as any,
      tipo: "dinamico",
      ativo: true,
    };
    if (editando?.id) {
      const { error } = await supabase.from("segmentos").update(payload).eq("id", editando.id);
      if (error) return toast.error(error.message);
    } else {
      const { error } = await supabase
        .from("segmentos")
        .insert({ ...payload, tenant_id: tenantId });
      if (error) return toast.error(error.message);
    }
    toast.success("Segmento salvo");
    qc.invalidateQueries({ queryKey: ["segmentos"] });
    setEditando(null);
  }

  async function excluir(id: string) {
    if (!window.confirm("Excluir segmento?")) return;
    const { error } = await supabase
      .from("segmentos")
      .delete()
      .eq("id", id)
      .eq("tenant_id", tenantId!);
    if (error) return toast.error(error.message);
    toast.success("Segmento excluído");
    qc.invalidateQueries({ queryKey: ["segmentos"] });
  }

  function verLista(seg: Segmento) {
    setSheetSegmento(seg);
    setSheetOpen(true);
  }

  function irParaCampanha(seg: Segmento) {
    navigate({ to: "/app/campanhas", search: { segmento_id: seg.id, segmento_nome: seg.nome } });
  }

  function irParaCupom(seg: Segmento) {
    navigate({ to: "/app/cupons", search: { segmento_id: seg.id } });
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2 text-slate-900">
            <IconListDetails className="w-6 h-6 text-[#1A56DB]" />
            Segmentos
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Grupos dinâmicos de clientes para campanhas, cupons e automações
          </p>
        </div>
        <Button
          onClick={abrirNovo}
          className="gap-2 bg-[#1A56DB] hover:bg-[#1A44B4] text-white border-0"
        >
          <IconPlus className="w-4 h-4" /> Novo segmento
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 mb-8">
        {segmentos.map((seg) => (
          <div
            key={seg.id}
            className="bg-white border border-slate-200 rounded-xl p-4 hover:border-slate-300 transition-colors"
            style={{ borderLeftWidth: 3, borderLeftColor: seg.cor }}
          >
            <div className="flex items-center gap-2 mb-3">
              <div
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ background: seg.cor }}
              />
              <span className="font-medium text-sm flex-1 truncate text-slate-900">{seg.nome}</span>
              <button
                onClick={() => abrirEditar(seg)}
                className="text-slate-400 hover:text-slate-600 p-0.5 rounded"
                aria-label="Editar"
              >
                <IconPencil className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => excluir(seg.id)}
                className="text-slate-300 hover:text-red-500 p-0.5 rounded"
                aria-label="Excluir"
              >
                <IconTrash className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="text-2xl font-semibold text-slate-900">{seg.total_clientes ?? 0}</div>
            <div className="text-xs text-slate-400 mt-0.5">clientes neste segmento</div>

            <div className="flex flex-wrap gap-1 mt-3">
              {(seg.regras?.conditions ?? []).slice(0, 3).map((c, i) => {
                const campo = CAMPOS.find((x) => x.value === c.field);
                return (
                  <span
                    key={i}
                    className="text-xs px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full"
                  >
                    {campo?.label ?? c.field}
                  </span>
                );
              })}
              {(seg.regras?.conditions?.length ?? 0) > 3 && (
                <span className="text-xs px-2 py-0.5 bg-slate-100 text-slate-400 rounded-full">
                  +{seg.regras.conditions.length - 3} regras
                </span>
              )}
              {(seg.regras?.conditions?.length ?? 0) === 0 && (
                <span className="text-xs text-slate-300 italic">sem regras definidas</span>
              )}
            </div>

            <div className="flex gap-2 mt-3 pt-3 border-t border-slate-100">
              <Button
                variant="outline"
                size="sm"
                className="flex-1 text-xs h-7 gap-1"
                onClick={() => verLista(seg)}
              >
                <IconEye className="w-3 h-3" /> Ver lista
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1 text-xs h-7 gap-1"
                onClick={() => irParaCampanha(seg)}
              >
                <IconSend className="w-3 h-3" /> Campanha
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1 text-xs h-7 gap-1"
                onClick={() => irParaCupom(seg)}
              >
                <IconTicket className="w-3 h-3" /> Cupom
              </Button>
            </div>
          </div>
        ))}

        {!isLoading && segmentos.length === 0 && (
          <div className="col-span-full text-center py-16 text-slate-400">
            <IconListDetails className="w-12 h-12 mx-auto mb-3 text-slate-200" />
            <p className="font-medium text-slate-500">Nenhum segmento criado ainda</p>
            <p className="text-sm mt-1">
              Crie grupos de clientes por comportamento de compra para campanhas direcionadas.
            </p>
            <Button onClick={abrirNovo} className="mt-4 gap-2" variant="outline">
              <IconPlus className="w-4 h-4" /> Criar primeiro segmento
            </Button>
          </div>
        )}
      </div>

      {editando !== null && (
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold flex items-center gap-2 text-slate-900">
              <IconFilter className="w-4 h-4 text-[#1A56DB]" />
              {editando.id ? "Editar segmento" : "Novo segmento"}
            </h2>
            {preview && (
              <div className="bg-[#EEF3FF] text-[#1A44B4] text-xs font-medium px-3 py-1 rounded-full border border-[#AFA9EC]">
                {previewLoading ? "..." : `${preview.count} clientes correspondem`}
              </div>
            )}
          </div>

          <div className="flex gap-3 mb-4">
            <div className="flex-1">
              <Label className="text-xs text-slate-500 mb-1 block">Nome do segmento</Label>
              <Input
                value={nomeForm}
                onChange={(e) => setNomeForm(e.target.value)}
                placeholder="Ex.: Clientes VIP, Aniversariantes do mês..."
                className="h-9"
              />
            </div>
            <div>
              <Label className="text-xs text-slate-500 mb-1 block">Cor</Label>
              <input
                type="color"
                value={corForm}
                onChange={(e) => setCorForm(e.target.value)}
                className="w-9 h-9 rounded border border-slate-200 cursor-pointer p-0.5"
              />
            </div>
          </div>

          <div className="mb-4">
            <Label className="text-xs text-slate-500 mb-2 block uppercase tracking-wider">
              Combinar
            </Label>
            <div className="flex gap-2">
              {(["all", "any"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setRegras((r) => ({ ...r, match: m }))}
                  className={cn(
                    "px-3 py-1.5 text-xs rounded-full border transition-colors",
                    regras.match === m
                      ? "bg-[#1A56DB] text-white border-[#1A56DB]"
                      : "border-slate-200 text-slate-500 hover:border-slate-300",
                  )}
                >
                  {m === "all" ? "Todas as regras (E)" : "Qualquer regra (OU)"}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 mb-3">
            {regras.conditions.map((cond, idx) => {
              const campoInfo = CAMPOS.find((c) => c.value === cond.field);
              const ops =
                campoInfo?.tipo === "numero"
                  ? OPERADORES_NUMERO
                  : campoInfo?.tipo === "booleano"
                    ? []
                    : campoInfo?.tipo === "select" || campoInfo?.tipo === "mes"
                      ? OPERADORES_SELECT
                      : OPERADORES_TEXTO;

              return (
                <div key={cond.id}>
                  {idx > 0 && (
                    <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider py-1 pl-1">
                      {regras.match === "all" ? "E" : "OU"}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-2 bg-slate-50 rounded-lg px-3 py-2">
                    <Select
                      value={cond.field}
                      onValueChange={(v) =>
                        atualizarRegra(cond.id, { field: v, op: "gt", value: "", value2: "" })
                      }
                    >
                      <SelectTrigger className="w-44 h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {GRUPOS.map((grupo) => (
                          <SelectGroup key={grupo}>
                            <SelectLabel>{grupo}</SelectLabel>
                            {CAMPOS.filter((c) => c.grupo === grupo).map((c) => (
                              <SelectItem key={c.value} value={c.value} className="text-xs">
                                {c.label}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        ))}
                      </SelectContent>
                    </Select>

                    {campoInfo?.tipo === "booleano" ? (
                      <Select
                        value={cond.op}
                        onValueChange={(v) => atualizarRegra(cond.id, { op: v as Operador })}
                      >
                        <SelectTrigger className="w-24 h-8 text-xs">
                          <SelectValue placeholder="..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="is_true" className="text-xs">
                            Sim
                          </SelectItem>
                          <SelectItem value="is_false" className="text-xs">
                            Não
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <Select
                        value={cond.op}
                        onValueChange={(v) => atualizarRegra(cond.id, { op: v as Operador })}
                      >
                        <SelectTrigger className="w-36 h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ops.map((o) => (
                            <SelectItem key={o.value} value={o.value} className="text-xs">
                              {o.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}

                    {campoInfo?.tipo === "select" && (
                      <Select
                        value={cond.value}
                        onValueChange={(v) => atualizarRegra(cond.id, { value: v })}
                      >
                        <SelectTrigger className="flex-1 min-w-32 h-8 text-xs">
                          <SelectValue placeholder="Selecionar..." />
                        </SelectTrigger>
                        <SelectContent>
                          {(campoInfo as any).opcoes?.map((o: string) => (
                            <SelectItem key={o} value={o} className="text-xs">
                              {o}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}

                    {campoInfo?.tipo === "mes" && (
                      <Select
                        value={cond.value}
                        onValueChange={(v) => atualizarRegra(cond.id, { value: v })}
                      >
                        <SelectTrigger className="flex-1 min-w-32 h-8 text-xs">
                          <SelectValue placeholder="Selecionar mês..." />
                        </SelectTrigger>
                        <SelectContent>
                          {MESES.map((m) => (
                            <SelectItem key={m.value} value={m.value} className="text-xs">
                              {m.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}

                    {(campoInfo?.tipo === "numero" || campoInfo?.tipo === "texto") &&
                      cond.op !== "between" && (
                        <div className="flex items-center gap-1 flex-1 min-w-32">
                          <Input
                            value={cond.value}
                            onChange={(e) => atualizarRegra(cond.id, { value: e.target.value })}
                            className="h-8 text-xs flex-1"
                            type={campoInfo.tipo === "numero" ? "number" : "text"}
                            placeholder={campoInfo.tipo === "numero" ? "0" : "Texto..."}
                          />
                          {campoInfo.unidade && (
                            <span className="text-xs text-slate-400 whitespace-nowrap">
                              {campoInfo.unidade}
                            </span>
                          )}
                        </div>
                      )}

                    {campoInfo?.tipo === "numero" && cond.op === "between" && (
                      <div className="flex items-center gap-1 flex-1 min-w-32">
                        <Input
                          value={cond.value}
                          onChange={(e) => atualizarRegra(cond.id, { value: e.target.value })}
                          className="h-8 text-xs w-20"
                          type="number"
                          placeholder="de"
                        />
                        <span className="text-xs text-slate-400">e</span>
                        <Input
                          value={cond.value2 ?? ""}
                          onChange={(e) => atualizarRegra(cond.id, { value2: e.target.value })}
                          className="h-8 text-xs w-20"
                          type="number"
                          placeholder="até"
                        />
                        {campoInfo.unidade && (
                          <span className="text-xs text-slate-400 whitespace-nowrap">
                            {campoInfo.unidade}
                          </span>
                        )}
                      </div>
                    )}

                    <button
                      onClick={() => removerRegra(cond.id)}
                      className="text-slate-300 hover:text-red-400 p-1 rounded ml-auto"
                      aria-label="Remover regra"
                    >
                      <IconX className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            onClick={adicionarRegra}
            className="flex items-center gap-2 text-sm text-[#1A56DB] hover:text-[#1A44B4] font-medium py-1"
          >
            <IconPlus className="w-4 h-4" /> Adicionar regra
          </button>

          <div className="flex items-center gap-4 mt-4 p-3 bg-[#EEF3FF] rounded-lg border border-[#AFA9EC]/40">
            <div className="flex-1">
              {previewLoading ? (
                <div className="text-sm text-[#1A44B4]">Calculando...</div>
              ) : preview ? (
                <>
                  <span className="text-xl font-semibold text-[#1A56DB]">{preview.count}</span>
                  <span className="text-sm text-[#1A44B4] ml-2">
                    {preview.count === 1 ? "cliente corresponde" : "clientes correspondem"}
                  </span>
                  {preview.nomes.length > 0 && (
                    <span className="text-xs text-[#534AB7] ml-2">
                      ({preview.nomes.slice(0, 3).join(", ")}
                      {preview.nomes.length > 3 ? "..." : ""})
                    </span>
                  )}
                </>
              ) : (
                <span className="text-sm text-[#534AB7]">
                  Adicione regras para ver quantos clientes correspondem
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-8 gap-1 border-[#AFA9EC] text-[#1A44B4] hover:bg-white"
                onClick={() => setEditando(null)}
              >
                Cancelar
              </Button>
              <Button
                size="sm"
                className="text-xs h-8 gap-1 bg-[#1A56DB] hover:bg-[#1A44B4] text-white border-0"
                onClick={salvar}
                disabled={!nomeForm.trim()}
              >
                <IconDeviceFloppy className="w-3.5 h-3.5" /> Salvar segmento
              </Button>
            </div>
          </div>
        </div>
      )}

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ background: sheetSegmento?.cor }} />
              {sheetSegmento?.nome}
              <span className="text-sm font-normal text-slate-400 ml-1">
                ({sheetSegmento?.total_clientes ?? 0} clientes)
              </span>
            </SheetTitle>
          </SheetHeader>
          {sheetSegmento && tenantId && (
            <ClientesDoSegmento
              segmento={sheetSegmento}
              tenantId={tenantId}
              onCampanha={() => {
                setSheetOpen(false);
                irParaCampanha(sheetSegmento);
              }}
            />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function ClientesDoSegmento({
  segmento,
  tenantId,
  onCampanha,
}: {
  segmento: Segmento;
  tenantId: string;
  onCampanha: () => void;
}) {
  const navigate = useNavigate();
  const { data: clientes = [], isLoading } = useQuery({
    queryKey: ["clientes-segmento", segmento.id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("listar_clientes_segmento" as any, {
        _tenant_id: tenantId,
        _segmento_id: segmento.id,
      });
      if (error) throw error;
      return (data ?? []) as Array<{
        id: string;
        nome: string;
        whatsapp: string | null;
        total_compras: number | null;
        ultima_compra: string | null;
        segmento: string | null;
      }>;
    },
    enabled: !!segmento.id && !!tenantId,
  });

  return (
    <div className="mt-6 flex flex-col h-[calc(100vh-180px)]">
      <div className="flex-1 overflow-y-auto space-y-2">
        {isLoading && <div className="text-sm text-slate-400">Carregando...</div>}
        {!isLoading && clientes.length === 0 && (
          <div className="text-sm text-slate-400 text-center py-8">
            Nenhum cliente neste segmento.
          </div>
        )}
        {clientes.map((c) => {
          const dias = c.ultima_compra
            ? Math.floor((Date.now() - new Date(c.ultima_compra).getTime()) / 86400000)
            : null;
          return (
            <button
              key={c.id}
              onClick={() =>
                navigate({ to: "/app/crm", search: { tipo: undefined, cliente_id: c.id } })
              }
              className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-slate-50 border border-slate-100 text-left"
            >
              <div className="w-9 h-9 rounded-full bg-[#EEF3FF] text-[#1A56DB] flex items-center justify-center text-xs font-semibold flex-shrink-0">
                {initials(c.nome || "?")}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-slate-900 truncate">{c.nome}</div>
                <div className="text-xs text-slate-500">
                  {brl(c.total_compras)} ·{" "}
                  {dias === null ? "nunca comprou" : dias === 0 ? "hoje" : `há ${dias}d`}
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <div className="pt-3 border-t border-slate-100 mt-3">
        <Button
          onClick={onCampanha}
          className="w-full gap-2 bg-[#1A56DB] hover:bg-[#1A44B4] text-white border-0"
        >
          <IconSend className="w-4 h-4" /> Criar campanha para este segmento
        </Button>
      </div>
    </div>
  );
}
