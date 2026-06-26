/**
 * VENDY360-DOC — Calendário Fiscal
 * Arquivo: src/routes/app/fiscal.calendario.tsx
 *
 * Datas de obrigações fiscais com alertas.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CalendarClock, Plus, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/fiscal/calendario")({ component: CalendarioFiscal });

function CalendarioFiscal() {
  const { tenantId } = useTenant();
  const [rows, setRows] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ nome_imposto: "", competencia: "", data_vencimento: "", valor: "" });

  async function load() {
    if (!tenantId) return;
    const { data } = await supabase.from("impostos_vencimentos").select("*").eq("tenant_id", tenantId).order("data_vencimento");
    setRows(data || []);
  }
  useEffect(() => { load(); }, [tenantId]);

  async function salvar() {
    if (!tenantId || !form.nome_imposto || !form.data_vencimento) return toast.error("Nome e vencimento obrigatórios");
    const { error } = await supabase.from("impostos_vencimentos").insert({
      tenant_id: tenantId,
      nome_imposto: form.nome_imposto,
      competencia: form.competencia || null,
      data_vencimento: form.data_vencimento,
      valor: form.valor ? Number(form.valor) : null,
      status: "pendente",
    });
    if (error) return toast.error(error.message);
    toast.success("Vencimento registrado"); setOpen(false);
    setForm({ nome_imposto: "", competencia: "", data_vencimento: "", valor: "" });
    load();
  }

  async function marcarPago(id: string) {
    await supabase.from("impostos_vencimentos").update({ status: "pago", pago_em: new Date().toISOString().slice(0, 10) }).eq("id", id);
    toast.success("Marcado como pago"); load();
  }

  const hoje = new Date().toISOString().slice(0, 10);
  const agrupado = useMemo(() => {
    const pendentes = rows.filter(r => r.status !== "pago");
    const vencidos = pendentes.filter(r => r.data_vencimento < hoje);
    const proximos = pendentes.filter(r => r.data_vencimento >= hoje);
    const pagos = rows.filter(r => r.status === "pago");
    const totalPend = pendentes.reduce((s, r) => s + Number(r.valor || 0), 0);
    return { vencidos, proximos, pagos, totalPend };
  }, [rows]);

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-black flex items-center gap-3"><CalendarClock className="w-8 h-8 text-sky-600" /> Calendário Fiscal</h1>
          <p className="text-slate-500 text-sm">DAS, DARF, SIMPLES e demais vencimentos com alertas automáticos</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button className="gap-2"><Plus className="w-4 h-4" /> Novo Vencimento</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Novo vencimento</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div><Label>Imposto</Label><Input value={form.nome_imposto} onChange={e => setForm(f => ({ ...f, nome_imposto: e.target.value }))} placeholder="Ex: DAS Simples Nacional" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Competência</Label><Input type="month" value={form.competencia} onChange={e => setForm(f => ({ ...f, competencia: e.target.value ? `${e.target.value}-01` : "" }))} /></div>
                <div><Label>Vencimento</Label><Input type="date" value={form.data_vencimento} onChange={e => setForm(f => ({ ...f, data_vencimento: e.target.value }))} /></div>
              </div>
              <div><Label>Valor (R$)</Label><Input type="number" value={form.valor} onChange={e => setForm(f => ({ ...f, valor: e.target.value }))} /></div>
            </div>
            <DialogFooter><Button onClick={salvar}>Salvar</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KPI label="Vencidos" value={agrupado.vencidos.length} cor="text-rose-600" />
        <KPI label="Próximos 30 dias" value={agrupado.proximos.length} cor="text-amber-600" />
        <KPI label="Total pendente" value={`R$ ${agrupado.totalPend.toFixed(2)}`} cor="text-indigo-600" />
      </div>

      <SecaoTab titulo="🔴 Vencidos" rows={agrupado.vencidos} onPagar={marcarPago} hoje={hoje} />
      <SecaoTab titulo="🟡 Próximos" rows={agrupado.proximos} onPagar={marcarPago} hoje={hoje} />
      <SecaoTab titulo="✅ Pagos" rows={agrupado.pagos} onPagar={marcarPago} hoje={hoje} />
    </div>
  );
}

function KPI({ label, value, cor }: { label: string; value: number | string; cor: string }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="text-sm text-slate-500">{label}</div>
        <div className={`text-3xl font-black ${cor}`}>{value}</div>
      </CardContent>
    </Card>
  );
}

function SecaoTab({ titulo, rows, onPagar, hoje }: { titulo: string; rows: any[]; onPagar: (id: string) => void; hoje: string }) {
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">{titulo} <span className="text-slate-400 text-sm font-normal">({rows.length})</span></CardTitle></CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Imposto</TableHead>
              <TableHead>Competência</TableHead>
              <TableHead>Vencimento</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-slate-400 py-6">—</TableCell></TableRow>}
            {rows.map(r => {
              const venc = r.data_vencimento;
              const diasFalt = Math.ceil((new Date(venc).getTime() - new Date(hoje).getTime()) / 86400000);
              return (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.nome_imposto}</TableCell>
                  <TableCell className="text-sm">{r.competencia ? new Date(r.competencia).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }) : "—"}</TableCell>
                  <TableCell className="text-sm">
                    {new Date(venc).toLocaleDateString("pt-BR")}
                    {r.status !== "pago" && (
                      <span className={`ml-2 text-xs ${diasFalt < 0 ? "text-rose-600 font-semibold" : "text-slate-400"}`}>
                        {diasFalt < 0 ? `há ${Math.abs(diasFalt)}d` : diasFalt === 0 ? "hoje" : `em ${diasFalt}d`}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>{r.valor ? `R$ ${Number(r.valor).toFixed(2)}` : "—"}</TableCell>
                  <TableCell>
                    {r.status === "pago"
                      ? <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">Pago</Badge>
                      : <Badge variant="secondary" className="bg-amber-100 text-amber-700">Pendente</Badge>}
                  </TableCell>
                  <TableCell>{r.status !== "pago" && <Button size="sm" variant="outline" className="gap-1" onClick={() => onPagar(r.id)}><CheckCircle2 className="w-3 h-3" /> Pago</Button>}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
