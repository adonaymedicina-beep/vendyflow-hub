/**
 * VENDY360-DOC — Backups
 * Arquivo: src/routes/app/backups.tsx
 *
 * Histórico de backups diários e download.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import {
  Database,
  Download,
  RefreshCw,
  History,
  Clock,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Lock,
  ArrowRight,
  HardDrive,
  FileJson,
} from "lucide-react";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/app/backups")({
  component: Backups,
});

function Backups() {
  const { tenantId } = useTenant();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [confirmText, setConfirmText] = useState("");

  const { data: backups, isLoading: isLoadingBackups } = useQuery({
    queryKey: ["backups", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from("backup_logs")
        .select("*")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!tenantId,
  });

  const handleManualBackup = async () => {
    if (!tenantId) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("manage-backups", {
        body: { action: "create", type: "manual", tenant_id: tenantId },
      });

      if (error) throw error;

      toast.success("Backup iniciado com sucesso!");
      queryClient.invalidateQueries({ queryKey: ["backups"] });
    } catch (error: any) {
      console.error(error);
      toast.error("Erro ao realizar backup: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async () => {
    if (!tenantId || !restoringId) return;
    if (confirmText !== "RESTAURAR") {
      toast.error("Digite 'RESTAURAR' para confirmar");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("manage-backups", {
        body: { action: "restore", backup_id: restoringId, tenant_id: tenantId },
      });

      if (error) throw error;

      toast.success("Restauração concluída com sucesso!");
      setRestoringId(null);
      setConfirmText("");
      queryClient.invalidateQueries({ queryKey: ["backups"] });
    } catch (error: any) {
      console.error(error);
      toast.error("Erro ao restaurar backup: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const getBackupUrl = async (path: string) => {
    const { data } = await supabase.storage.from("backups").createSignedUrl(path, 60);
    if (data?.signedUrl) {
      window.open(data.signedUrl, "_blank");
    }
  };

  const formatSize = (bytes: number) => {
    if (!bytes) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">
              Backup & Recuperação
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button
            disabled={loading}
            onClick={handleManualBackup}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-indigo-100"
          >
            {loading ? (
              <RefreshCw className="w-5 h-5 animate-spin" />
            ) : (
              <HardDrive className="w-5 h-5" />
            )}
            Fazer Backup Agora
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
            <CardHeader className="p-8 border-b border-slate-50">
              <CardTitle className="text-lg font-black">Histórico de Backups</CardTitle>
              <CardDescription className="font-bold">
                Mantemos seus dados dos últimos 30 dias
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[500px]">
                <div className="divide-y divide-slate-50">
                  {isLoadingBackups ? (
                    <div className="p-8 text-center text-slate-400 font-bold">
                      Carregando histórico...
                    </div>
                  ) : backups?.length === 0 ? (
                    <div className="p-8 text-center text-slate-400 font-bold">
                      Nenhum backup encontrado.
                    </div>
                  ) : (
                    backups?.map((b) => (
                      <div
                        key={b.id}
                        className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all"
                      >
                        <div className="flex items-center gap-4">
                          <div
                            className={cn(
                              "w-10 h-10 rounded-xl flex items-center justify-center",
                              b.tipo === "automatico"
                                ? "bg-blue-50 text-blue-600"
                                : b.tipo === "seguranca"
                                  ? "bg-emerald-50 text-emerald-600"
                                  : "bg-purple-50 text-purple-600",
                            )}
                          >
                            {b.tipo === "automatico" ? (
                              <Clock className="w-5 h-5" />
                            ) : b.tipo === "seguranca" ? (
                              <ShieldCheck className="w-5 h-5" />
                            ) : (
                              <HardDrive className="w-5 h-5" />
                            )}
                          </div>
                          <div>
                            <h4 className="font-black text-slate-900 capitalize">{b.tipo}</h4>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                              {format(new Date(b.created_at), "dd/MM/yyyy 'às' HH:mm", {
                                locale: ptBR,
                              })}{" "}
                              · {formatSize(b.tamanho_bytes || 0)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <Badge
                            className={cn(
                              "font-black text-[9px] uppercase tracking-widest px-3 py-1 border-none",
                              b.status === "sucesso"
                                ? "bg-emerald-100 text-emerald-600"
                                : b.status === "processando"
                                  ? "bg-amber-100 text-amber-600"
                                  : "bg-red-100 text-red-600",
                            )}
                          >
                            {b.status}
                          </Badge>

                          {b.status === "sucesso" && b.arquivo_url && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-10 w-10 text-slate-300 hover:text-blue-600"
                                onClick={() => b.arquivo_url && getBackupUrl(b.arquivo_url)}
                              >
                                <Download className="w-4 h-4" />
                              </Button>

                              <Dialog
                                open={restoringId === b.id}
                                onOpenChange={(open) => !open && setRestoringId(null)}
                              >
                                <DialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-10 w-10 text-slate-300 hover:text-red-600"
                                    onClick={() => setRestoringId(b.id)}
                                  >
                                    <RefreshCw className="w-4 h-4" />
                                  </Button>
                                </DialogTrigger>
                                <DialogContent className="rounded-[32px] p-8 border-none shadow-2xl">
                                  <DialogHeader>
                                    <DialogTitle className="text-xl font-black flex items-center gap-2 text-red-600">
                                      <AlertCircle className="w-6 h-6" />
                                      Confirmar Restauração
                                    </DialogTitle>
                                    <DialogDescription className="font-bold pt-4">
                                      Isso substituirá{" "}
                                      <span className="text-red-600 font-black">TODOS</span> os
                                      dados atuais pelos dados deste backup (
                                      {format(new Date(b.created_at), "dd/MM/yyyy HH:mm")}). Esta
                                      ação não pode ser desfeita após iniciada.
                                    </DialogDescription>
                                  </DialogHeader>
                                  <div className="py-6 space-y-4">
                                    <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">
                                      Para confirmar, digite{" "}
                                      <span className="text-slate-900 font-black italic select-none">
                                        RESTAURAR
                                      </span>{" "}
                                      abaixo:
                                    </p>
                                    <Input
                                      placeholder="Digite aqui..."
                                      value={confirmText}
                                      onChange={(e) => setConfirmText(e.target.value.toUpperCase())}
                                      className="h-12 rounded-xl font-black border-slate-200 focus:border-red-500 focus:ring-red-500"
                                    />
                                  </div>
                                  <DialogFooter className="gap-2">
                                    <Button
                                      variant="ghost"
                                      onClick={() => setRestoringId(null)}
                                      className="font-bold"
                                    >
                                      Cancelar
                                    </Button>
                                    <Button
                                      onClick={handleRestore}
                                      disabled={confirmText !== "RESTAURAR" || loading}
                                      className="bg-red-600 hover:bg-red-700 text-white font-black h-12 rounded-xl px-8"
                                    >
                                      {loading ? (
                                        <RefreshCw className="w-5 h-5 animate-spin mr-2" />
                                      ) : (
                                        <Lock className="w-5 h-5 mr-2" />
                                      )}
                                      Sim, Restaurar Dados
                                    </Button>
                                  </DialogFooter>
                                </DialogContent>
                              </Dialog>
                            </>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-8">
          {/* Auto Backup Info */}
          <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] p-8 overflow-hidden relative">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <ShieldCheck className="w-24 h-24" />
            </div>
            <h3 className="text-lg font-black mb-6 relative z-10">Backup Automático</h3>
            <div className="space-y-6 relative z-10">
              <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                <p className="text-xs font-bold text-blue-200 leading-relaxed">
                  "Seus dados são protegidos por criptografia de ponta a ponta e salvos diariamente
                  às <span className="text-white font-black">03:30 AM</span>."
                </p>
              </div>
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-400 uppercase tracking-widest">
                  Política de Retenção
                </span>
                <span className="text-white">30 Backups</span>
              </div>
              <Separator className="bg-white/10" />
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <span className="text-xs font-bold text-emerald-400">
                  Verificado em conformidade LGPD
                </span>
              </div>
            </div>
          </Card>

          {/* Disaster Recovery */}
          <Card className="border-none shadow-sm bg-red-50 rounded-[32px] p-8 border border-red-100">
            <div className="flex items-center gap-3 text-red-600 mb-4">
              <AlertCircle className="w-6 h-6" />
              <h3 className="font-black text-sm uppercase tracking-widest">Recuperação Crítica</h3>
            </div>
            <p className="text-xs font-bold text-red-700 leading-relaxed mb-6">
              Um backup de segurança é criado{" "}
              <span className="font-black italic underline">automaticamente</span> antes de qualquer
              restauração para garantir que você possa voltar atrás se necessário.
            </p>
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2 text-[10px] font-bold text-red-400 uppercase">
                <CheckCircle2 className="w-3 h-3" />
                Snapshots de segurança: 7 dias
              </div>
              <div className="flex items-center gap-2 text-[10px] font-bold text-red-400 uppercase">
                <CheckCircle2 className="w-3 h-3" />
                Restaurar substitui tudo
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
