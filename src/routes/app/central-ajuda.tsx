/**
 * VENDY360-DOC — Central de Ajuda
 * Arquivo: src/routes/app/central-ajuda.tsx
 *
 * FAQ, tutoriais e atalho para abrir chamado.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { SupportChat } from "@/components/support/SupportChat";
import { IconLifebuoy, IconMessage, IconClock, IconCircleCheck, IconArrowRight } from "@tabler/icons-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/app/central-ajuda")({
  component: CentralAjudaPage,
  head: () => ({
    meta: [
      { title: "Central de Ajuda — Vendy360" },
      { name: "description", content: "Central de ajuda e suporte do Vendy360. Converse com nossa equipe ou abra um chamado formal." },
    ],
  }),
});

function CentralAjudaPage() {
  return (
    <div className="h-[calc(100vh-6rem)] flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
            <IconLifebuoy className="text-blue-600" size={20} />
          </div>
          <div>
            <h1 className="text-3xl font-semibold text-slate-900 dark:text-white">Central de Ajuda</h1>
            <p className="text-sm font-semibold text-slate-400 mt-0.5">
              Suporte rápido e acompanhamento dos seus chamados em um só lugar.
            </p>
          </div>
        </div>

        <Button asChild className="bg-blue-600 hover:bg-blue-700 gap-2">
          <IconLink to="/app/chamados/novo">
            <IconMessage size={16} />
            Abrir chamado formal
          </IconLink>
        </Button>
      </div>

      {/* Cards de canais */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardContent className="p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-100 flex items-center justify-center shrink-0">
              <IconMessage className="text-blue-600" size={16} />
            </div>
            <div>
              <p className="font-semibold text-slate-900 dark:text-white text-sm">Chat com o suporte</p>
              <p className="text-xs text-slate-500 mt-1">Tire dúvidas rápidas e acompanhe respostas em tempo real.</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardContent className="p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0">
              <IconCircleCheck className="text-emerald-600" size={16} />
            </div>
            <div>
              <p className="font-semibold text-slate-900 dark:text-white text-sm">Chamados formais</p>
              <p className="text-xs text-slate-500 mt-1">Registre bugs, erros ou solicitações com anexos e categorias.</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardContent className="p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center shrink-0">
              <IconClock className="text-amber-600" size={16} />
            </div>
            <div>
              <p className="font-semibold text-slate-900 dark:text-white text-sm">Tempo de resposta</p>
              <p className="text-xs text-slate-500 mt-1">Nossa equipe responde em até 4h úteis em dias úteis.</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Chat */}
      <div className="flex-1 min-h-0">
        <SupportChat role="user" />
      </div>
    </div>
  );
}
