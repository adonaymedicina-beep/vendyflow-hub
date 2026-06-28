/**
 * VENDY360-DOC — Automações de Mensagens
 * Arquivo: src/routes/app/automacoes.tsx
 *
 * Edição dos gatilhos automáticos (pós-venda, aniversário, recuperação) e templates.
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
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { IconBolt, IconPlus, IconPencil, IconTrash, IconMessage } from "@tabler/icons-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/automacoes")({ component: AutomacoesPage });

const GATILHOS: Record<string, { label: string; descricao: string }> = {
  pos_venda: { label: "Pós-venda", descricao: "Enviada X dias após uma venda finalizada" },
  aniversario: { label: "Aniversário do cliente", descricao: "Enviada no dia do aniversário" },
  cliente_inativo: { label: "Cliente inativo", descricao: "Quando o cliente não compra há X dias" },
  carrinho_abandonado: { label: "Carrinho abandonado", descricao: "Cliente iniciou compra mas não finalizou" },
  pos_atendimento: { label: "Pós-atendimento", descricao: "Após um atendimento no CRM" },
  boas_vindas: { label: "Boas-vindas", descricao: "Quando um novo cliente é cadastrado" },
  pedido_pronto: { label: "Encomenda pronta", descricao: "Quando uma encomenda fica pronta" },
};

const VARIAVEIS = ["{{nome}}", "{{primeiro_nome}}", "{{loja}}", "{{ultima_compra}}", "{{valor}}", "{{link}}"];

type Automacao = {
  id: string;
  nome: string;
  gatilho: string;
  mensagem: string;
  ativa: boolean;
  delay_dias: number;
};

const VAZIA: Omit<Automacao, "id"> = {
  nome: "",
  gatilho: "pos_venda",
  mensagem: "Olá {{primeiro_nome}}! 💚\n\nObrigado por comprar na {{loja}}. Esperamos que esteja amando sua nova peça!",
  ativa: true,
  delay_dias: 2,
};

function AutomacoesPage() {
  const { tenantId } = useTenant();
  const [lista, setLista] = useState<Automacao[]>([]);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Automacao | null>(null);
  const [form, setForm] = useState<Omit<Automacao, "id">>(VAZIA);

  const load = async () => {
    if (!tenantId) return;
    const { data } = await supabase
      .from("automacoes")
      .select("*")
      .eq("tenant_id", tenantId)
      .order("created_at", { ascending: false });
    setLista((data as any) || []);
  };

  useEffect(() => { load(); }, [tenantId]);

  const abrirNovo = () => { setEdit(null); setForm(VAZIA); setOpen(true); };
  const abrirEditar = (a: Automacao) => {
    setEdit(a);
    setForm({ nome: a.nome, gatilho: a.gatilho, mensagem: a.mensagem, ativa: a.ativa, delay_dias: a.delay_dias ?? 0 });
    setOpen(true);
  };

  const salvar = async () => {
    if (!tenantId) return;
    if (!form.nome.trim() || !form.mensagem.trim()) { toast.error("Preencha nome e mensagem"); return; }
    if (edit) {
      const { error } = await supabase.from("automacoes").update(form).eq("id", edit.id);
      if (error) return toast.error(error.message);
      toast.success("Automação atualizada");
    } else {
      const { error } = await supabase.from("automacoes").insert({ ...form, tenant_id: tenantId });
      if (error) return toast.error(error.message);
      toast.success("Automação criada");
    }
    setOpen(false); load();
  };

  const excluir = async (id: string) => {
    if (!confirm("Excluir esta automação?")) return;
    const { error } = await supabase.from("automacoes").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Excluída"); load();
  };

  const toggleAtiva = async (a: Automacao) => {
    await supabase.from("automacoes").update({ ativa: !a.ativa }).eq("id", a.id);
    load();
  };

  const insVariavel = (v: string) => setForm(f => ({ ...f, mensagem: f.mensagem + " " + v }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-violet-100 rounded-2xl flex items-center justify-center text-violet-600">
            <IconBolt size={24} />
          </div>
          <div>
            <h1 className="text-3xl font-semibold">Automações de mensagens</h1>
            <p className="text-slate-500 font-semibold text-sm">Edite os textos enviados automaticamente para seus clientes</p>
          </div>
        </div>
        <Button onClick={abrirNovo} className="gap-2"><IconPlus size={16} /> Nova automação</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {lista.length === 0 && (
          <Card className="col-span-full">
            <CardContent className="p-10 text-center">
              <IconMessage className="text-slate-300 mx-auto mb-3" size={40} />
              <p className="font-semibold text-slate-600">Nenhuma automação criada ainda</p>
              <p className="text-sm text-slate-400 mt-1">Crie a primeira para começar a enviar mensagens automáticas.</p>
            </CardContent>
          </Card>
        )}
        {lista.map(a => (
          <Card key={a.id} className="hover:shadow-lg transition">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-base truncate">{a.nome}</CardTitle>
                  <Badge variant="secondary" className="mt-1.5 font-semibold text-xs">
                    {GATILHOS[a.gatilho]?.label || a.gatilho}
                  </Badge>
                </div>
                <Switch checked={a.ativa} onCheckedChange={() => toggleAtiva(a)} />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="text-xs text-slate-600 line-clamp-3 bg-slate-50 rounded-lg p-3 mb-3 whitespace-pre-wrap">{a.mensagem}</p>
              {a.delay_dias > 0 && <p className="text-xs text-slate-400 mb-3">⏱ Envia após {a.delay_dias} dia(s)</p>}
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="flex-1 gap-1" onClick={() => abrirEditar(a)}>
                  <IconPencil className="w-3.5 h-3.5" /> Editar
                </Button>
                <Button size="sm" variant="ghost" className="text-rose-500 hover:text-rose-700" onClick={() => excluir(a.id)}>
                  <IconTrash className="w-3.5 h-3.5" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{edit ? "Editar automação" : "Nova automação"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nome interno</Label>
              <Input value={form.nome} onChange={e => setForm({ ...form, nome: e.target.value })} placeholder="Ex: Agradecimento pós-venda" />
            </div>
            <div>
              <Label>Quando enviar (gatilho)</Label>
              <Select value={form.gatilho} onValueChange={v => setForm({ ...form, gatilho: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(GATILHOS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-slate-400 mt-1">{GATILHOS[form.gatilho]?.descricao}</p>
            </div>
            <div>
              <Label>Atraso em dias</Label>
              <Input type="number" min={0} value={form.delay_dias} onChange={e => setForm({ ...form, delay_dias: parseInt(e.target.value) || 0 })} />
            </div>
            <div>
              <Label>Mensagem</Label>
              <Textarea rows={6} value={form.mensagem} onChange={e => setForm({ ...form, mensagem: e.target.value })} className="font-mono text-sm" />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {VARIAVEIS.map(v => (
                  <button key={v} onClick={() => insVariavel(v)} className="text-xs px-2 py-1 rounded bg-slate-100 hover:bg-violet-100 text-slate-600 font-mono">
                    {v}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="font-semibold text-sm">Automação ativa</p>
                <p className="text-xs text-slate-400">Desative para pausar os envios sem perder a configuração</p>
              </div>
              <Switch checked={form.ativa} onCheckedChange={v => setForm({ ...form, ativa: v })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={salvar}>{edit ? "Salvar" : "Criar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
