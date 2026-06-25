/**
 * VENDY360-DOC — Segmentos de Clientes
 * Arquivo: src/routes/app/crm.segmentos.tsx
 *
 * Criação e gestão de segmentos personalizados.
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
import { Users, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/crm/segmentos")({ component: SegmentosPage });

function SegmentosPage() {
  const { tenantId } = useTenant();
  const [segs, setSegs] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ nome: "", descricao: "", cor: "#1D9E75", tipo: "manual" });

  async function load() {
    if (!tenantId) return;
    const { data } = await supabase.from("segmentos").select("*").eq("tenant_id", tenantId).order("created_at", { ascending: false });
    setSegs(data || []);
  }
  useEffect(() => { load(); }, [tenantId]);

  async function salvar() {
    if (!tenantId || !form.nome) return toast.error("Nome obrigatório");
    const { error } = await supabase.from("segmentos").insert({ ...form, tenant_id: tenantId });
    if (error) return toast.error(error.message);
    toast.success("Segmento criado"); setOpen(false); setForm({ nome: "", descricao: "", cor: "#1D9E75", tipo: "manual" }); load();
  }
  async function remover(id: string) { await supabase.from("segmentos").delete().eq("id", id); load(); }

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black flex items-center gap-3"><Users className="w-8 h-8 text-emerald-600" /> Segmentos de Clientes</h1>
          <p className="text-slate-500 text-sm">Organize sua base em grupos para campanhas direcionadas</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button className="gap-2"><Plus className="w-4 h-4" /> Novo Segmento</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Novo segmento</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div><Label>Nome</Label><Input value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} /></div>
              <div><Label>Descrição</Label><Textarea value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))} /></div>
              <div><Label>Cor</Label><Input type="color" value={form.cor} onChange={e => setForm(f => ({ ...f, cor: e.target.value }))} className="w-24 h-10" /></div>
            </div>
            <DialogFooter><Button onClick={salvar}>Criar</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {segs.map(s => (
          <Card key={s.id} className="border-l-4" style={{ borderLeftColor: s.cor }}>
            <CardHeader className="flex flex-row items-start justify-between">
              <div><CardTitle className="text-lg">{s.nome}</CardTitle><p className="text-xs text-slate-500 mt-1">{s.tipo === "manual" ? "Manual" : "Dinâmico"}</p></div>
              <Button variant="ghost" size="icon" onClick={() => remover(s.id)}><Trash2 className="w-4 h-4 text-red-500" /></Button>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-600">{s.descricao || "—"}</p>
              <p className="text-3xl font-black mt-4">{s.total_clientes || 0} <span className="text-xs font-normal text-slate-500">clientes</span></p>
            </CardContent>
          </Card>
        ))}
        {segs.length === 0 && <p className="text-slate-400 col-span-3 text-center py-8">Nenhum segmento criado ainda</p>}
      </div>
    </div>
  );
}
