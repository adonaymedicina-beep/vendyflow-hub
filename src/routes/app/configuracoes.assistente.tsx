/**
 * VENDY360-DOC — Configurações do Assistente Lu
 * Arquivo: src/routes/app/configuracoes.assistente.tsx
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChevronLeft, Sparkles } from "lucide-react";
import { LuPreferenciasEditor } from "@/components/lubot/LuPreferenciasEditor";

export const Route = createFileRoute("/app/configuracoes/assistente")({
  component: Page,
});

function Page() {
  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div>
        <Link
          to="/app/configuracoes"
          className="text-xs text-slate-500 hover:text-slate-900 flex items-center gap-1 mb-2"
        >
          <ChevronLeft className="w-3 h-3" /> Configurações
        </Link>
        <h1 className="text-2xl font-black flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-violet-600" /> Assistente Lu
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Escolha o que a Lu mostra ao abrir o chat. No modo automático, ela aprende com o que você
          mais pergunta.
        </p>
      </div>

      <Card className="p-6">
        <Tabs defaultValue="pessoal">
          <TabsList className="mb-4">
            <TabsTrigger value="pessoal">Meu perfil</TabsTrigger>
            <TabsTrigger value="tenant">Padrão da loja</TabsTrigger>
          </TabsList>
          <TabsContent value="pessoal">
            <LuPreferenciasEditor escopo="pessoal" />
          </TabsContent>
          <TabsContent value="tenant">
            <p className="text-xs text-slate-500 mb-4">
              O padrão da loja é o que cada novo usuário vê antes de personalizar. Cada pessoa pode
              sobrescrever no próprio perfil.
            </p>
            <LuPreferenciasEditor escopo="tenant" />
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
}
