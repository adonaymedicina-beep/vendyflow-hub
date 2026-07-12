/**
 * VENDY360-DOC — Componente — ImpersonationBanner
 * Banner permanente exibido enquanto o platform admin está impersonando
 * uma loja. Read-only: writes são bloqueadas no banco por trigger.
 */
import { AlertTriangle, LogOut } from "lucide-react";
import { useImpersonation } from "@/hooks/use-impersonation";
import { toast } from "sonner";
import { useNavigate } from "@tanstack/react-router";

export function ImpersonationBanner() {
  const { active, tenantName, tenantId, end, loading } = useImpersonation();
  const navigate = useNavigate();

  if (loading || !active) return null;

  const handleEnd = async () => {
    try {
      await end("manual");
      toast.success("Impersonação encerrada");
      navigate({ to: "/admin" });
    } catch (e: any) {
      toast.error("Falha ao encerrar", { description: e?.message });
    }
  };

  return (
    <div className="sticky top-0 z-[60] w-full bg-amber-500 text-slate-950 border-b-2 border-amber-700 shadow-sm">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 font-black text-sm">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            IMPERSONAÇÃO ATIVA — você está visualizando{" "}
            <span className="underline">{tenantName ?? tenantId}</span> como admin da plataforma.
            Modo somente-leitura.
          </span>
        </div>
        <button
          type="button"
          onClick={handleEnd}
          className="inline-flex items-center gap-1.5 bg-slate-900 text-white text-xs font-black uppercase tracking-widest px-3 py-1.5 rounded-lg hover:bg-slate-800 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sair da impersonação
        </button>
      </div>
    </div>
  );
}
