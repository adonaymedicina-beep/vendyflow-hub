/**
 * VENDY360-DOC — Lu Bot — Números / Credenciais Z-API
 * Arquivo: src/routes/app/lubot.numeros.tsx
 *
 * Gerenciamento de instâncias/números WhatsApp conectados via Z-API.
 * Aqui o usuário cadastra Instance ID, Token e Client-Token (credenciais Z-API),
 * vincula a uma loja, liga/desliga a IA e obtém o webhook para colar na Z-API.
 */

import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  listarInstancias,
  toggleIaInstancia,
  atualizarModoInstancia,
  upsertInstanciaZapi,
  excluirInstanciaZapi,
  listarLojasParaZapi,
} from "@/lib/lubot/instances.functions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Copy, Bot, Phone, Store, Webhook, Plus, Pencil, Trash2, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { PlanGate } from "@/components/PlanGate";

export const Route = createFileRoute("/app/lubot/numeros")({
  component: () => (
    <PlanGate feature="lubot_vendas_wpp" featureName="Números WhatsApp + IA">
      <NumerosPage />
    </PlanGate>
  ),
});

type FormState = {
  id?: string;
  loja_id: string | null;
  instance_id: string;
  token: string;
  client_token: string;
  numero_whatsapp: string;
};

const emptyForm: FormState = {
  loja_id: null,
  instance_id: "",
  token: "",
  client_token: "",
  numero_whatsapp: "",
};

function NumerosPage() {
  const qc = useQueryClient();
  const fetchInstancias = useServerFn(listarInstancias);
  const fetchLojas = useServerFn(listarLojasParaZapi);
  const fnToggle = useServerFn(toggleIaInstancia);
  const fnModo = useServerFn(atualizarModoInstancia);
  const fnUpsert = useServerFn(upsertInstanciaZapi);
  const fnDelete = useServerFn(excluirInstanciaZapi);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);

  const { data: instancias = [], isLoading } = useQuery({
    queryKey: ["lubot-instancias"],
    queryFn: () => fetchInstancias(),
  });

  const { data: lojas = [] } = useQuery({
    queryKey: ["lubot-lojas-zapi"],
    queryFn: () => fetchLojas(),
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["lubot-instancias"] });

  // Sem onError essas mutations falhavam em silêncio: o switch voltava sozinho
  // ao estado anterior no refetch e o operador não recebia nenhuma explicação.
  const toggle = useMutation({
    mutationFn: (vars: { id: string; ia_ativa: boolean }) => fnToggle({ data: vars }),
    onSuccess: invalidate,
    onError: (e: any) => toast.error(e?.message ?? "Não foi possível alterar a IA deste número"),
  });
  const modoM = useMutation({
    mutationFn: (vars: { id: string; modo: "vendas" | "atendimento" | "ambos" }) =>
      fnModo({ data: vars }),
    onSuccess: invalidate,
    onError: (e: any) => toast.error(e?.message ?? "Não foi possível alterar o modo"),
  });
  const upsertM = useMutation({
    mutationFn: (vars: FormState) => fnUpsert({ data: vars }),
    onSuccess: () => {
      invalidate();
      setDialogOpen(false);
      setForm(emptyForm);
      toast.success("Credenciais Z-API salvas");
    },
    onError: (e: any) => toast.error(e?.message ?? "Erro ao salvar"),
  });
  const deleteM = useMutation({
    mutationFn: (id: string) => fnDelete({ data: { id } }),
    onSuccess: () => {
      invalidate();
      toast.success("Instância removida");
    },
    onError: (e: any) => toast.error(e?.message ?? "Não foi possível remover a instância"),
  });

  const copy = (txt: string) => {
    navigator.clipboard.writeText(txt);
    toast.success("Copiado!");
  };

  const openNew = () => {
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (inst: any) => {
    setForm({
      id: inst.id,
      loja_id: inst.loja_id ?? null,
      instance_id: inst.instance_id ?? "",
      token: "",
      client_token: "",
      numero_whatsapp: inst.numero_whatsapp ?? "",
    });
    setDialogOpen(true);
  };

  const submit = () => {
    if (!form.instance_id || (!form.id && (!form.token || !form.client_token))) {
      toast.error("Preencha Instance ID, Token e Client-Token");
      return;
    }
    upsertM.mutate(form);
  };

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
            <Bot className="w-8 h-8 text-blue-600" /> Números WhatsApp · Z-API
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Cadastre suas credenciais Z-API (Instance ID, Token, Client-Token) e vincule à loja.
          </p>
        </div>
        <Button onClick={openNew} className="gap-2">
          <Plus className="w-4 h-4" /> Nova instância
        </Button>
      </header>

      {isLoading && <p className="text-sm text-slate-500">Carregando...</p>}

      {!isLoading && instancias.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-slate-500">
            Nenhuma instância Z-API cadastrada. Clique em <b>Nova instância</b> para começar.
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4">
        {instancias.map((inst: any) => (
          <Card key={inst.id} className="border-slate-100">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Store className="w-4 h-4 text-blue-600" />
                {inst.loja_nome || "Sem loja vinculada"}
              </CardTitle>
              <div className="flex items-center gap-2">
                <Badge variant={inst.is_active ? "default" : "secondary"}>
                  {inst.is_active ? "Conectado" : "Offline"}
                </Badge>
                <Button size="icon" variant="outline" onClick={() => openEdit(inst)}>
                  <Pencil className="w-4 h-4" />
                </Button>
                <Button
                  size="icon"
                  variant="outline"
                  onClick={() => {
                    if (confirm("Remover esta instância?")) deleteM.mutate(inst.id);
                  }}
                >
                  <Trash2 className="w-4 h-4 text-red-600" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    <Phone className="w-3 h-3 inline mr-1" /> Número
                  </label>
                  <p className="text-sm font-bold">{inst.numero_whatsapp || "—"}</p>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    <KeyRound className="w-3 h-3 inline mr-1" /> Instance ID
                  </label>
                  <p className="text-xs font-mono text-slate-600 break-all">{inst.instance_id}</p>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50">
                <div>
                  <p className="text-sm font-black">IA Lu-Bot ativa</p>
                  <p className="text-xs text-slate-500">Responde automaticamente neste número</p>
                </div>
                <Switch
                  checked={inst.ia_ativa}
                  onCheckedChange={(v) => toggle.mutate({ id: inst.id, ia_ativa: v })}
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Modo de operação
                </label>
                <Select
                  value={inst.modo}
                  onValueChange={(v) => modoM.mutate({ id: inst.id, modo: v as any })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ambos">Vendas + Atendimento</SelectItem>
                    <SelectItem value="vendas">Apenas Vendas</SelectItem>
                    <SelectItem value="atendimento">Apenas Atendimento</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  <Webhook className="w-3 h-3 inline mr-1" /> Webhook (cole na Z-API)
                </label>
                {inst.webhook_url ? (
                  <>
                    <div className="flex gap-2">
                      <Input value={inst.webhook_url} readOnly className="font-mono text-xs" />
                      <Button size="icon" variant="outline" onClick={() => copy(inst.webhook_url)}>
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                    <p className="text-[10px] text-slate-400">
                      Na Z-API, cole este mesmo endereço em <b>Ao receber</b>,{" "}
                      <b>Receber status da mensagem</b> e <b>Ao desconectar</b>. Ele contém um
                      segredo: não compartilhe.
                    </p>
                  </>
                ) : (
                  <p className="text-[10px] text-slate-400">
                    Apenas administradores veem o endereço do webhook.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{form.id ? "Editar instância Z-API" : "Nova instância Z-API"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold">Loja</label>
              <Select
                value={form.loja_id ?? "none"}
                onValueChange={(v) => setForm({ ...form, loja_id: v === "none" ? null : v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem loja</SelectItem>
                  {(lojas as any[]).map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold">Instance ID</label>
              <Input
                value={form.instance_id}
                onChange={(e) => setForm({ ...form, instance_id: e.target.value })}
                placeholder="3E1..."
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold">Token</label>
              <Input
                value={form.token}
                onChange={(e) => setForm({ ...form, token: e.target.value })}
                placeholder={
                  form.id ? "Deixe em branco para manter o atual" : "Token da instância Z-API"
                }
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold">Client-Token</label>
              <Input
                value={form.client_token}
                onChange={(e) => setForm({ ...form, client_token: e.target.value })}
                placeholder={
                  form.id ? "Deixe em branco para manter o atual" : "Client-Token da conta Z-API"
                }
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold">Número WhatsApp (opcional)</label>
              <Input
                value={form.numero_whatsapp}
                onChange={(e) => setForm({ ...form, numero_whatsapp: e.target.value })}
                placeholder="55119..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={submit} disabled={upsertM.isPending}>
              {upsertM.isPending ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
