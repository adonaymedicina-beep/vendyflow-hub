/**
 * VENDY360-DOC — Controle de Lotes e Validade
 * Arquivo: src/routes/app/estoque.lotes.tsx
 *
 * Gestão de lotes e datas de vencimento.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GridTable, Pill, StatStrip, V2Card } from "@/components/layout/v2";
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
              <Plus className="w-4 h-4" /> Novo Lote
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

      <StatStrip
        items={[
          ["Lotes ativos", String(lotes.length)],
          ["Vencendo em 30 dias", String(vencendo), "precisam de atenção"],
          ["Peças nos lotes", String(lotes.reduce((s, l) => s + (l.quantidade || 0), 0))],
        ]}
      />

      <V2Card title="Lotes" right={`${lotes.length} lotes ativos`}>
        <GridTable
          cols={[
            ["Lote", "1.4fr"],
            ["Validade", "100px"],
            ["Peças", "80px"],
            ["Custo", "100px"],
            ["Situação", "110px"],
          ]}
          empty="Nenhum lote registrado. Use “Novo lote” para começar."
          rows={lotes.map((l) => {
            const d = diasParaVencer(l.data_validade);
            const status = d === null ? null : d < 0 ? "vencido" : d <= 30 ? "vencendo" : "ok";
            return {
              key: l.id,
              cells: [
                <div>
                  <span className="font-semibold text-[#101828]">{l.produtos?.nome}</span>
                  <span className="text-[#667085]">
                    {" · "}
                    {l.codigo_lote}
                    {l.fornecedor ? ` · ${l.fornecedor}` : ""}
                  </span>
                </div>,
                <span>
                  {l.data_validade ? new Date(l.data_validade).toLocaleDateString("pt-BR") : "—"}
                </span>,
                <span>{l.quantidade}</span>,
                <span>
                  {l.custo_unitario
                    ? (l.custo_unitario / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })
                    : "—"}
                </span>,
                status === "vencido" ? (
                  <Pill tone="red">Vencido</Pill>
                ) : status === "vencendo" ? (
                  <Pill tone="amber">{d} dias</Pill>
                ) : status === "ok" ? (
                  <Pill tone="green">Em venda</Pill>
                ) : (
                  <span className="text-[#667085]">—</span>
                ),
              ],
            };
          })}
        />
      </V2Card>
    </div>
  );
}
