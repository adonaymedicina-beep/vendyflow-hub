/**
 * VENDY360-DOC — Recebimentos (página unificada)
 * Arquivo: src/routes/app/financeiro/recebimentos.tsx
 *
 * Unifica em uma única página as antigas "Crediário" e "Contas a Receber"
 * em três abas: Visão Geral, Crediário e Todos os Recebíveis.
 */

import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DollarSign, CreditCard, Wallet } from "lucide-react";
import { z } from "zod";
import { VisaoGeralPanel } from "@/components/financeiro/VisaoGeralPanel";
import { CrediarioPanel } from "@/components/financeiro/CrediarioPanel";
import { ContasReceberPanel } from "@/components/financeiro/ContasReceberPanel";

const searchSchema = z.object({
  tab: z.enum(["visao", "crediario", "todos"]).optional(),
});

export const Route = createFileRoute("/app/financeiro/recebimentos")({
  validateSearch: searchSchema,
  component: RecebimentosPage,
});

function RecebimentosPage() {
  const navigate = useNavigate({ from: "/app/financeiro/recebimentos" });
  const { tab } = useSearch({ from: "/app/financeiro/recebimentos" });
  const current = tab ?? "visao";

  const setTab = (next: string) => {
    navigate({ search: { tab: next as "visao" | "crediario" | "todos" } });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600 shadow-inner">
          <Wallet className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Recebimentos</h1>
          <p className="text-slate-500 font-bold text-sm">
            Tudo que vai entrar no caixa — crediário interno e demais recebíveis em um só lugar
          </p>
        </div>
      </div>

      <Tabs value={current} onValueChange={setTab} className="w-full">
        <TabsList className="bg-slate-100 p-1 rounded-2xl h-12">
          <TabsTrigger value="visao" className="rounded-xl font-black text-xs uppercase tracking-widest data-[state=active]:bg-white data-[state=active]:shadow-sm gap-2">
            <DollarSign className="w-4 h-4" /> Visão Geral
          </TabsTrigger>
          <TabsTrigger value="crediario" className="rounded-xl font-black text-xs uppercase tracking-widest data-[state=active]:bg-white data-[state=active]:shadow-sm gap-2">
            <CreditCard className="w-4 h-4" /> Crediário
          </TabsTrigger>
          <TabsTrigger value="todos" className="rounded-xl font-black text-xs uppercase tracking-widest data-[state=active]:bg-white data-[state=active]:shadow-sm gap-2">
            <Wallet className="w-4 h-4" /> Todos os Recebíveis
          </TabsTrigger>
        </TabsList>

        <TabsContent value="visao" className="mt-6">
          <VisaoGeralPanel onGoToTab={(t) => setTab(t)} />
        </TabsContent>
        <TabsContent value="crediario" className="mt-6">
          <CrediarioPanel />
        </TabsContent>
        <TabsContent value="todos" className="mt-6">
          <ContasReceberPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
