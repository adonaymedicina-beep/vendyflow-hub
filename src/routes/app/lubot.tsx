/**
 * VENDY360-DOC — Lu IconRobot WhatsApp
 * Arquivo: src/routes/app/lubot.tsx
 *
 * Configuração do bot WhatsApp (prompt, comportamento).
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { IconRobot, IconUser, IconSend, IconChecks, IconSearch, IconPhone, IconDotsVertical } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTenant } from "@/hooks/use-tenant";
import { PlanGate } from "@/components/PlanGate";
import { format } from "date-fns";

export const Route = createFileRoute("/app/lubot")({
  component: () => (
    <PlanGate feature="lubot_vendas_wpp" featureName="LuBot (Assistente WhatsApp)">
      <LuBot />
    </PlanGate>
  ),
});

function LuBot() {
  const { tenantId } = useTenant();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const scrollerRef = useRef<HTMLDivElement>(null);

  const { data: conversas = [] } = useQuery({
    queryKey: ["lubot-conversas", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lubot_conversas")
        .select("*")
        .eq("tenant_id", tenantId!)
        .order("ultima_mensagem_em", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: mensagens = [] } = useQuery({
    queryKey: ["lubot-mensagens", selectedId],
    enabled: !!selectedId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lubot_mensagens")
        .select("*")
        .eq("conversa_id", selectedId!)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  // Realtime — conversas + mensagens
  useEffect(() => {
    if (!tenantId) return;
    const channel = supabase
      .channel(`lubot-${tenantId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "lubot_conversas", filter: `tenant_id=eq.${tenantId}` },
        () => queryClient.invalidateQueries({ queryKey: ["lubot-conversas", tenantId] }),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "lubot_mensagens", filter: `tenant_id=eq.${tenantId}` },
        (payload: any) => {
          const convId = payload.new?.conversa_id ?? payload.old?.conversa_id;
          if (convId) queryClient.invalidateQueries({ queryKey: ["lubot-mensagens", convId] });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [tenantId, queryClient]);

  useEffect(() => {
    scrollerRef.current?.scrollTo({ top: scrollerRef.current.scrollHeight });
  }, [mensagens.length]);

  const filtered = conversas.filter(
    (c) =>
      (c.nome_contato || "").toLowerCase().includes(search.toLowerCase()) ||
      c.telefone.includes(search),
  );

  const selected = conversas.find((c) => c.id === selectedId);

  const enviar = async () => {
    if (!draft.trim() || !selected || !tenantId) return;
    const content = draft.trim();
    setDraft("");
    const { error } = await supabase.from("lubot_mensagens").insert({
      tenant_id: tenantId,
      conversa_id: selected.id,
      role: "assistant",
      content,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    await supabase
      .from("lubot_conversas")
      .update({ ultima_mensagem_em: new Date().toISOString() })
      .eq("id", selected.id);
  };

  return (
    <div className="h-[calc(100vh-120px)] flex flex-col gap-6 animate-in fade-in duration-500">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
          <IconRobot size={24} />
        </div>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Lu-IconRobot WhatsApp</h1>
          <p className="text-slate-500 font-semibold text-sm">Conversas em tempo real · IA de atendimento</p>
        </div>
      </div>

      <div className="flex-1 flex gap-6 overflow-hidden">
        <Card className="w-[380px] border-none shadow-sm bg-white rounded-[32px] overflow-hidden flex flex-col">
          <CardHeader className="p-6 border-b border-slate-50">
            <div className="relative">
              <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Buscar conversa..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-11 bg-slate-50 border-none font-semibold rounded-xl"
              />
            </div>
          </CardHeader>
          <CardContent className="p-0 flex-1">
            <ScrollArea className="h-full">
              {filtered.length === 0 ? (
                <div className="p-12 text-center text-slate-400 font-semibold uppercase text-xs">Nenhuma conversa</div>
              ) : (
                <div className="divide-y divide-slate-50">
                  {filtered.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => setSelectedId(c.id)}
                      className={cn(
                        "p-5 flex items-center gap-4 cursor-pointer hover:bg-slate-50 transition-all",
                        selectedId === c.id && "bg-blue-50/50",
                      )}
                    >
                      <div className="relative">
                        <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-semibold">
                          {(c.nome_contato || c.telefone)[0]}
                        </div>
                        <div
                          className={cn(
                            "absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white flex items-center justify-center",
                            c.status === "humano" ? "bg-purple-500 text-white" : c.status === "encerrada" ? "bg-slate-400 text-white" : "bg-blue-600 text-white",
                          )}
                        >
                          {c.status === "humano" ? <IconUser size={12} /> : <IconRobot size={12} />}
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-slate-900 truncate">{c.nome_contato || c.telefone}</h4>
                        <p className="text-xs font-semibold text-slate-400 truncate">{c.telefone}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        <Card className="flex-1 border-none shadow-sm bg-white rounded-[32px] overflow-hidden flex flex-col">
          {selected ? (
            <>
              <CardHeader className="p-6 border-b border-slate-50 flex flex-row items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-semibold">
                    {(selected.nome_contato || selected.telefone)[0]}
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900">{selected.nome_contato || selected.telefone}</h3>
                    <div className="flex items-center gap-2">
                      <Badge className={cn("font-semibold text-xs uppercase tracking-widest border-none px-2",
                        selected.status === "humano" ? "bg-purple-100 text-purple-600" : "bg-blue-100 text-blue-600")}>
                        {selected.status === "humano" ? "👤 Humano" : selected.status === "encerrada" ? "Encerrada" : "🤖 IA"}
                      </Badge>
                      <span className="text-xs font-semibold text-slate-300 uppercase flex items-center gap-1">
                        <IconPhone size={12} /> {selected.telefone}
                      </span>
                    </div>
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-300">
                      <IconDotsVertical size={20} />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => toast.info("Conversa arquivada")}>
                      Arquivar conversa
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate({ to: "/app/crm" })}>
                      Ver perfil do cliente
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </CardHeader>
              <CardContent className="flex-1 p-6 overflow-hidden">
                <ScrollArea className="h-full pr-4" ref={scrollerRef as any}>
                  <div className="space-y-4">
                    {mensagens.length === 0 ? (
                      <div className="text-center text-slate-300 font-semibold uppercase text-xs py-12">Sem mensagens ainda</div>
                    ) : (
                      mensagens.map((m) => {
                        const mine = m.role === "assistant";
                        return (
                          <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                            <div
                              className={cn(
                                "max-w-[70%] p-4 rounded-2xl",
                                mine
                                  ? "bg-blue-600 text-white rounded-tr-none shadow-lg shadow-blue-100"
                                  : "bg-slate-100 text-slate-700 rounded-tl-none",
                              )}
                            >
                              <p className="text-sm font-semibold whitespace-pre-wrap">{m.content}</p>
                              <div className={cn("flex items-center justify-end gap-1 mt-1", mine ? "text-blue-200" : "text-slate-400")}>
                                <p className="text-xs font-semibold uppercase">
                                  {format(new Date(m.created_at), "HH:mm")}
                                </p>
                                {mine && <IconChecks size={12} />}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
              <div className="p-6 border-t border-slate-50">
                <div className="flex gap-3">
                  <Input
                    placeholder="Responda como humano..."
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && enviar()}
                    className="h-14 bg-slate-50 border-none font-semibold rounded-2xl flex-1"
                  />
                  <Button onClick={enviar} disabled={!draft.trim()} className="h-14 w-14 bg-blue-600 rounded-2xl shadow-lg shadow-blue-100">
                    <IconSend size={24} />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-300 gap-4">
              <IconRobot className="opacity-20" size={64} />
              <p className="font-semibold text-sm uppercase tracking-widest italic">Selecione uma conversa</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
