/**
 * VENDY360-DOC — Templates NPS
 * Arquivo: src/routes/app/nps.templates.tsx
 *
 * Edição dos templates de mensagem de pesquisa NPS.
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { IconStar, IconPlus, IconTrash } from "@tabler/icons-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/nps/templates")({ component: NpsTemplatesPage });

function NpsTemplatesPage() {
  const { tenantId } = useTenant();
  const [tpls, setTpls] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ nome: "", contexto: "pos_venda", pergunta: "De 0 a 10, qual a chance de você recomendar nossa loja?", pergunta_complementar: "", mensagem_agradecimento: "Obrigado pelo seu feedback!", delay_horas: 48 });

  async function load() {
    if (!tenantId) return;
    const { data } = await supabase.from("nps_templates").select("*").eq("tenant_id", tenantId).order("created_at", { ascending: false });
    setTpls(data || []);
  }
  useEffect(() => { load(); }, [tenantId]);

  async function salvar() {
    if (!tenantId || !form.nome) return toast.error("Nome obrigatório");
    const { error } = await supabase.from("nps_templates").insert({ ...form, tenant_id: tenantId });
    if (error) return toast.error(error.message);
    toast.success("Template criado"); setOpen(false); load();
  }
  async function toggle(id: string, ativo: boolean) { await supabase.from("nps_templates").update({ ativo: !ativo }).eq("id", id); load(); }
  async function remover(id: string) { await supabase.from("nps_templates").delete().eq("id", id); load(); }

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold flex items-center gap-3"><IconStar className="text-amber-500" size={32} /> Templates de NPS</h1>
          <p className="text-slate-500 text-sm">Personalize as pesquisas de satisfação enviadas aos clientes</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button className="gap-2"><IconPlus size={16} /> Novo Template</Button></DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Novo template NPS</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Nome</Label><Input value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} /></div>
              <div><Label>Contexto</Label>
                <Select value={form.contexto} onValueChange={v => setForm(f => ({ ...f, contexto: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pos_venda">Após venda</SelectItem>
                    <SelectItem value="pos_atendimento">Após atendimento</SelectItem>
                    <SelectItem value="pos_entrega">Após entrega</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Pergunta principal</Label><Textarea value={form.pergunta} onChange={e => setForm(f => ({ ...f, pergunta: e.target.value }))} /></div>
              <div><Label>Pergunta complementar</Label><Textarea value={form.pergunta_complementar} onChange={e => setForm(f => ({ ...f, pergunta_complementar: e.target.value }))} /></div>
              <div><Label>Mensagem de agradecimento</Label><Input value={form.mensagem_agradecimento} onChange={e => setForm(f => ({ ...f, mensagem_agradecimento: e.target.value }))} /></div>
              <div><Label>Enviar após (horas)</Label><Input type="number" value={form.delay_horas} onChange={e => setForm(f => ({ ...f, delay_horas: +e.target.value }))} /></div>
            </div>
            <DialogFooter><Button onClick={salvar}>Criar</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tpls.map(t => (
          <Card key={t.id}>
            <CardHeader className="flex flex-row items-start justify-between">
              <div>
                <CardTitle className="text-lg">{t.nome}</CardTitle>
                <Badge variant="secondary" className="mt-1">{t.contexto.replace("_", " ")}</Badge>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={t.ativo} onCheckedChange={() => toggle(t.id, t.ativo)} />
                <Button variant="ghost" size="icon" onClick={() => remover(t.id)}><IconTrash className="text-red-500" size={16} /></Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-sm italic text-slate-600">"{t.pergunta}"</p>
              <p className="text-xs text-slate-400">Enviar após {t.delay_horas}h</p>
            </CardContent>
          </Card>
        ))}
        {tpls.length === 0 && <p className="text-slate-400 col-span-2 text-center py-8">Nenhum template criado</p>}
      </div>
    </div>
  );
}
