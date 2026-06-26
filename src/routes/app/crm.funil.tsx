/**
 * VENDY360-DOC — Funil de Vendas
 * Arquivo: src/routes/app/crm.funil.tsx
 *
 * Pipeline kanban de oportunidades por etapa.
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { GitBranch, Plus, GripVertical } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/crm/funil")({ component: FunilKanban });

type Etapa = { id: string; nome: string; ordem: number; cor: string | null };
type Op = { id: string; titulo: string; descricao: string | null; valor_estimado: number | null; prioridade: string | null; etapa_id: string | null; cliente_id: string | null };

function FunilKanban() {
  const { tenantId } = useTenant();
  const [etapas, setEtapas] = useState<Etapa[]>([]);
  const [ops, setOps] = useState<Op[]>([]);
  const [open, setOpen] = useState(false);
  const [openEtapa, setOpenEtapa] = useState(false);
  const [drag, setDrag] = useState<string | null>(null);
  const [form, setForm] = useState({ titulo: "", descricao: "", valor_estimado: "", prioridade: "media", etapa_id: "" });
  const [etapaForm, setEtapaForm] = useState({ nome: "", cor: "#6366f1" });

  async function load() {
    if (!tenantId) return;
    const [e, o] = await Promise.all([
      supabase.from("crm_funil_etapas").select("*").eq("tenant_id", tenantId).order("ordem"),
      supabase.from("crm_oportunidades").select("*").eq("tenant_id", tenantId).order("ordem_na_etapa"),
    ]);
    setEtapas((e.data as Etapa[]) || []);
    setOps((o.data as Op[]) || []);
  }
  useEffect(() => { load(); }, [tenantId]);

  async function criarEtapa() {
    if (!tenantId || !etapaForm.nome) return;
    const ordem = (etapas[etapas.length - 1]?.ordem ?? -1) + 1;
    const { error } = await supabase.from("crm_funil_etapas").insert({ tenant_id: tenantId, nome: etapaForm.nome, cor: etapaForm.cor, ordem });
    if (error) return toast.error(error.message);
    toast.success("Etapa criada");
    setOpenEtapa(false); setEtapaForm({ nome: "", cor: "#6366f1" }); load();
  }

  async function criarOp() {
    if (!tenantId || !form.titulo || !form.etapa_id) return toast.error("Título e etapa obrigatórios");
    const { error } = await supabase.from("crm_oportunidades").insert({
      tenant_id: tenantId, titulo: form.titulo, descricao: form.descricao || null,
      valor_estimado: form.valor_estimado ? Number(form.valor_estimado) : null,
      prioridade: form.prioridade, etapa_id: form.etapa_id, status: "aberta",
    });
    if (error) return toast.error(error.message);
    toast.success("Oportunidade criada"); setOpen(false);
    setForm({ titulo: "", descricao: "", valor_estimado: "", prioridade: "media", etapa_id: "" });
    load();
  }

  async function moverOp(opId: string, etapaId: string) {
    await supabase.from("crm_oportunidades").update({ etapa_id: etapaId }).eq("id", opId);
    load();
  }

  const prioCor: Record<string, string> = { alta: "bg-rose-100 text-rose-700", media: "bg-amber-100 text-amber-700", baixa: "bg-slate-100 text-slate-600" };

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-black flex items-center gap-3"><GitBranch className="w-8 h-8 text-indigo-600" /> Funil de Oportunidades</h1>
          <p className="text-slate-500 text-sm">Arraste os cards entre as etapas para movimentar o pipeline</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={openEtapa} onOpenChange={setOpenEtapa}>
            <DialogTrigger asChild><Button variant="outline" className="gap-2"><Plus className="w-4 h-4" /> Nova Etapa</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Nova etapa do funil</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div><Label>Nome</Label><Input value={etapaForm.nome} onChange={e => setEtapaForm(f => ({ ...f, nome: e.target.value }))} placeholder="Ex: Lead, Contato, Proposta…" /></div>
                <div><Label>Cor</Label><Input type="color" value={etapaForm.cor} onChange={e => setEtapaForm(f => ({ ...f, cor: e.target.value }))} className="h-10 w-24" /></div>
              </div>
              <DialogFooter><Button onClick={criarEtapa}>Criar etapa</Button></DialogFooter>
            </DialogContent>
          </Dialog>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button className="gap-2"><Plus className="w-4 h-4" /> Nova Oportunidade</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Nova oportunidade</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div><Label>Título</Label><Input value={form.titulo} onChange={e => setForm(f => ({ ...f, titulo: e.target.value }))} /></div>
                <div><Label>Descrição</Label><Textarea value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Valor estimado (R$)</Label><Input type="number" value={form.valor_estimado} onChange={e => setForm(f => ({ ...f, valor_estimado: e.target.value }))} /></div>
                  <div>
                    <Label>Prioridade</Label>
                    <Select value={form.prioridade} onValueChange={v => setForm(f => ({ ...f, prioridade: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="alta">Alta</SelectItem>
                        <SelectItem value="media">Média</SelectItem>
                        <SelectItem value="baixa">Baixa</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label>Etapa inicial</Label>
                  <Select value={form.etapa_id} onValueChange={v => setForm(f => ({ ...f, etapa_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Escolha…" /></SelectTrigger>
                    <SelectContent>{etapas.map(e => <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter><Button onClick={criarOp}>Criar</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {etapas.length === 0 ? (
        <Card><CardContent className="py-16 text-center text-slate-500">Crie sua primeira etapa para começar a estruturar seu funil.</CardContent></Card>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {etapas.map(et => {
            const cardsEt = ops.filter(o => o.etapa_id === et.id);
            const total = cardsEt.reduce((s, o) => s + (o.valor_estimado || 0), 0);
            return (
              <div key={et.id} className="min-w-[300px] flex-1"
                onDragOver={e => e.preventDefault()}
                onDrop={() => { if (drag) { moverOp(drag, et.id); setDrag(null); } }}>
                <Card className="bg-slate-50 border-dashed">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full" style={{ background: et.cor || "#94a3b8" }} />
                      <CardTitle className="text-sm font-bold uppercase tracking-wide">{et.nome}</CardTitle>
                      <Badge variant="secondary" className="ml-auto">{cardsEt.length}</Badge>
                    </div>
                    <p className="text-xs text-slate-500">R$ {total.toFixed(2)} em pipeline</p>
                  </CardHeader>
                  <CardContent className="space-y-2 min-h-[120px]">
                    {cardsEt.map(op => (
                      <div key={op.id} draggable onDragStart={() => setDrag(op.id)}
                        className="bg-white rounded-lg p-3 shadow-sm border cursor-grab active:cursor-grabbing hover:shadow-md transition">
                        <div className="flex items-start gap-2">
                          <GripVertical className="w-4 h-4 text-slate-300 mt-0.5 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm">{op.titulo}</p>
                            {op.descricao && <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{op.descricao}</p>}
                            <div className="flex items-center gap-2 mt-2">
                              {op.valor_estimado != null && <span className="text-xs font-semibold text-emerald-700">R$ {op.valor_estimado.toFixed(2)}</span>}
                              {op.prioridade && <Badge className={`text-[10px] ${prioCor[op.prioridade] || ""}`} variant="secondary">{op.prioridade}</Badge>}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
