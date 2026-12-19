/**
 * VENDY360-DOC — Recebimentos (página unificada)
 * Arquivo: src/routes/app/financeiro/recebimentos.tsx
 *
 * Unifica em uma única página as antigas "Crediário" e "Contas a Receber"
 * em três abas: Visão Geral, Crediário e Todos os Recebíveis.
 */

import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
    <div className="space-y-5">
      <div className="min-w-0">
        <h1>Recebimentos</h1>
        <p className="text-sm text-[#475467]">O que as clientes ainda devem e o que já entrou.</p>
      </div>

      <Tabs value={current} onValueChange={setTab} className="w-full">
        <TabsList className="bg-transparent p-0 h-auto gap-2 justify-start">
          <TabsTrigger
            value="visao"
            className="rounded-full border border-[#D0D5DD] bg-white px-3.5 py-1.5 text-sm font-medium text-[#344054] data-[state=active]:bg-[#101828] data-[state=active]:text-white data-[state=active]:border-[#101828] data-[state=active]:shadow-none gap-0"
          >
            Visão geral
          </TabsTrigger>
          <TabsTrigger
            value="crediario"
            className="rounded-full border border-[#D0D5DD] bg-white px-3.5 py-1.5 text-sm font-medium text-[#344054] data-[state=active]:bg-[#101828] data-[state=active]:text-white data-[state=active]:border-[#101828] data-[state=active]:shadow-none gap-0"
          >
            Crediário
          </TabsTrigger>
          <TabsTrigger
            value="todos"
            className="rounded-full border border-[#D0D5DD] bg-white px-3.5 py-1.5 text-sm font-medium text-[#344054] data-[state=active]:bg-[#101828] data-[state=active]:text-white data-[state=active]:border-[#101828] data-[state=active]:shadow-none gap-0"
          >
            Todos os Recebíveis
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
