/**
 * VENDY360-DOC — View do Painel Admin — CommunicationView
 * Arquivo: src/components/admin/CommunicationView.tsx
 *
 * Visão do super admin (acessível apenas via /admin).
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Send, Users, MessageSquare, AlertCircle, Clock, CheckCircle2 } from "lucide-react";
import { callAdminApi } from "@/lib/admin-api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function CommunicationView() {
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([
    { id: 1, title: "Manutenção Programada", date: "Ontem, 22:00", count: 48, status: "sent" },
    { id: 2, title: "Novo Recurso: Gemini AI", date: "05/06/2026", count: 42, status: "sent" },
  ]);

  const handleBroadcast = async () => {
    if (!message.trim()) return toast.error("Digite uma mensagem");
    if (message.length > 1000) return toast.error("Mensagem excede 1000 caracteres");

    setLoading(true);
    try {
      const filterObj = filter === "all" ? {} : { status: filter };

      // Etapa 1 — preview: descobre a contagem real
      const preview = await callAdminApi("broadcast-wpp", { message, filter: filterObj });
      const count = Number(preview?.count ?? 0);
      if (!count) {
        toast.error("Nenhum destinatário para esse filtro");
        return;
      }

      // Etapa 2 — confirmação dupla: o admin digita o número
      const typed = window.prompt(
        `Você está prestes a disparar para ${count} lojistas.\n\nDigite o número ${count} para confirmar:`,
      );
      if (typed === null) return;
      if (Number(typed) !== count) {
        toast.error("Confirmação inválida — broadcast cancelado");
        return;
      }

      // Etapa 3 — envio definitivo com expected_count
      const res = await callAdminApi("broadcast-wpp", {
        message,
        filter: filterObj,
        expected_count: count,
      });

      toast.success("Broadcast enviado para a fila", {
        description: `${res.count} lojistas serão notificados em breve.`,
      });

      setMessage("");
      setHistory([
        {
          id: Date.now(),
          title: message.substring(0, 30) + "...",
          date: "Agora",
          count: res.count,
          status: "sent",
        },
        ...history,
      ]);
    } catch (err: any) {
      toast.error(err?.message || "Erro ao enviar broadcast");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="lg:col-span-2 space-y-8">
        <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
          <CardHeader className="px-0 pt-0 mb-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center text-white">
                <MessageSquare className="w-5 h-5" />
              </div>
              <CardTitle className="text-xl font-bold text-slate-900">Broadcast WhatsApp</CardTitle>
            </div>
            <CardDescription className="font-bold">
              Envie notificações em massa para os lojistas ativos
            </CardDescription>
          </CardHeader>

          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase text-slate-400 tracking-widest px-1">
                  Público Alvo
                </label>
                <Select value={filter} onValueChange={setFilter}>
                  <SelectTrigger className="h-12 bg-slate-50 border-none font-bold rounded-xl focus:ring-slate-200">
                    <SelectValue placeholder="Selecione o plano" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-slate-100 shadow-xl">
                    <SelectItem value="all">Todos os Tenants Ativos</SelectItem>
                    <SelectItem value="trial">Apenas em Trial</SelectItem>
                    <SelectItem value="active">Apenas Pagantes</SelectItem>
                    <SelectItem value="suspended">Tenants Suspensos</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase text-slate-400 tracking-widest px-1">
                  Template
                </label>
                <Select defaultValue="manual">
                  <SelectTrigger className="h-12 bg-slate-50 border-none font-bold rounded-xl">
                    <SelectValue placeholder="Template de mensagem" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-slate-100 shadow-xl">
                    <SelectItem value="manual">Mensagem Livre</SelectItem>
                    <SelectItem value="maintenance">Manutenção Programada</SelectItem>
                    <SelectItem value="new-feature">Novo Recurso</SelectItem>
                    <SelectItem value="billing">Alerta de Faturamento</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium uppercase text-slate-400 tracking-widest px-1">
                Mensagem
              </label>
              <Textarea
                placeholder="Olá {{nome_loja}}, temos uma novidade..."
                className="min-h-[200px] bg-slate-50 border-none font-medium rounded-2xl p-6 focus-visible:ring-slate-200"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
              <p className="text-xs font-medium text-slate-400 italic">
                Use {"{{nome_loja}}"} para personalizar a mensagem.
              </p>
            </div>

            <Button
              className="w-full h-14 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm gap-2 rounded-2xl shadow-xl shadow-slate-200 transition-all active:scale-[0.98]"
              onClick={handleBroadcast}
              disabled={loading}
            >
              <Send className={cn("w-4 h-4", loading && "animate-pulse")} />
              {loading ? "Processando Fila..." : "Disparar Broadcast"}
            </Button>
          </div>
        </Card>
      </div>

      <div className="space-y-8">
        <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
          <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
            <Clock className="w-5 h-5 text-slate-400" /> Histórico Recente
          </h3>
          <div className="space-y-4">
            {history.map((h) => (
              <div key={h.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="flex justify-between items-start mb-2">
                  <p className="text-sm font-bold text-slate-900 leading-tight">{h.title}</p>
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="flex items-center justify-between mt-4">
                  <div className="flex items-center gap-2">
                    <Users className="w-3 h-3 text-slate-400" />
                    <span className="text-xs font-medium text-slate-500 uppercase">
                      {h.count} Destinatários
                    </span>
                  </div>
                  <span className="text-xs font-medium text-slate-300">{h.date}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="border-none shadow-sm bg-amber-50 border border-amber-100 rounded-[32px] p-8">
          <div className="flex items-center gap-3 mb-4">
            <AlertCircle className="w-6 h-6 text-amber-600" />
            <h4 className="font-bold text-amber-900 uppercase text-xs tracking-widest">
              Aviso Anti-Spam
            </h4>
          </div>
          <p className="text-xs font-medium text-amber-800 leading-relaxed">
            Evite disparos consecutivos em menos de 1 hora para prevenir bloqueios na Z-API. Use
            variáveis de personalização para aumentar a taxa de entrega.
          </p>
        </Card>
      </div>
    </div>
  );
}
