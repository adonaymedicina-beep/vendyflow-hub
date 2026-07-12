/**
 * VENDY360-DOC — Férias
 * Arquivo: src/routes/app/rh/ferias.tsx
 *
 * Período aquisitivo, programação, aprovação e gozo.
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
import { Palmtree, Plus } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/rh/ferias")({ component: FeriasPage });

function FeriasPage() {
  const { tenantId } = useTenant();
  const [rows, setRows] = useState<any[]>([]);
  const [funcs, setFuncs] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    funcionario_id: "",
    periodo_aquisitivo_inicio: "",
    periodo_aquisitivo_fim: "",
    data_inicio_gozo: "",
    data_fim_gozo: "",
    dias_direito: 30,
    dias_vendidos: 0,
    observacoes: "",
  });

  async function load() {
    if (!tenantId) return;
    const [f, fu] = await Promise.all([
      supabase
        .from("funcionario_ferias")
        .select("*, funcionarios(nome)")
        .eq("tenant_id", tenantId)
        .order("periodo_aquisitivo_inicio", { ascending: false }),
      supabase
        .from("funcionarios")
        .select("id, nome")
        .eq("tenant_id", tenantId)
        .eq("status", "ativo")
        .order("nome"),
    ]);
    setRows(f.data || []);
    setFuncs(fu.data || []);
  }
  useEffect(() => {
    load();
  }, [tenantId]);

  async function salvar() {
    if (
      !tenantId ||
      !form.funcionario_id ||
      !form.periodo_aquisitivo_inicio ||
      !form.periodo_aquisitivo_fim
    )
      return toast.error("Funcionário e período aquisitivo obrigatórios");
    const { error } = await supabase.from("funcionario_ferias").insert({
      tenant_id: tenantId,
      funcionario_id: form.funcionario_id,
      periodo_aquisitivo_inicio: form.periodo_aquisitivo_inicio,
      periodo_aquisitivo_fim: form.periodo_aquisitivo_fim,
      data_inicio_gozo: form.data_inicio_gozo || null,
      data_fim_gozo: form.data_fim_gozo || null,
      dias_direito: form.dias_direito,
      dias_vendidos: form.dias_vendidos,
      observacoes: form.observacoes || null,
      status: form.data_inicio_gozo ? "programada" : "aquisitivo",
    });
    if (error) return toast.error(error.message);
    toast.success("Férias registradas");
    setOpen(false);
    setForm({
      funcionario_id: "",
      periodo_aquisitivo_inicio: "",
      periodo_aquisitivo_fim: "",
      data_inicio_gozo: "",
      data_fim_gozo: "",
      dias_direito: 30,
      dias_vendidos: 0,
      observacoes: "",
    });
    load();
  }

  async function aprovar(id: string) {
    await supabase.from("funcionario_ferias").update({ status: "aprovada" }).eq("id", id);
    toast.success("Férias aprovadas");
    load();
  }

  const statusCor: Record<string, string> = {
    aquisitivo: "bg-slate-100 text-slate-700",
    programada: "bg-amber-100 text-amber-700",
    aprovada: "bg-emerald-100 text-emerald-700",
    em_gozo: "bg-sky-100 text-sky-700",
    concluida: "bg-slate-100 text-slate-500",
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-black flex items-center gap-3">
            <Palmtree className="w-8 h-8 text-emerald-600" /> Férias
          </h1>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" /> Nova Programação
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Programar férias</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Funcionário</Label>
                <Select
                  value={form.funcionario_id}
                  onValueChange={(v) => setForm((f) => ({ ...f, funcionario_id: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Escolha…" />
                  </SelectTrigger>
                  <SelectContent>
                    {funcs.map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {f.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Período aquisitivo (início)</Label>
                  <Input
                    type="date"
                    value={form.periodo_aquisitivo_inicio}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, periodo_aquisitivo_inicio: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <Label>Período aquisitivo (fim)</Label>
                  <Input
                    type="date"
                    value={form.periodo_aquisitivo_fim}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, periodo_aquisitivo_fim: e.target.value }))
                    }
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Início do gozo</Label>
                  <Input
                    type="date"
                    value={form.data_inicio_gozo}
                    onChange={(e) => setForm((f) => ({ ...f, data_inicio_gozo: e.target.value }))}
                  />
                </div>
                <div>
                  <Label>Fim do gozo</Label>
                  <Input
                    type="date"
                    value={form.data_fim_gozo}
                    onChange={(e) => setForm((f) => ({ ...f, data_fim_gozo: e.target.value }))}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Dias de direito</Label>
                  <Input
                    type="number"
                    value={form.dias_direito}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, dias_direito: Number(e.target.value) }))
                    }
                  />
                </div>
                <div>
                  <Label>Dias vendidos (abono)</Label>
                  <Input
                    type="number"
                    value={form.dias_vendidos}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, dias_vendidos: Number(e.target.value) }))
                    }
                  />
                </div>
              </div>
              <div>
                <Label>Observações</Label>
                <Textarea
                  value={form.observacoes}
                  onChange={(e) => setForm((f) => ({ ...f, observacoes: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={salvar}>Salvar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Registros</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Funcionário</TableHead>
                <TableHead>Período aquisitivo</TableHead>
                <TableHead>Gozo</TableHead>
                <TableHead>Dias</TableHead>
                <TableHead>Status</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-slate-400 py-8">
                    Sem registros ainda.
                  </TableCell>
                </TableRow>
              )}
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.funcionarios?.nome ?? "—"}</TableCell>
                  <TableCell className="text-sm">
                    {fmt(r.periodo_aquisitivo_inicio)} → {fmt(r.periodo_aquisitivo_fim)}
                  </TableCell>
                  <TableCell className="text-sm">
                    {r.data_inicio_gozo
                      ? `${fmt(r.data_inicio_gozo)} → ${fmt(r.data_fim_gozo)}`
                      : "—"}
                  </TableCell>
                  <TableCell>
                    {r.dias_direito}
                    {r.dias_vendidos ? ` (-${r.dias_vendidos} venda)` : ""}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className={statusCor[r.status] || ""}>
                      {r.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {r.status === "programada" && (
                      <Button size="sm" variant="outline" onClick={() => aprovar(r.id)}>
                        Aprovar
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function fmt(d?: string | null) {
  return d ? new Date(d).toLocaleDateString("pt-BR") : "—";
}
