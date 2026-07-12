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
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black flex items-center gap-3">
            <Package className="w-8 h-8 text-blue-600" /> Lotes & Validade
          </h1>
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

      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <p className="text-xs text-slate-500 uppercase font-bold">Total de lotes</p>
            <p className="text-3xl font-black mt-2">{lotes.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-xs text-slate-500 uppercase font-bold flex items-center gap-2">
              <AlertTriangle className="w-3 h-3 text-amber-500" /> Vencendo em 30 dias
            </p>
            <p className="text-3xl font-black mt-2 text-amber-600">{vencendo}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-xs text-slate-500 uppercase font-bold">Unidades totais</p>
            <p className="text-3xl font-black mt-2">
              {lotes.reduce((s, l) => s + (l.quantidade || 0), 0)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Lotes em estoque</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produto</TableHead>
                <TableHead>Lote</TableHead>
                <TableHead>Qtd</TableHead>
                <TableHead>Validade</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Fornecedor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lotes.map((l) => {
                const d = diasParaVencer(l.data_validade);
                const status = d === null ? null : d < 0 ? "vencido" : d <= 30 ? "vencendo" : "ok";
                return (
                  <TableRow key={l.id}>
                    <TableCell className="font-semibold">{l.produtos?.nome}</TableCell>
                    <TableCell>{l.codigo_lote}</TableCell>
                    <TableCell>{l.quantidade}</TableCell>
                    <TableCell>
                      {l.data_validade
                        ? new Date(l.data_validade).toLocaleDateString("pt-BR")
                        : "—"}
                    </TableCell>
                    <TableCell>
                      {status === "vencido" && <Badge variant="destructive">Vencido</Badge>}
                      {status === "vencendo" && <Badge className="bg-amber-500">{d}d</Badge>}
                      {status === "ok" && <Badge variant="secondary">OK</Badge>}
                      {status === null && <span className="text-slate-400">—</span>}
                    </TableCell>
                    <TableCell>{l.fornecedor || "—"}</TableCell>
                  </TableRow>
                );
              })}
              {lotes.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-slate-400 py-8">
                    Nenhum lote registrado
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
