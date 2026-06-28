/**
 * VENDY360-DOC — Layout do Portal Contador
 * Arquivo: src/components/contador/ContadorLayout.tsx
 *
 * Shell do portal externo de contador.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { Outlet, useParams } from "@tanstack/react-router";
import { ContadorSidebar } from "./ContadorSidebar";
import { IconCalendarTime, IconShieldCheck, IconFileAlert, IconSparkles } from "@tabler/icons-react";

export function ContadorLayout() {
  const params = useParams({ strict: false }) as { tenantSlug?: string };
  const tenantSlug = params?.tenantSlug ?? "";

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-[#020617] overflow-hidden">
      <ContadorSidebar tenantSlug={tenantSlug} />

      <main className="flex-1 overflow-y-auto">
        <div className="px-8 py-8 max-w-[1600px] mx-auto grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-8">
          <div className="min-w-0">
            <Outlet />
          </div>

          <aside className="hidden xl:flex flex-col gap-5">
            <div className="rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 text-white p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <IconSparkles className="text-amber-300" size={16} />
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-300">
                  Portal do Contador
                </p>
              </div>
              <h3 className="text-lg font-semibold leading-tight">
                Bem-vindo ao painel fiscal
              </h3>
              <p className="text-xs font-medium text-slate-300 mt-2 leading-relaxed">
                Acesso somente leitura aos dados financeiros e fiscais da empresa.
              </p>
            </div>

            <div className="rounded-3xl bg-white border border-slate-100 p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <IconCalendarTime className="text-blue-600" size={16} />
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                  Próximas Obrigações
                </p>
              </div>
              <ul className="space-y-3">
                {[
                  { label: "DAS – Simples Nacional", due: "20/06" },
                  { label: "DCTFWeb", due: "15/06" },
                  { label: "SPED Fiscal", due: "25/06" },
                ].map((item) => (
                  <li key={item.label} className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">{item.label}</span>
                    <span className="text-xs font-semibold bg-blue-50 text-blue-600 px-2 py-1 rounded-full">
                      {item.due}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl bg-white border border-slate-100 p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <IconFileAlert className="text-amber-500" size={16} />
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                  Alertas Recentes
                </p>
              </div>
              <div className="space-y-3">
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-100">
                  <p className="text-xs font-semibold text-amber-900">3 NFs pendentes</p>
                  <p className="text-xs font-semibold text-amber-700 mt-1">
                    Revisar antes do fechamento.
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-100">
                  <p className="text-xs font-semibold text-emerald-900">DRE em dia</p>
                  <p className="text-xs font-semibold text-emerald-700 mt-1">
                    Conciliação 100% concluída.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl bg-blue-50 border border-blue-100 p-6">
              <div className="flex items-center gap-2 mb-2">
                <IconShieldCheck className="text-blue-600" size={16} />
                <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">
                  Auditoria
                </p>
              </div>
              <p className="text-xs font-semibold text-slate-700 leading-relaxed">
                Todos os seus acessos são registrados para garantir conformidade
                fiscal e segurança dos dados.
              </p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
