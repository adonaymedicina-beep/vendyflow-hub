/**
 * VENDY360-DOC — Placeholder "Em construção"
 * Arquivo: src/components/admin/layout/AdminPlaceholder.tsx
 *
 * Componente reutilizável para sub-rotas do /admin ainda não
 * implementadas. Mantém o padrão visual do painel.
 */

import { Construction } from "lucide-react";

export function AdminPlaceholder({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="max-w-3xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">{title}</h1>
        {description ? (
          <p className="text-sm font-bold text-slate-400 mt-1">{description}</p>
        ) : null}
      </div>
      <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center shadow-sm">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-[#EEEDFE] grid place-items-center mb-4">
          <Construction className="w-7 h-7 text-[#3C3489]" strokeWidth={1.75} />
        </div>
        <h2 className="text-lg font-black text-slate-900">Em construção</h2>
        <p className="text-sm font-bold text-slate-400 mt-1 max-w-md mx-auto">
          Esta seção do painel administrativo está sendo preparada. Em breve estará
          disponível.
        </p>
      </div>
    </div>
  );
}
