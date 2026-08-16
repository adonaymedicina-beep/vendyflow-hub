/**
 * VENDY360-DOC — Estados de interface do Platform Admin
 * Arquivo: src/components/admin/AdminStates.tsx
 *
 * Componentes reutilizáveis de loading / empty / error para todas as
 * páginas do painel administrativo (padrão exigido em cada módulo).
 */

import type { ReactNode } from "react";
import { AlertTriangle, Inbox, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Cabeçalho padrão de página do admin. */
export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between mb-8">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">{title}</h1>
        {description && <p className="text-sm font-bold text-slate-400 mt-1">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Skeleton para cards de KPI. */
export function KpiSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-white rounded-[24px] p-6 border border-slate-100">
          <Skeleton className="h-3 w-24 mb-4" />
          <Skeleton className="h-7 w-32 mb-2" />
          <Skeleton className="h-3 w-20" />
        </div>
      ))}
    </div>
  );
}

/** Skeleton para tabelas/listas administrativas. */
export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="bg-white rounded-[24px] border border-slate-100 divide-y divide-slate-50">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="p-5 flex items-center gap-4">
          <Skeleton className="h-10 w-10 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-48" />
            <Skeleton className="h-3 w-32" />
          </div>
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

/** Estado vazio com explicação e CTA opcional. */
export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "bg-white rounded-[24px] border border-dashed border-slate-200 p-12 text-center",
        className,
      )}
    >
      <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center mx-auto mb-4 text-slate-400">
        {icon ?? <Inbox className="w-5 h-5" />}
      </div>
      <h3 className="font-black text-slate-900">{title}</h3>
      {description && (
        <p className="text-sm font-bold text-slate-400 mt-1 max-w-md mx-auto">{description}</p>
      )}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}

/** Estado de erro com retry. */
export function ErrorState({
  title = "Não foi possível carregar",
  description,
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="bg-white rounded-[24px] border border-red-100 p-12 text-center">
      <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-4 text-red-500">
        <AlertTriangle className="w-5 h-5" />
      </div>
      <h3 className="font-black text-slate-900">{title}</h3>
      <p className="text-sm font-bold text-slate-400 mt-1 max-w-md mx-auto">
        {description ?? "Ocorreu um erro ao consultar a plataforma. Tente novamente."}
      </p>
      {onRetry && (
        <Button onClick={onRetry} className="mt-6 h-11 rounded-xl font-black" variant="outline">
          <RefreshCw className="w-4 h-4 mr-2" />
          Tentar novamente
        </Button>
      )}
    </div>
  );
}
