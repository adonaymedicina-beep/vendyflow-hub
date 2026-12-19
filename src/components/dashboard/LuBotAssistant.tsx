/**
 * VENDY360-DOC — Assistente Lu (Dashboard)
 * Arquivo: src/components/dashboard/LuBotAssistant.tsx
 *
 * Card de conversa com a Lu real (assistenteChat + tools operacionais).
 * Substitui o antigo stub 'lu-bot-assistant'.
 */

import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { IconRobotFace, IconSend, IconUser } from "@tabler/icons-react";
import { assistenteChat } from "@/lib/lubot/assistente.functions";

type Msg = { role: "user" | "assistant"; content: string };

export const LuBotAssistant = () => {
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "Oi! Sou a Lu. Posso lançar despesas, consultar vendas do dia, caixa, contas a pagar e o resumo do mês. O que você precisa?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const userMessage = input.trim();
    setInput("");
    const next: Msg[] = [...messages, { role: "user", content: userMessage }];
    setMessages(next);
    setLoading(true);
    try {
      const payload = next.filter((m, i) => !(i === 0 && m.role === "assistant"));
      const res: any = await assistenteChat({ data: { messages: payload } });
      const texto = res?.error ? `Não consegui: ${res.error}` : res?.text || "Pronto.";
      setMessages((prev) => [...prev, { role: "assistant", content: texto }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Tive um erro ao processar. Tente de novo em instantes." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full h-[450px] flex flex-col rounded-[14px] border border-[#E7E7EC] bg-white overflow-hidden">
      <CardHeader className="py-4 px-5 border-b border-[#E7E7EC]">
        <CardTitle className="text-sm font-semibold flex items-center justify-between text-[#1A44B4]">
          <span className="flex items-center gap-2.5">
            <span className="flex items-center justify-center w-8 h-8 rounded-[10px] bg-[#EEF3FF]">
              <IconRobotFace className="w-4 h-4 text-[#1A56DB]" stroke={1.75} />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-sm font-semibold">Lu · Assistente</span>
              <span className="text-[12px] font-normal text-[#6B6B80]">Operações da sua loja</span>
            </span>
          </span>
        </CardTitle>
      </CardHeader>

      <CardContent className="flex-1 p-0 flex flex-col overflow-hidden bg-white">
        <ScrollArea className="flex-1 p-5" ref={scrollRef}>
          <div className="space-y-4">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex gap-2 ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {m.role === "assistant" && (
                  <span className="flex items-center justify-center w-7 h-7 rounded-full bg-[#EEF3FF] shrink-0">
                    <IconRobotFace className="w-4 h-4 text-[#1A56DB]" stroke={1.75} />
                  </span>
                )}
                <div
                  className={`max-w-[80%] rounded-[14px] px-4 py-2.5 text-[13px] leading-relaxed ${
                    m.role === "user" ? "bg-[#1A56DB] text-white" : "bg-[#EEF3FF] text-[#1A44B4]"
                  }`}
                >
                  {m.content}
                </div>
                {m.role === "user" && (
                  <span className="flex items-center justify-center w-7 h-7 rounded-full bg-[#EEF3FF] shrink-0">
                    <IconUser className="w-4 h-4 text-[#1A56DB]" stroke={1.75} />
                  </span>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-[#EEF3FF] rounded-[14px] px-4 py-3">
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-[#1A56DB] rounded-full animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-1.5 h-1.5 bg-[#1A56DB] rounded-full animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-1.5 h-1.5 bg-[#1A56DB] rounded-full animate-bounce" />
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        <div className="p-3 border-t border-[#E7E7EC] flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="Ex: lança R$ 120 de combustível"
            className="text-[13px] h-11 rounded-[12px] bg-white border border-[#E7E7EC] focus-visible:ring-[#1A56DB]"
          />
          <Button
            size="icon"
            onClick={handleSend}
            disabled={loading}
            className="h-11 w-11 rounded-[12px] bg-[#1A56DB] hover:bg-[#4335d6]"
          >
            <IconSend className="w-4 h-4" stroke={1.75} />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
