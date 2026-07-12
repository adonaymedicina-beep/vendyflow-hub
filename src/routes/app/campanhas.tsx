/**
 * VENDY360-DOC — Campanhas de Marketing
 * Arquivo: src/routes/app/campanhas.tsx
 *
 * Disparo de campanhas WhatsApp/Email para segmentos.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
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
  validateSearch: (s: Record<string, unknown>) => ({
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

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
            <Megaphone className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">
              Marketing & Automações
            </h1>
          </div>
        </div>
        <Button
          onClick={() => setOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-blue-100"
        >
          <Plus className="w-5 h-5" /> Nova Campanha
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-slate-100 p-1 rounded-2xl w-fit">
          <TabsTrigger
            value="campanhas"
            className="rounded-xl font-bold px-6 py-2.5 data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm"
          >
            <Megaphone className="w-4 h-4 mr-2" /> Campanhas
          </TabsTrigger>
          <TabsTrigger
            value="automacoes"
            className="rounded-xl font-bold px-6 py-2.5 data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm"
          >
            <Zap className="w-4 h-4 mr-2" /> Automações
          </TabsTrigger>
          <TabsTrigger
            value="configuracoes"
            className="rounded-xl font-bold px-6 py-2.5 data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm"
          >
            <Settings className="w-4 h-4 mr-2" /> Z-API
          </TabsTrigger>
        </TabsList>

        <TabsContent value="campanhas" className="space-y-8">
          <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
            <CardHeader className="p-6 border-b border-slate-50">
              <CardTitle className="text-lg font-black">Histórico de Campanhas</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[500px]">
                {isLoading ? (
                  <div className="p-12 flex items-center justify-center text-slate-400">
                    <Loader2 className="w-5 h-5 animate-spin" />
                  </div>
                ) : (campanhas ?? []).length === 0 ? (
                  <div className="p-12 text-center text-sm font-bold text-slate-400">
                    Nenhuma campanha criada ainda.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-50">
                    {(campanhas ?? []).map((c: any) => (
                      <div
                        key={c.id}
                        className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all"
                      >
                        <div className="flex items-center gap-4">
                          <div
                            className={cn(
                              "w-10 h-10 rounded-xl flex items-center justify-center",
                              c.status === "agendada"
                                ? "bg-blue-50 text-blue-600"
                                : c.status === "enviada"
                                  ? "bg-emerald-50 text-emerald-600"
                                  : "bg-slate-50 text-slate-400",
                            )}
                          >
                            {c.status === "agendada" ? (
                              <Calendar className="w-5 h-5" />
                            ) : (
                              <Zap className="w-5 h-5" />
                            )}
                          </div>
                          <div>
                            <h4 className="font-black text-slate-900">{c.nome}</h4>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                              {c.segmentacao} ·{" "}
                              {c.agendado_para
                                ? format(new Date(c.agendado_para), "dd MMM yyyy", { locale: ptBR })
                                : "sem data"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <Badge
                            className={cn(
                              "font-black text-[10px] uppercase tracking-widest px-3 py-1 border-none",
                              c.status === "agendada"
                                ? "bg-blue-100 text-blue-600"
                                : c.status === "enviada"
                                  ? "bg-emerald-100 text-emerald-600"
                                  : c.status === "cancelada"
                                    ? "bg-red-100 text-red-600"
                                    : "bg-slate-100 text-slate-500",
                            )}
                          >
                            {c.status ?? "rascunho"}
                          </Badge>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="font-bold">
                                Ações
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => dispararMutation.mutate(c)}
                                disabled={dispararMutation.isPending || c.status === "enviada"}
                                className="text-emerald-600"
                              >
                                <Zap className="w-3.5 h-3.5 mr-2" /> Disparar agora
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  statusMutation.mutate({ id: c.id, status: "agendada" })
                                }
                              >
                                Marcar agendada
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  statusMutation.mutate({ id: c.id, status: "cancelada" })
                                }
                              >
                                Cancelar
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  statusMutation.mutate({ id: c.id, status: "rascunho" })
                                }
                              >
                                Voltar para rascunho
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-red-600"
                                onSelect={(e) => {
                                  e.preventDefault();
                                  setPendingDelete({ id: c.id, nome: c.nome ?? "campanha" });
                                }}
                              >
                                <Trash2 className="w-3.5 h-3.5 mr-2" /> Excluir
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="automacoes" className="space-y-6">
          {loadingAuto ? (
            <div className="text-slate-400 text-sm py-8 text-center">Carregando automações...</div>
          ) : (automacoesData ?? []).length === 0 ? (
            <div className="bg-white rounded-[32px] p-12 text-center space-y-3">
              <Zap className="w-10 h-10 mx-auto text-slate-300" />
              <p className="font-black text-slate-500">Nenhuma automação configurada</p>
              <p className="text-sm text-slate-400">
                Acesse Automações no menu para criar gatilhos automáticos.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {(automacoesData ?? []).map((auto: any) => (
                <Card
                  key={auto.id}
                  className="border-none shadow-sm bg-white rounded-[32px] p-6 hover:shadow-md transition-all"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div
                      className={cn(
                        "w-12 h-12 rounded-2xl flex items-center justify-center",
                        auto.ativa
                          ? "bg-emerald-50 text-emerald-600"
                          : "bg-slate-50 text-slate-400",
                      )}
                    >
                      <Zap className="w-6 h-6" />
                    </div>
                    <Badge
                      variant={auto.ativa ? "default" : "secondary"}
                      className="font-black text-[10px] uppercase"
                    >
                      {auto.ativa ? "Ativo" : "Pausado"}
                    </Badge>
                  </div>
                  <h3 className="text-lg font-black text-slate-900 mb-1">{auto.nome}</h3>
                  <p className="text-sm font-bold text-slate-400 mb-6">{auto.gatilho ?? "—"}</p>
                  <Button
                    variant="ghost"
                    className="w-full justify-between font-black text-xs uppercase tracking-widest text-blue-600 hover:bg-blue-50 hover:text-blue-600 rounded-xl px-4"
                    onClick={() => toggleAutomacao(auto.id, auto.ativa)}
                  >
                    {auto.ativa ? "Pausar" : "Ativar"} <ArrowRight className="w-4 h-4" />
                  </Button>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="configuracoes" className="max-w-2xl">
          <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600">
                <Smartphone className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-black text-slate-900">Conexão WhatsApp (Z-API)</h2>
                <p className="text-sm font-bold text-slate-400">
                  Integração para envios automáticos
                </p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-amber-600 mt-0.5" />
                <p className="text-xs font-bold text-amber-900 leading-relaxed">
                  Configure a integração Z-API em <strong>Configurações → WhatsApp</strong>. Planos
                  Pro+ permitem usar sua própria API.
                </p>
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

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
