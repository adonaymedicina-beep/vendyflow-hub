/**
 * VENDY360-DOC — Assistente Lu (Dashboard)
 * Arquivo: src/components/dashboard/LuBotAssistant.tsx
 *
 * Card de entrada para conversar com a IA Lu a partir do dashboard.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import React, { useState, useEffect, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { IconMessage, IconSend, IconRobot, IconUser } from "@tabler/icons-react";
import { supabase } from "@/integrations/supabase/client";

export const LuBotAssistant = () => {
  const [messages, setMessages] = useState<{ role: 'bot' | 'user', content: string }[]>([
    { role: 'bot', content: 'Olá! Eu sou o Lu-IconRobot. Como posso ajudar com sua loja hoje?' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMessage = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('lu-bot-assistant', {
        body: { message: userMessage }
      });

      if (error) throw error;
      setMessages(prev => [...prev, { role: 'bot', content: data.response }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'bot', content: 'Desculpe, tive um erro ao processar sua pergunta.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full h-[450px] flex flex-col border-none shadow-xl bg-white dark:bg-slate-900 rounded-[2rem] overflow-hidden">
      <CardHeader className="py-5 px-6 border-b border-slate-50 dark:border-slate-800 bg-slate-900 text-white">
        <CardTitle className="text-sm font-semibold flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-xl">
              <IconRobot size={16} />
            </div>
            <div className="flex flex-col">
              <span className="text-sm uppercase tracking-widest">Lu-IconRobot</span>
              <span className="text-xs font-semibold text-blue-400 uppercase tracking-tighter">Inteligência de Vendas</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-semibold text-slate-400 uppercase">Online</span>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 p-0 flex flex-col overflow-hidden bg-slate-50/50 dark:bg-slate-900/50">
        <ScrollArea className="flex-1 p-6" ref={scrollRef}>
          <div className="space-y-6">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-[1.5rem] px-5 py-3 text-sm shadow-sm relative ${
                  m.role === 'user' 
                    ? 'bg-blue-600 text-white rounded-tr-none' 
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-tl-none border border-slate-100 dark:border-slate-700'
                }`}>
                  <p className="font-medium leading-relaxed">{m.content}</p>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white dark:bg-slate-800 rounded-[1.5rem] rounded-tl-none px-5 py-3 border border-slate-100 dark:border-slate-700">
                  <div className="flex gap-1">
                    <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:-0.3s]" />
                    <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:-0.15s]" />
                    <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" />
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
        <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex gap-2">
          <Input 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Analise minhas vendas..."
            className="text-sm h-12 rounded-xl bg-slate-50 dark:bg-slate-800 border-none font-semibold focus-visible:ring-blue-600"
          />
          <Button 
            size="icon" 
            onClick={handleSend} 
            disabled={loading}
            className="h-12 w-12 rounded-xl bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200 dark:shadow-none"
          >
            <IconSend size={16} />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
