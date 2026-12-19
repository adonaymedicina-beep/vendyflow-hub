/**
 * VENDY360-DOC — Carteira / Bancos
 * Arquivo: src/routes/app/financeiro/carteira.tsx
 *
 * Contas bancárias e conciliação.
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
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Wallet, Plus, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/financeiro/carteira")({ component: CarteiraPage });

function CarteiraPage() {
  const { tenantId } = useTenant();
  const [saldos, setSaldos] = useState<any[]>([]);
  const [movs, setMovs] = useState<any[]>([]);
  const [clientes, setClientes] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [busca, setBusca] = useState("");
  const [form, setForm] = useState({ cliente_id: "", tipo: "credito", valor: "", motivo: "" });

  async function load() {
    if (!tenantId) return;
    const [s, m, c] = await Promise.all([
      supabase
        .from("credito_cliente")
        .select("*, clientes(nome, telefone)")
        .eq("tenant_id", tenantId)
        .order("updated_at", { ascending: false }),
      supabase
        .from("credito_movimentos")
        .select("*, clientes(nome)")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("clientes")
        .select("id, nome")
        .eq("tenant_id", tenantId)
        .order("nome")
        .limit(500),
    ]);
    setSaldos(s.data || []);
    setMovs(m.data || []);
    setClientes(c.data || []);
  }
  useEffect(() => {
    load();
  }, [tenantId]);

  async function lancar() {
    if (!tenantId || !form.cliente_id || !form.valor)
      return toast.error("Cliente e valor obrigatórios");
    const valor = Number(form.valor);
    // Movimento
    const { error: e1 } = await supabase.from("credito_movimentos").insert({
      tenant_id: tenantId,
      cliente_id: form.cliente_id,
      tipo: form.tipo,
      valor,
      motivo: form.motivo || null,
    });
    if (e1) return toast.error(e1.message);
    // Upsert saldo
    const atual = saldos.find((s) => s.cliente_id === form.cliente_id);
    const delta = form.tipo === "credito" ? valor : -valor;
    const novoSaldo = (Number(atual?.saldo) || 0) + delta;
    if (novoSaldo < 0) return toast.error("Saldo não pode ficar negativo");
    if (atual) {
      await supabase
        .from("credito_cliente")
        .update({ saldo: novoSaldo, updated_at: new Date().toISOString() })
        .eq("id", atual.id);
    } else {
      await supabase
        .from("credito_cliente")
        .insert({ tenant_id: tenantId, cliente_id: form.cliente_id, saldo: novoSaldo });
    }
    toast.success("Movimento lançado");
    setOpen(false);
    setForm({ cliente_id: "", tipo: "credito", valor: "", motivo: "" });
    load();
  }

  const totalCarteira = saldos.reduce((s, r) => s + Number(r.saldo || 0), 0);
  const ativos = saldos.filter((s) => Number(s.saldo) > 0);
  const filtrados = ativos.filter(
    (s) => !busca || (s.clientes?.nome || "").toLowerCase().includes(busca.toLowerCase()),
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="min-w-0">
          <h1>Contas e crédito</h1>
          <p className="text-sm text-[#475467]">
            Crédito de clientes por troca, devolução ou vale-presente.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" /> Lançar Movimento
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Novo movimento</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Cliente</Label>
                <Select
                  value={form.cliente_id}
                  onValueChange={(v) => setForm((f) => ({ ...f, cliente_id: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Escolha…" />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {clientes.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Tipo</Label>
                  <Select
                    value={form.tipo}
                    onValueChange={(v) => setForm((f) => ({ ...f, tipo: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="credito">Crédito (entrada)</SelectItem>
                      <SelectItem value="debito">Débito (saída)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Valor (R$)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.valor}
                    onChange={(e) => setForm((f) => ({ ...f, valor: e.target.value }))}
                  />
                </div>
              </div>
              <div>
                <Label>Motivo</Label>
                <Textarea
                  value={form.motivo}
                  onChange={(e) => setForm((f) => ({ ...f, motivo: e.target.value }))}
                  placeholder="Ex: Devolução troca #1234"
                />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={lancar}>Lançar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm text-slate-500">Total em carteira</div>
            <div className="text-3xl font-black text-emerald-600">
              R$ {totalCarteira.toFixed(2)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm text-slate-500">Clientes com saldo</div>
            <div className="text-3xl font-black">{ativos.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm text-slate-500">Movimentos (últimos 50)</div>
            <div className="text-3xl font-black">{movs.length}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle>Saldos ativos</CardTitle>
            <Input
              placeholder="Buscar cliente…"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="max-w-xs"
            />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead>Telefone</TableHead>
                <TableHead className="text-right">Saldo</TableHead>
                <TableHead>Atualizado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtrados.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-slate-400 py-8">
                    Nenhum cliente com saldo.
                  </TableCell>
                </TableRow>
              )}
              {filtrados.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">{s.clientes?.nome ?? "—"}</TableCell>
                  <TableCell className="text-sm text-slate-500">
                    {s.clientes?.telefone ?? "—"}
                  </TableCell>
                  <TableCell className="text-right font-bold text-emerald-700">
                    R$ {Number(s.saldo).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-sm text-slate-500">
                    {new Date(s.updated_at).toLocaleDateString("pt-BR")}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Últimos movimentos</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Motivo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {movs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-slate-400 py-8">
                    Sem movimentos.
                  </TableCell>
                </TableRow>
              )}
              {movs.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="text-sm text-slate-500">
                    {new Date(m.created_at).toLocaleString("pt-BR")}
                  </TableCell>
                  <TableCell className="font-medium">{m.clientes?.nome ?? "—"}</TableCell>
                  <TableCell>
                    {m.tipo === "credito" ? (
                      <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 gap-1">
                        <ArrowUpRight className="w-3 h-3" />
                        Crédito
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="bg-rose-100 text-rose-700 gap-1">
                        <ArrowDownRight className="w-3 h-3" />
                        Débito
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell
                    className={`text-right font-semibold ${m.tipo === "credito" ? "text-emerald-700" : "text-rose-700"}`}
                  >
                    {m.tipo === "credito" ? "+" : "−"} R$ {Number(m.valor).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-sm text-slate-500">{m.motivo ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
