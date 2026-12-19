/**
 * VENDY360-DOC — Lu — Assistente IA
 * Arquivo: src/routes/app/assistente.tsx
 *
 * Chat com a IA Lu para perguntas operacionais sobre o negócio.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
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
import { Bot, Send, Sparkles, Wrench, User, Settings2, ExternalLink } from "lucide-react";
import { assistenteChat } from "@/lib/lubot/assistente.functions";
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
  "Gastei 150 reais com energia hoje",
  "Quanto vendi hoje?",
  "Mostra o saldo do caixa",
  "Lança uma despesa de 80 reais de internet, paga via pix",
  "Quais contas estão pendentes?",
  "Resumo financeiro do mês",
];

function AssistentePage() {
  const chat = useServerFn(assistenteChat);
  const { selectedLojaId } = useMultiLojaStore();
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

  return (
    <div className="p-6 max-w-4xl mx-auto h-[calc(100vh-4rem)] flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-blue-600" /> Lu — Assistente Operacional
          </h1>
          <p className="text-sm text-slate-500">
            Lance despesas, consulte caixa e vendas conversando. Sem precisar abrir telas.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Online
          </Badge>
          <Sheet>
            <SheetTrigger asChild>
              <Button size="icon" variant="ghost" aria-label="Configurar Lu">
                <Settings2 className="w-4 h-4" />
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
        </div>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden">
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
                <div className="bg-slate-100 dark:bg-slate-800 rounded-2xl rounded-tl-none px-4 py-3">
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

        {messages.length <= 1 && (
          <div className="px-6 pb-3 flex flex-wrap gap-2">
            {SUGESTOES.map((s) => (
              <button
                key={s}
                onClick={() => enviar(s)}
                className="text-xs px-3 py-1.5 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        <div className="border-t p-3 flex gap-2 items-end bg-white dark:bg-slate-900">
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
            placeholder="Ex: gastei 200 com fornecedor hoje no pix"
            rows={1}
            className="resize-none min-h-[44px] max-h-32"
            disabled={loading}
          />
          <Button
            onClick={() => enviar()}
            disabled={loading || !input.trim()}
            size="icon"
            className="h-11 w-11 shrink-0"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </Card>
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
