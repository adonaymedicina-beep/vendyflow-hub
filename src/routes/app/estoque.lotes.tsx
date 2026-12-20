/**
 * VENDY360-DOC — Controle de Lotes e Validade
 * Arquivo: src/routes/app/estoque.lotes.tsx
 *
 * Gestão de lotes e datas de vencimento.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Supabase).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GridTable, Pill, V2Card } from "@/components/layout/v2";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Package, Plus, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/estoque/lotes")({ component: LotesPage });

function LotesPage() {
  const { tenantId } = useTenant();
  const [lotes, setLotes] = useState<any[]>([]);
  const [produtos, setProdutos] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [estoqueProd, setEstoqueProd] = useState<Record<string, number>>({});
  const [selId, setSelId] = useState<string | null>(null);
  const [form, setForm] = useState({
    produto_id: "",
    codigo_lote: "",
    quantidade: 0,
    data_validade: "",
    custo_unitario: 0,
    fornecedor: "",
  });

  async function load() {
    if (!tenantId) return;
    const [{ data: l }, { data: p }] = await Promise.all([
      supabase
        .from("produto_lotes")
        .select("*, produtos(nome,sku)")
        .eq("tenant_id", tenantId)
        .eq("ativo", true)
        .order("data_validade", { ascending: true, nullsFirst: false }),
      supabase
        .from("produtos")
        .select("id,nome")
        .eq("tenant_id", tenantId)
        .eq("ativo", true)
        .limit(200),
    ]);
    setLotes(l || []);
    setProdutos(p || []);
    const ids = [...new Set((l || []).map((x: any) => x.produto_id))];
    if (ids.length) {
      const { data: vs } = await supabase
        .from("produto_variantes")
        .select("produto_id,estoque")
        .in("produto_id", ids);
      const m: Record<string, number> = {};
      (vs || []).forEach((v: any) => (m[v.produto_id] = (m[v.produto_id] || 0) + (v.estoque || 0)));
      setEstoqueProd(m);
    }
  }
  useEffect(() => {
    load();
  }, [tenantId]);

  async function salvar() {
    if (!tenantId || !form.produto_id || !form.codigo_lote)
      return toast.error("Preencha produto e código");
    const payload: any = {
      ...form,
      tenant_id: tenantId,
      custo_unitario: Math.round(form.custo_unitario * 100),
    };
    if (!payload.data_validade) delete payload.data_validade;
    const { error } = await supabase.from("produto_lotes").insert(payload);
    if (error) return toast.error(error.message);
    toast.success("Lote registrado");
    setOpen(false);
    setForm({
      produto_id: "",
      codigo_lote: "",
      quantidade: 0,
      data_validade: "",
      custo_unitario: 0,
      fornecedor: "",
    });
    load();
  }

  const hoje = new Date();
  function diasParaVencer(d: string | null) {
    if (!d) return null;
    return Math.ceil((new Date(d).getTime() - hoje.getTime()) / 86400000);
  }
  function metricas(l: any) {
    const entraram = l.quantidade_inicial ?? l.quantidade ?? 0;
    const sobraram = Math.min(entraram, estoqueProd[l.produto_id] ?? l.quantidade ?? 0);
    const dias = Math.max(
      0,
      Math.floor((hoje.getTime() - new Date(l.created_at).getTime()) / 86400000),
    );
    return {
      entraram,
      sobraram,
      vendidas: Math.max(0, entraram - sobraram),
      dias,
      parado: sobraram > 0 && dias > 180,
    };
  }
  const sel = lotes.find((l) => l.id === (selId ?? lotes[0]?.id)) ?? null;
  const selM = sel ? metricas(sel) : null;
  const vencendo = lotes.filter((l) => {
    const d = diasParaVencer(l.data_validade);
    return d !== null && d <= 30;
  }).length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1>Lotes</h1>
          <p className="text-sm text-[#475467]">
            Saiba de onde cada peça veio e quanto tempo está parada.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" /> Novo lote
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Registrar novo lote</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Produto</Label>
                <Select
                  value={form.produto_id}
                  onValueChange={(v) => setForm((f) => ({ ...f, produto_id: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {produtos.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Código do lote</Label>
                  <Input
                    value={form.codigo_lote}
                    onChange={(e) => setForm((f) => ({ ...f, codigo_lote: e.target.value }))}
                  />
                </div>
                <div>
                  <Label>Quantidade</Label>
                  <Input
                    type="number"
                    value={form.quantidade}
                    onChange={(e) => setForm((f) => ({ ...f, quantidade: +e.target.value }))}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Validade</Label>
                  <Input
                    type="date"
                    value={form.data_validade}
                    onChange={(e) => setForm((f) => ({ ...f, data_validade: e.target.value }))}
                  />
                </div>
                <div>
                  <Label>Custo unit. (R$)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.custo_unitario}
                    onChange={(e) => setForm((f) => ({ ...f, custo_unitario: +e.target.value }))}
                  />
                </div>
              </div>
              <div>
                <Label>Fornecedor</Label>
                <Input
                  value={form.fornecedor}
                  onChange={(e) => setForm((f) => ({ ...f, fornecedor: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={salvar}>Salvar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
        <V2Card title="Lotes" right={`${lotes.length} lotes ativos`}>
          <GridTable
            cols={[
              ["Lote", "1.4fr"],
              ["Entrada", "80px"],
              ["Peças", "70px"],
              ["Custo médio", "100px"],
              ["Situação", "110px"],
            ]}
            empty="Nenhum lote registrado. Use “Novo lote” para começar."
            rows={lotes.map((l) => {
              const m = metricas(l);
              const d = diasParaVencer(l.data_validade);
              return {
                key: l.id,
                cells: [
                  <button
                    key="n"
                    type="button"
                    onClick={() => setSelId(l.id)}
                    className="min-w-0 text-left"
                  >
                    <span className="font-semibold text-[#101828]">
                      {l.codigo_lote}
                      {l.fornecedor ? ` · ${l.fornecedor}` : ""}
                    </span>
                    <span className="block text-xs text-[#667085]">{l.produtos?.nome}</span>
                  </button>,
                  <span>
                    {new Date(l.created_at).toLocaleDateString("pt-BR", {
                      day: "2-digit",
                      month: "2-digit",
                    })}
                  </span>,
                  <span>{m.entraram}</span>,
                  <span>
                    {l.custo_unitario
                      ? (l.custo_unitario / 100).toLocaleString("pt-BR", {
                          style: "currency",
                          currency: "BRL",
                        })
                      : "—"}
                  </span>,
                  d !== null && d < 0 ? (
                    <Pill tone="red">Vencido</Pill>
                  ) : d !== null && d <= 30 ? (
                    <Pill tone="amber">{d} dias</Pill>
                  ) : m.sobraram === 0 ? (
                    <Pill tone="gray">Esgotado</Pill>
                  ) : m.parado ? (
                    <Pill tone="amber">Liquidar</Pill>
                  ) : (
                    <Pill tone="green">Em venda</Pill>
                  ),
                ],
              };
            })}
          />
        </V2Card>

        {sel ? (
          <V2Card title={`Lote ${sel.codigo_lote}`}>
            <dl className="space-y-2 text-sm">
              {(
                [
                  ["Peças que entraram", String(selM!.entraram)],
                  [
                    "Vendidas",
                    `${selM!.vendidas}${selM!.entraram ? ` (${Math.round((selM!.vendidas / selM!.entraram) * 100)}%)` : ""}`,
                  ],
                  ["Sobraram", String(selM!.sobraram)],
                  ["Dias em estoque", String(selM!.dias)],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="flex justify-between border-b border-[#EAECF0] pb-2">
                  <dt className="text-[#475467]">{k}</dt>
                  <dd className="font-semibold text-[#101828]">{v}</dd>
                </div>
              ))}
            </dl>
            {selM!.parado && (
              <div className="mt-4 rounded-lg border border-[#FEDF89] bg-[#FFFAEB] p-3 text-[13px] text-[#93370D]">
                {selM!.sobraram} peças paradas há mais de 180 dias. Sugestão: <b>30% de desconto</b>{" "}
                e destaque na vitrine.
              </div>
            )}
            <Button
              asChild
              className="mt-4 w-full bg-[#1A56DB] font-semibold text-white hover:bg-[#1A44B4]"
            >
              <Link to="/app/cupons" search={{ segmento_id: undefined }}>
                Criar promoção
              </Link>
            </Button>
          </V2Card>
        ) : (
          <V2Card title="Detalhe do lote">
            <p className="text-sm text-[#475467]">
              Clique em um lote para ver quantas peças entraram, quantas foram vendidas e há quanto
              tempo estão paradas.
            </p>
          </V2Card>
        )}
      </div>
    </div>
  );
}
