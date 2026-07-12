/**
 * VENDY360-DOC — View do Painel Admin — WaitlistView
 * Arquivo: src/components/admin/WaitlistView.tsx
 *
 * Visão do super admin (acessível apenas via /admin).
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Mail, MessageSquare, CheckCircle2, Clock, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function WaitlistView() {
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWaitlist();
  }, []);

  const fetchWaitlist = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("waitlist")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) console.error(error);
    else setEntries(data || []);
    setLoading(false);
  };

  const handleNotify = async (id: string) => {
    // Aqui chamaríamos a Edge Function para notificar
    toast.success("Notificação enviada", {
      description: "O lojista recebeu um convite por WhatsApp e Email.",
    });
    // Simular atualização
    setEntries(entries.map((e) => (e.id === id ? { ...e, notificado: true } : e)));
  };

  return (
    <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-700">
      <CardHeader className="p-8 border-b border-slate-50 flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-lg font-black text-slate-900">Lista de Espera</CardTitle>
          <CardDescription className="font-bold">
            Potenciais lojistas aguardando vagas ({entries.filter((e) => !e.notificado).length})
          </CardDescription>
        </div>
        <Button
          onClick={() => {
            const proximo = entries.find((e) => !e.notificado);
            if (!proximo) {
              toast.info("Ninguém pendente na fila.");
              return;
            }
            handleNotify(proximo.id);
          }}
          disabled={entries.every((e) => e.notificado)}
          className="bg-slate-900 font-black gap-2 rounded-xl h-11 px-6 shadow-lg shadow-slate-200"
        >
          <Send className="w-4 h-4" /> Notificar Próximo
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[600px]">
          {loading ? (
            <div className="p-12 text-center text-slate-400 font-black uppercase text-xs tracking-widest animate-pulse">
              Carregando lista de espera...
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={cn(
                        "w-12 h-12 rounded-2xl flex items-center justify-center font-black text-lg",
                        entry.notificado
                          ? "bg-emerald-100 text-emerald-600"
                          : "bg-slate-100 text-slate-400",
                      )}
                    >
                      {entry.nome[0].toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-black text-slate-900">{entry.nome}</h4>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                          <Mail className="w-3 h-3" /> {entry.email}
                        </span>
                        {entry.whatsapp && (
                          <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                            <MessageSquare className="w-3 h-3" /> {entry.whatsapp}
                          </span>
                        )}
                        <Badge
                          variant="outline"
                          className="text-[8px] font-black uppercase border-slate-200"
                        >
                          {entry.segmento || "Geral"}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-300 mb-1">
                        Entrou em
                      </p>
                      <p className="text-[11px] font-bold text-slate-600">
                        {new Date(entry.created_at).toLocaleDateString()}
                      </p>
                    </div>

                    {entry.notificado ? (
                      <div className="flex items-center gap-2 text-emerald-600 font-black text-[10px] uppercase tracking-widest bg-emerald-50 px-4 py-2 rounded-xl">
                        <CheckCircle2 className="w-4 h-4" /> Notificado
                      </div>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        className="font-black text-[10px] uppercase tracking-widest border-slate-200 h-9 px-4 rounded-xl hover:bg-slate-900 hover:text-white transition-all"
                        onClick={() => handleNotify(entry.id)}
                      >
                        Notificar Vaga
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              {entries.length === 0 && (
                <div className="p-12 text-center">
                  <Clock className="w-12 h-12 text-slate-100 mx-auto mb-4" />
                  <p className="text-slate-400 font-black uppercase text-xs tracking-widest">
                    Nenhum registro na lista de espera
                  </p>
                </div>
              )}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
