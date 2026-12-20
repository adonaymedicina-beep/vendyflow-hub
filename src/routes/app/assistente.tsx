/**
 * VENDY360-DOC — Lu — Assistente IA
 * Arquivo: src/routes/app/assistente.tsx
 *
 * Chat com a IA Lu para perguntas operacionais sobre o negócio.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Supabase).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Bot, Sparkles, Wrench, User, ExternalLink } from "lucide-react";
import { assistenteChat } from "@/lib/lubot/assistente.functions";
import { PageHeader, V2Card, Pill } from "@/components/layout/v2";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { registrarEventoLu } from "@/lib/lubot/preferencias.functions";

/**
 * Heurística de palavra-chave → categoria (alinhada a TOOL_TO_CATEGORIA).
 * Usada para registrar eventos "pergunta" no aprendizado passivo da Lu.
 */
function inferirCategoriaPergunta(texto: string): string {
  const t = texto.toLowerCase();
  const match = (kws: string[]) => kws.some((k) => t.includes(k));
  if (
    match([
      "despesa",
      "receita",
      "conta",
      "pagar",
      "pago",
      "boleto",
      "pix",
      "financeiro",
      "lucro",
      "margem",
      "faturamento",
      "custo",
      "gasto",
      "gastei",
      "paguei",
      "dinheiro",
      "saldo bancário",
      "banco",
    ])
  )
    return "financeiro";
  if (match(["venda", "vendi", "vendas", "pedido", "ticket", "faturei"])) return "vendas";
  if (match(["caixa", "sangria", "suprimento", "abrir caixa", "fechar caixa"]))
    return "operacional";
  if (match(["cliente", "clientes", "aniversariante", "inativo", "melhor comprador"]))
    return "clientes";
  if (
    match([
      "estoque",
      "produto",
      "produtos",
      "sku",
      "inventário",
      "reposição",
      "critico",
      "crítico",
    ])
  )
    return "estoque";
  return "operacional";
}
import { useMultiLojaStore } from "@/hooks/use-multi-loja";
import { toast } from "sonner";
import { LuInsightCards } from "@/components/lubot/LuInsightCards";
import { LuPreferenciasEditor } from "@/components/lubot/LuPreferenciasEditor";
import ReactMarkdown from "react-markdown";
import type { ReactNode } from "react";

export const Route = createFileRoute("/app/assistente")({ component: AssistentePage });

type Msg = { role: "user" | "assistant"; content: string; tools?: { name: string; input: any }[] };

const SUGESTOES = [
  "Quanto vendi esta semana comparado à anterior?",
  "Quais peças devo repor primeiro?",
  "Qual vendedora mais vendeu hoje?",
  "Quem faz aniversário nos próximos 7 dias?",
];

function AssistentePage() {
  const chat = useServerFn(assistenteChat);
  const { selectedLojaId } = useMultiLojaStore();
  const { tenantId } = useTenant();
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "Olá! Sou a **Lu**, sua assistente operacional. Posso lançar despesas/receitas, consultar caixa, vendas do dia e contas pendentes. É só me dizer o que precisa. 💜",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const focusTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    scrollerRef.current?.scrollTo({ top: scrollerRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Cleanup defensivo: cancela timeout de foco pendente ao desmontar.
  useEffect(() => {
    return () => {
      if (focusTimeoutRef.current) clearTimeout(focusTimeoutRef.current);
    };
  }, []);

  async function enviar(texto?: string) {
    const userText = (texto ?? input).trim();
    if (!userText || loading) return;
    const novas: Msg[] = [...messages, { role: "user", content: userText }];
    setMessages(novas);
    setInput("");
    setLoading(true);
    // Aprendizado passivo: registra "pergunta" com categoria inferida. Best-effort.
    try {
      const categoria = inferirCategoriaPergunta(userText);
      void registrarEventoLu({ data: { tipo: "pergunta", categoria } }).catch(() => {});
    } catch {
      /* não bloquear envio */
    }
    try {
      const res = await chat({
        data: {
          messages: novas.map((m) => ({ role: m.role, content: m.content })),
          loja_id: selectedLojaId,
        },
      });
      if ((res as any).error) {
        toast.error((res as any).error);
        setMessages((m) => [...m, { role: "assistant", content: `⚠️ ${(res as any).error}` }]);
      } else {
        setMessages((m) => [
          ...m,
          { role: "assistant", content: (res as any).text, tools: (res as any).tool_calls },
        ]);
      }
    } catch (e: any) {
      toast.error(e?.message || "Erro ao falar com a Lu");
    } finally {
      setLoading(false);
      focusTimeoutRef.current = setTimeout(() => inputRef.current?.focus(), 50);
    }
  }

  const consumo = useQuery({
    queryKey: ["lu-consumo-mes", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("loja_cotas_ia")
        .select("consumido_mensagens, cota_mensagens")
        .eq("tenant_id", tenantId!);
      const l = data ?? [];
      return {
        usadas: l.reduce((a: number, c: any) => a + (c.consumido_mensagens || 0), 0),
        cota: l.reduce((a: number, c: any) => a + (c.cota_mensagens || 0), 0),
      };
    },
  });
  const zap = useQuery({
    queryKey: ["lu-zap", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await (supabase.rpc as any)("fn_tenant_tem_whatsapp", { _tenant: tenantId });
      return data === true;
    },
  });
  const pctUso =
    consumo.data && consumo.data.cota > 0
      ? Math.min(100, Math.round((consumo.data.usadas * 100) / consumo.data.cota))
      : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Lu"
        sub="Pergunte em português e a Lu consulta os dados da sua loja."
        actions={
          <>
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" className="h-10 rounded-lg">
                  Ajustar a Lu
                </Button>
              </SheetTrigger>
              <SheetContent className="overflow-y-auto sm:max-w-md">
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-blue-600" /> Ajustar a Lu
                  </SheetTitle>
                </SheetHeader>
                <div className="mt-4">
                  <LuPreferenciasEditor escopo="pessoal" />
                  <Link
                    to="/app/configuracoes/assistente"
                    className="mt-4 inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
                  >
                    Abrir configurações completas <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </SheetContent>
            </Sheet>
            <Button
              variant="outline"
              className="h-10 rounded-lg"
              onClick={() => {
                setMessages([messages[0]]);
                setInput("");
              }}
            >
              Nova conversa
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.7fr_1fr]">
        <Card className="flex h-[calc(100vh-17rem)] min-h-[440px] flex-col overflow-hidden rounded-xl">
          {messages.length <= 1 && (
            <LuInsightCards lojaId={selectedLojaId} onAskLu={(p) => enviar(p)} />
          )}
          <ScrollArea className="flex-1" ref={scrollerRef as any}>
            <div className="p-6 space-y-5">
              {messages.map((m, i) => (
                <MessageBubble key={i} msg={m} />
              ))}
              {loading && (
                <div className="flex gap-3 items-start">
                  <Avatar role="assistant" />
                  <div className="bg-slate-100 rounded-2xl rounded-tl-none px-4 py-3">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
          <div className="border-t p-3 flex gap-2 items-end bg-white">
            <Textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  enviar();
                }
              }}
              placeholder="Pergunte sobre vendas, estoque e clientes"
              rows={1}
              className="resize-none min-h-[44px] max-h-32"
              disabled={loading}
            />
            <Button
              onClick={() => enviar()}
              disabled={loading || !input.trim()}
              className="h-11 shrink-0 rounded-lg px-5"
            >
              Enviar
            </Button>
          </div>
        </Card>

        <div className="space-y-4">
          <V2Card title="Perguntas comuns">
            <div className="flex flex-col gap-2">
              {SUGESTOES.map((q) => (
                <button
                  key={q}
                  onClick={() => enviar(q)}
                  className="rounded-lg border border-[#E4E7EC] bg-white px-3 py-2.5 text-left text-sm text-[#344054] hover:bg-[#F9FAFB]"
                >
                  {q}
                </button>
              ))}
            </div>
          </V2Card>

          <V2Card title="Lu no WhatsApp">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-[#475467]">Atendimento automático das clientes</span>
              <Pill tone={zap.data ? "green" : "gray"}>{zap.data ? "Ligada" : "Desligada"}</Pill>
            </div>
            <p className="mb-3 text-[13px] text-[#667085]">
              Responde dúvidas, informa preço e estoque e envia o link da vitrine. Passa para uma
              pessoa quando não sabe.
            </p>
            <Link
              to="/app/lubot"
              className="flex h-10 items-center justify-center rounded-lg bg-[#1A56DB] text-sm font-semibold text-white hover:bg-[#1A44B4]"
            >
              {zap.data ? "Configurar" : "Conectar WhatsApp"}
            </Link>
          </V2Card>

          <V2Card title="Uso de IA neste mês">
            <div className="mb-1.5 flex items-baseline justify-between text-sm">
              <span className="text-[#101828]">
                {consumo.data?.usadas ?? 0} de {consumo.data?.cota || "—"} conversas
              </span>
              <b>{pctUso}%</b>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#EAECF0]">
              <div className="h-full rounded-full bg-[#1A56DB]" style={{ width: `${pctUso}%` }} />
            </div>
            <p className="mt-2 text-[12px] text-[#667085]">
              Quando chegar ao limite, a Lu pausa e avisa você.
            </p>
          </V2Card>
        </div>
      </div>
    </div>
  );
}

function Avatar({ role }: { role: "user" | "assistant" }) {
  if (role === "user") {
    return (
      <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center shrink-0">
        <User className="w-4 h-4 text-slate-600 dark:text-slate-300" />
      </div>
    );
  }
  return (
    <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center shrink-0 shadow">
      <Bot className="w-4 h-4 text-white" />
    </div>
  );
}

function MessageBubble({ msg }: { msg: Msg }) {
  const isUser = msg.role === "user";
  return (
    <div className={`flex gap-3 items-start ${isUser ? "flex-row-reverse" : ""}`}>
      <Avatar role={msg.role} />
      <div className={`max-w-[80%] space-y-2 ${isUser ? "items-end" : ""}`}>
        <div
          className={`rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap leading-relaxed ${
            isUser
              ? "bg-blue-600 text-white rounded-tr-none"
              : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-none"
          }`}
        >
          {/* V-33: renderização via react-markdown (sem dangerouslySetInnerHTML).
              Links/imagens desativados — saída de LLM não deve navegar/embed. */}
          <ReactMarkdown
            allowedElements={["p", "strong", "em", "code", "ul", "ol", "li", "br"]}
            unwrapDisallowed
            components={{
              code: ({ children }: { children?: ReactNode }) => (
                <code className="px-1 py-0.5 bg-black/10 rounded text-xs">{children}</code>
              ),
              a: ({ children }: { children?: ReactNode }) => <>{children}</>,
              img: () => null,
            }}
          >
            {msg.content}
          </ReactMarkdown>
        </div>
        {msg.tools && msg.tools.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {msg.tools.map((t, i) => (
              <Badge key={i} variant="outline" className="text-[10px] gap-1 font-mono">
                <Wrench className="w-3 h-3" /> {t.name}
              </Badge>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
