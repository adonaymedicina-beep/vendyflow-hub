/**
 * VENDY360-DOC — Backups
 * Arquivo: src/routes/app/backups.tsx
 *
 * Histórico de backups diários e download.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Supabase).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { RefreshCw, AlertCircle, Lock } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { PageHeader, V2Card } from "@/components/layout/v2";

export const Route = createFileRoute("/app/backups")({
  component: Backups,
});

function Backups() {
  const { tenantId, tenant } = useTenant();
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

  const cfg = ((tenant?.settings as any)?.backup ?? {}) as {
    auto?: boolean;
    aviso_email?: boolean;
  };
  const auto = cfg.auto !== false;
  const aviso = cfg.aviso_email !== false;
  const salvarCfg = async (novoAuto: boolean, novoAviso: boolean) => {
    if (!tenantId) return;
    const { error } = await supabase.rpc("set_backup_config" as any, {
      _tenant: tenantId,
      _auto: novoAuto,
      _aviso: novoAviso,
    });
    if (error) {
      toast.error("Não foi possível salvar: " + error.message);
      return;
    }
    queryClient.invalidateQueries({ queryKey: ["tenant"] });
    toast.success("Preferência salva.");
  };
  const origem = (t: string) =>
    t === "automatico" ? "Automática" : t === "seguranca" ? "Segurança" : "Manual";
  const quando = (d: string) => {
    const dt = new Date(d);
    const hoje = new Date();
    const ontem = new Date(Date.now() - 86_400_000);
    const hm = format(dt, "HH:mm");
    if (dt.toDateString() === hoje.toDateString()) return `Hoje ${hm}`;
    if (dt.toDateString() === ontem.toDateString()) return `Ontem ${hm}`;
    return format(dt, "dd/MM HH:mm");
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Backups"
        sub="Seus dados guardados e a um clique de volta."
        actions={
          <Button
            disabled={loading}
            onClick={handleManualBackup}
            className="h-10 rounded-lg bg-[#1A56DB] font-semibold hover:bg-[#1A44B4]"
          >
            {loading ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> : null}
            Fazer cópia agora
          </Button>
        }
      />

      <div className="grid items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
        <V2Card title="Cópias de segurança" right="Guardadas por 30 dias">
          {isLoadingBackups ? (
            <p className="py-6 text-center text-sm text-[#667085]">Carregando…</p>
          ) : !backups?.length ? (
            <p className="py-6 text-center text-sm text-[#667085]">
              Nenhuma cópia ainda. Clique em “Fazer cópia agora”.
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-[#667085]">
                  <th className="pb-2 font-normal">Quando</th>
                  <th className="pb-2 font-normal">Tamanho</th>
                  <th className="pb-2 font-normal">Origem</th>
                  <th className="pb-2 text-right font-normal" />
                </tr>
              </thead>
              <tbody>
                {backups.slice(0, 30).map((b) => (
                  <tr key={b.id} className="border-t border-[#EAECF0]">
                    <td className="py-2.5 text-[#101828]">{quando(b.created_at)}</td>
                    <td className="py-2.5 text-[#475467]">{formatSize(b.tamanho_bytes || 0)}</td>
                    <td className="py-2.5">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-xs font-semibold",
                          b.status !== "sucesso"
                            ? "bg-[#FEF3F2] text-[#B42318]"
                            : b.tipo === "manual"
                              ? "bg-[#F2F4F7] text-[#344054]"
                              : "bg-[#ECFDF3] text-[#027A48]",
                        )}
                      >
                        {b.status !== "sucesso" ? b.status : origem(b.tipo)}
                      </span>
                    </td>
                    <td className="space-x-3 py-2.5 text-right">
                      {b.status === "sucesso" && b.arquivo_url && (
                        <>
                          <button
                            type="button"
                            className="font-medium text-[#1A56DB] hover:underline"
                            onClick={() => b.arquivo_url && getBackupUrl(b.arquivo_url)}
                          >
                            Baixar
                          </button>
                          <button
                            type="button"
                            className="font-medium text-[#B42318] hover:underline"
                            onClick={() => setRestoringId(b.id)}
                          >
                            Restaurar
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </V2Card>

        <V2Card title="Proteção">
          {(
            [
              ["Cópia automática todo dia", "Às 03:30", auto, (v: boolean) => salvarCfg(v, aviso)],
              [
                "Aviso por e-mail se falhar",
                "Quando o envio de e-mails estiver ligado",
                aviso,
                (v: boolean) => salvarCfg(auto, v),
              ],
            ] as [string, string, boolean, (v: boolean) => void][]
          ).map(([l, sub, val, set]) => (
            <div
              key={l}
              className="flex items-center justify-between gap-3 border-b border-[#EAECF0] py-3 first:pt-0"
            >
              <div>
                <div className="text-sm font-medium text-[#101828]">{l}</div>
                <div className="text-xs text-[#667085]">{sub}</div>
              </div>
              <Switch checked={val} onCheckedChange={set} aria-label={l} />
            </div>
          ))}
          <Button
            variant="outline"
            disabled={loading}
            onClick={handleManualBackup}
            className="mt-4 h-10 w-full rounded-lg font-semibold"
          >
            Fazer uma cópia agora
          </Button>
          <div className="mt-3 rounded-lg bg-[#FFFAEB] px-3 py-2.5 text-xs text-[#B54708]">
            Restaurar uma cópia sempre pede confirmação da dona.
          </div>
        </V2Card>
      </div>

      <Dialog
        open={!!restoringId}
        onOpenChange={(o) => !o && (setRestoringId(null), setConfirmText(""))}
      >
        <DialogContent className="rounded-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#B42318]">
              <AlertCircle className="h-5 w-5" /> Confirmar restauração
            </DialogTitle>
            <DialogDescription>
              Isso substitui <b>todos</b> os dados atuais pelos desta cópia. Uma cópia de segurança
              é criada automaticamente antes, para você poder voltar atrás.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <p className="text-sm text-[#475467]">
              Para confirmar, digite <b>RESTAURAR</b>:
            </p>
            <Input
              placeholder="Digite aqui..."
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value.toUpperCase())}
              className="h-11 rounded-lg"
            />
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => (setRestoringId(null), setConfirmText(""))}>
              Cancelar
            </Button>
            <Button
              onClick={handleRestore}
              disabled={confirmText !== "RESTAURAR" || loading}
              className="bg-[#B42318] text-white hover:bg-[#912018]"
            >
              {loading ? (
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Lock className="mr-2 h-4 w-4" />
              )}
              Sim, restaurar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
