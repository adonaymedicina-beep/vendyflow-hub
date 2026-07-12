/**
 * VENDY360-DOC — Bloqueio de pré-requisito do PDV
 * Exibido na tela de Pagamento quando falta loja configurada ou caixa aberto.
 * Substitui os antigos "auto-fix silenciosos" que abriam caixa com saldo 0.
 */
import { AlertCircle, RefreshCw } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

interface Props {
  titulo: string;
  descricao: string;
  acaoLabel: string;
  acaoHref: "/app/caixa" | "/app/configuracoes";
  onBack: () => void;
  onRefresh?: () => void;
}

export function PreflightBlocker({
  titulo,
  descricao,
  acaoLabel,
  acaoHref,
  onBack,
  onRefresh,
}: Props) {
  return (
    <div className="h-full flex items-center justify-center p-6">
      <div className="max-w-xl w-full bg-white dark:bg-[#0F172A] border-2 border-amber-300 dark:border-amber-700 rounded-3xl p-8 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/30 rounded-2xl flex items-center justify-center shrink-0">
            <AlertCircle className="w-6 h-6 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-xl font-black text-slate-900 dark:text-slate-50">{titulo}</h3>
            <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed">
              {descricao}
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button variant="ghost" onClick={onBack} className="font-black">
            Voltar
          </Button>
          {onRefresh && (
            <Button variant="outline" onClick={onRefresh} className="font-black">
              <RefreshCw className="w-4 h-4 mr-2" />
              Já abri, verificar
            </Button>
          )}
          <Link to={acaoHref} className="ml-auto">
            <Button className="font-black bg-slate-900 hover:bg-slate-800 text-white">
              {acaoLabel}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
