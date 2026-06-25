/**
 * VENDY360-DOC — Metas
 * Arquivo: src/routes/app/metas/index.tsx
 *
 * Definição e acompanhamento de metas por vendedor/loja.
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
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Target, Plus, RefreshCw, Trophy } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/metas/")({ component: MetasPage });

const fmt = (c: number) => `R$ ${((c || 0) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
const meses = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
const hoje = new Date();

function MetasPage() {
  const { tenantId } = useTenant();
  const [metasLojas, setMetasLojas] = useState<any[]>([]);
  const [metasVend, setMetasVend] = useState<any[]>([]);
  const [lojas, setLojas] = useState<any[]>([]);
  const [vendedores, setVendedores] = useState<any[]>([]);
  const [tab, setTab] = useState<"lojas" | "vendedores">("lojas");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ alvo_id: "", valor: "", mes: hoje.getMonth() + 1, ano: hoje.getFullYear() });

  const load = async () => {
    if (!tenantId) return;
    await supabase.rpc("recalc_metas_tenant" as any, { _tenant_id: tenantId });
    const [{ data: ml }, { data: mv }, { data: ls }, { data: fs }] = await Promise.all([
      supabase.from("metas_loja").select("*, lojas:loja_id(nome)").eq("tenant_id", tenantId).order("ano",{ascending:false}).order("mes",{ascending:false}),
      supabase.from("metas_vendedores").select("*, funcionarios:vendedor_id(nome)").eq("tenant_id", tenantId).order("ano",{ascending:false}).order("mes",{ascending:false}),
      supabase.from("lojas").select("id,nome").eq("tenant_id", tenantId),
      supabase.from("funcionarios").select("id,nome").eq("tenant_id", tenantId).eq("status","ativo"),
    ]);
    setMetasLojas(ml || []); setMetasVend(mv || []); setLojas(ls || []); setVendedores(fs || []);
  };

  useEffect(() => { load(); }, [tenantId]);

  const salvar = async () => {
    if (!tenantId || !form.alvo_id || !form.valor) { toast.error("Preencha todos os campos"); return; }
    const valor_meta = Math.round(parseFloat(form.valor) * 100);
    const tabela = tab === "lojas" ? "metas_loja" : "metas_vendedores";
    const payload: any = { tenant_id: tenantId, mes: form.mes, ano: form.ano, valor_meta, valor_realizado: 0 };
    if (tab === "lojas") payload.loja_id = form.alvo_id; else payload.vendedor_id = form.alvo_id;
    const { error } = await supabase.from(tabela).insert(payload);
    if (error) toast.error(error.message);
    else { toast.success("Meta cadastrada!"); setOpen(false); setForm({ alvo_id: "", valor: "", mes: hoje.getMonth() + 1, ano: hoje.getFullYear() }); load(); }
  };

  const itens = tab === "lojas" ? metasLojas : metasVend;

  const totalMeta = itens.reduce((s, m) => s + (m.valor_meta || 0), 0);
  const totalReal = itens.reduce((s, m) => s + (m.valor_realizado || 0), 0);
  const progressoGeral = totalMeta > 0 ? Math.min(100, (totalReal / totalMeta) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-2"><Target className="w-7 h-7 text-blue-600" /> Metas</h1>
          <p className="text-slate-500 font-bold text-sm mt-1">Acompanhe o desempenho de lojas e vendedores</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={load}><RefreshCw className="w-4 h-4 mr-2" />Recalcular</Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="w-4 h-4 mr-2" />Nova meta</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Nova meta de {tab === "lojas" ? "loja" : "vendedor"}</DialogTitle></DialogHeader>
              <div className="space-y-4 py-2">
                <div>
                  <Label>{tab === "lojas" ? "Loja" : "Vendedor"}</Label>
                  <Select value={form.alvo_id} onValueChange={v => setForm({...form, alvo_id: v})}>
                    <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                    <SelectContent>
                      {(tab === "lojas" ? lojas : vendedores).map(x => <SelectItem key={x.id} value={x.id}>{x.nome}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Mês</Label>
                    <Select value={String(form.mes)} onValueChange={v => setForm({...form, mes: parseInt(v)})}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{meses.map((m,i) => <SelectItem key={i} value={String(i+1)}>{m}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Ano</Label>
                    <Input type="number" value={form.ano} onChange={e => setForm({...form, ano: parseInt(e.target.value)})} />
                  </div>
                </div>
                <div>
                  <Label>Valor meta (R$)</Label>
                  <Input type="number" placeholder="50000" value={form.valor} onChange={e => setForm({...form, valor: e.target.value})} />
                </div>
              </div>
              <DialogFooter><Button onClick={salvar}>Salvar</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Atingimento geral</p>
              <p className="text-3xl font-black mt-1">{fmt(totalReal)} <span className="text-base text-slate-400">/ {fmt(totalMeta)}</span></p>
            </div>
            <div className="text-right">
              <p className="text-4xl font-black text-blue-600">{progressoGeral.toFixed(0)}%</p>
              {progressoGeral >= 100 && <Trophy className="w-6 h-6 text-amber-500 inline" />}
            </div>
          </div>
          <Progress value={progressoGeral} className="h-3" />
        </CardContent>
      </Card>

      <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
        <TabsList><TabsTrigger value="lojas">Lojas</TabsTrigger><TabsTrigger value="vendedores">Vendedores</TabsTrigger></TabsList>
        <TabsContent value={tab} className="mt-4">
          {itens.length === 0 ? (
            <Card><CardContent className="p-12 text-center text-slate-400 font-bold">Nenhuma meta cadastrada</CardContent></Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {itens.map(m => {
                const pct = m.valor_meta > 0 ? Math.min(100, (m.valor_realizado / m.valor_meta) * 100) : 0;
                const nome = tab === "lojas" ? m.lojas?.nome : m.funcionarios?.nome;
                return (
                  <Card key={m.id}>
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <p className="font-black text-base">{nome || "—"}</p>
                          <p className="text-xs font-bold text-slate-400">{meses[m.mes - 1]}/{m.ano}</p>
                        </div>
                        <p className={`text-2xl font-black ${pct >= 100 ? "text-emerald-600" : pct >= 70 ? "text-blue-600" : "text-amber-600"}`}>{pct.toFixed(0)}%</p>
                      </div>
                      <Progress value={pct} className="h-2 mb-2" />
                      <p className="text-xs text-slate-500 font-bold">{fmt(m.valor_realizado || 0)} de {fmt(m.valor_meta)}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
