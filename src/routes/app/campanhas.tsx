/**
 * VENDY360-DOC — Campanhas de Marketing
 * Arquivo: src/routes/app/campanhas.tsx
 *
 * Disparo de campanhas WhatsApp/Email para segmentos.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Supabase).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, V2Card, GridTable, Pill } from "@/components/layout/v2";
import {
  Megaphone,
  Plus,
  Zap,
  ArrowRight,
  Sparkles,
  Calendar,
  Settings,
  ShieldCheck,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Clock,
  Loader2,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

import { PlanGate } from "@/components/PlanGate";

export const Route = createFileRoute("/app/campanhas")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { segmento_id?: string; segmento_nome?: string } => ({
    segmento_id: typeof s.segmento_id === "string" ? s.segmento_id : undefined,
    segmento_nome: typeof s.segmento_nome === "string" ? s.segmento_nome : undefined,
  }),
  component: () => (
    <PlanGate feature="campanhas" featureName="Campanhas & Marketing">
      <MarketingPage />
    </PlanGate>
  ),
});

function MarketingPage() {
  const { tenantId } = useTenant();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("campanhas");
  const [open, setOpen] = useState(false);
  const [nome, setNome] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [segmentacao, setSegmentacao] = useState("todos");
  const [agendado, setAgendado] = useState("");
  const [pendingDelete, setPendingDelete] = useState<{ id: string; nome: string } | null>(null);

  const { data: automacoesData, isLoading: loadingAuto } = useQuery({
    queryKey: ["automacoes", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("automacoes")
        .select("id, nome, gatilho, ativa, created_at")
        .eq("tenant_id", tenantId!)
        .order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  const toggleAutomacao = async (id: string, ativa: boolean) => {
    const { error } = await supabase.from("automacoes").update({ ativa: !ativa }).eq("id", id);
    if (error) {
      toast.error("Erro ao atualizar automação");
      return;
    }
    queryClient.invalidateQueries({ queryKey: ["automacoes"] });
    toast.success(ativa ? "Automação pausada" : "Automação ativada");
  };

  const { data: campanhas, isLoading } = useQuery({
    queryKey: ["campanhas", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from("campanhas")
        .select("*")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!tenantId,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!tenantId) throw new Error("Sem tenant");
      const { error } = await supabase.from("campanhas").insert({
        tenant_id: tenantId,
        nome,
        mensagem_base: mensagem,
        segmentacao,
        agendado_para: agendado ? new Date(agendado).toISOString() : null,
        status: agendado ? "agendada" : "rascunho",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Campanha criada");
      queryClient.invalidateQueries({ queryKey: ["campanhas"] });
      setOpen(false);
      setNome("");
      setMensagem("");
      setSegmentacao("todos");
      setAgendado("");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao criar"),
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("campanhas").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["campanhas"] });
      toast.success("Status atualizado");
    },
    onError: (e: any) => toast.error(e.message || "Erro"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("campanhas").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["campanhas"] });
      toast.success("Campanha removida");
    },
    onError: (e: any) => toast.error(e.message || "Erro"),
  });

  const dispararMutation = useMutation({
    mutationFn: async (campanha: any) => {
      if (!tenantId) throw new Error("Sem tenant");
      const { error } = await supabase.rpc("disparar_campanha" as any, {
        _tenant_id: tenantId,
        _segmento: campanha.segmentacao ?? "todos",
        _mensagem: campanha.mensagem_base ?? "",
      });
      if (error) throw error;
      await supabase.from("campanhas").update({ status: "enviada" }).eq("id", campanha.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["campanhas"] });
      toast.success("Campanha disparada com sucesso!");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao disparar campanha"),
  });

  const { data: retornoData } = useQuery({
    queryKey: ["msg-retorno-30d", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const d = new Date();
      const ini = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
      const { data } = await (supabase.rpc as any)("bi_indicadores", {
        _tenant: tenantId,
        _de: ini,
        _ate: d.toISOString().slice(0, 10),
      });
      return (data?.receita_por_regua ?? []) as {
        gatilho: string;
        envios: number;
        compraram_7d: number;
      }[];
    },
  });
  const retorno = new Map((retornoData ?? []).map((r) => [String(r.gatilho), r]));

  const enviarRapido = useMutation({
    mutationFn: async () => {
      if (!tenantId) throw new Error("Sem tenant");
      const { data: nova, error } = await supabase
        .from("campanhas")
        .insert({
          tenant_id: tenantId,
          nome,
          mensagem_base: mensagem,
          segmentacao,
          status: "rascunho",
        })
        .select("id, segmentacao, mensagem_base")
        .single();
      if (error) throw error;
      await dispararMutation.mutateAsync(nova);
    },
    onSuccess: () => {
      setNome("");
      setMensagem("");
      setSegmentacao("todos");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao enviar"),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Mensagens"
        sub="Campanhas e automações lado a lado, com resultado em vendas."
        actions={
          <Button onClick={() => setOpen(true)} className="h-10 rounded-lg">
            Nova campanha
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <V2Card
            title="Mensagens automáticas"
            right={<span className="text-[13px] text-[#667085]">Nos últimos 30 dias</span>}
          >
            <GridTable
              cols={[
                ["Quando dispara", "1.5fr"],
                ["Para quem", "1fr"],
                ["Enviadas", "0.7fr"],
                ["Voltaram", "0.9fr"],
                ["Estado", "0.8fr"],
              ]}
              empty="Nenhuma mensagem automática configurada. Crie em Automações."
              onRow={(id) => {
                const a = (automacoesData ?? []).find((x: any) => x.id === id);
                if (a) toggleAutomacao(a.id, !!a.ativa);
              }}
              rows={(automacoesData ?? []).map((auto: any) => {
                const r = retorno.get(String(auto.gatilho ?? ""));
                return {
                  key: auto.id,
                  cells: [
                    <div key="q">
                      <div className="font-semibold text-[#101828]">{auto.nome}</div>
                      <div className="text-xs text-[#667085]">{auto.gatilho ?? "—"}</div>
                    </div>,
                    <span key="p" className="text-[#475467]">
                      {auto.publico ?? "Todas"}
                    </span>,
                    r ? String(r.envios) : "—",
                    r ? `${r.compraram_7d} compras` : "—",
                    <Pill key="e" tone={auto.ativa ? "green" : "gray"}>
                      {auto.ativa ? "Ligada" : "Desligada"}
                    </Pill>,
                  ],
                };
              })}
            />
            <p className="pt-2 text-[12px] text-[#667085]">
              Clique em uma linha para ligar ou desligar. Para editar o texto, abra{" "}
              <Link to="/app/automacoes" className="text-[#1A56DB] hover:underline">
                Automações
              </Link>
              .
            </p>
          </V2Card>

          <V2Card title="Campanhas enviadas e agendadas">
            <GridTable
              cols={[
                ["Campanha", "1.5fr"],
                ["Para", "1fr"],
                ["Estado", "0.8fr"],
                ["", "1.1fr"],
              ]}
              empty="Nenhuma campanha criada ainda."
              rows={(campanhas ?? []).map((c: any) => ({
                key: c.id,
                cells: [
                  <span key="n" className="font-semibold text-[#101828]">
                    {c.nome}
                  </span>,
                  <span key="s" className="text-[#475467]">
                    {c.segmentacao}
                  </span>,
                  <Pill key="st" tone={c.status === "enviada" ? "green" : "amber"}>
                    {c.status}
                  </Pill>,
                  <span key="a" className="flex justify-end gap-3 text-[13px]">
                    {c.status !== "enviada" && (
                      <button className="text-[#1A56DB]" onClick={() => dispararMutation.mutate(c)}>
                        Enviar agora
                      </button>
                    )}
                    <button
                      className="text-[#B42318]"
                      onClick={() => setPendingDelete({ id: c.id, nome: c.nome })}
                    >
                      Excluir
                    </button>
                  </span>,
                ],
              }))}
            />
          </V2Card>
        </div>

        <V2Card title="Campanha">
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-[13px]">Nome</Label>
              <Input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Liquidação de outono"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[13px]">Para</Label>
              <Select value={segmentacao} onValueChange={setSegmentacao}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todas as clientes</SelectItem>
                  <SelectItem value="vip">VIPs</SelectItem>
                  <SelectItem value="inativos">Inativas (60+ dias)</SelectItem>
                  <SelectItem value="aniversariantes">Aniversariantes</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[13px]">Mensagem</Label>
              <Textarea
                rows={4}
                value={mensagem}
                onChange={(e) => setMensagem(e.target.value)}
                placeholder="Oi, {nome}! Separei peças de outono com 30% para você. Vem ver?"
              />
            </div>
            <div className="rounded-lg bg-[#EEF3FF] px-3 py-2.5 text-[13px] text-[#1A44B4]">
              Cliente que pediu para não receber mensagens fica de fora automaticamente.
            </div>
            <Button
              className="h-11 w-full rounded-lg"
              disabled={!nome.trim() || !mensagem.trim() || enviarRapido.isPending}
              onClick={() => enviarRapido.mutate()}
            >
              {enviarRapido.isPending ? "Enviando…" : "Enviar agora"}
            </Button>
          </div>
        </V2Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova Campanha</DialogTitle>
            <DialogDescription>Crie uma campanha de WhatsApp para seus clientes.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-xs font-bold text-slate-500 mb-1 block">Nome</Label>
              <Input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Promoção de Inverno"
              />
            </div>
            <div>
              <Label className="text-xs font-bold text-slate-500 mb-1 block">Mensagem</Label>
              <Textarea
                value={mensagem}
                onChange={(e) => setMensagem(e.target.value)}
                placeholder="Olá {nome}, ..."
                rows={4}
              />
            </div>
            <div>
              <Label className="text-xs font-bold text-slate-500 mb-1 block">Segmentação</Label>
              <Select value={segmentacao} onValueChange={setSegmentacao}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os clientes</SelectItem>
                  <SelectItem value="vip">VIPs</SelectItem>
                  <SelectItem value="inativos">Inativos (60+ dias)</SelectItem>
                  <SelectItem value="aniversariantes">Aniversariantes</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs font-bold text-slate-500 mb-1 block">
                Agendar para (opcional)
              </Label>
              <Input
                type="datetime-local"
                value={agendado}
                onChange={(e) => setAgendado(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => createMutation.mutate()}
              disabled={createMutation.isPending || !nome || !mensagem}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Criar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!pendingDelete}
        onOpenChange={(o: boolean) => !o && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir campanha?</AlertDialogTitle>
            <AlertDialogDescription>
              A campanha “{pendingDelete?.nome}” será removida. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pendingDelete) deleteMutation.mutate(pendingDelete.id);
                setPendingDelete(null);
              }}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
