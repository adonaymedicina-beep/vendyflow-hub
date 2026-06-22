import { createFileRoute } from "@tanstack/react-router";
import { Search, History, RefreshCcw, DollarSign, User, Calendar, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/vendas/")({
  component: VendasHistory,
});

function VendasHistory() {
  const [searchTerm, setSearchTerm] = useState("");
  
  // Mock data for display
  const mockVendas = [
    { id: "1024", cliente: "Mariana Costa", total: 12500, data: "2026-06-07T14:30:00Z", status: "concluida", pagamento: "Cartão Débito" },
    { id: "1023", cliente: "Fernanda Lima", total: 45000, data: "2026-06-07T12:15:00Z", status: "concluida", pagamento: "PIX" },
    { id: "1022", cliente: "Cliente Final", total: 8500, data: "2026-06-07T10:00:00Z", status: "cancelada", pagamento: "Dinheiro" },
  ];

  const handleCancelVenda = async (id: string) => {
    // In a real app, this would call the RPC function 'cancelar_venda_completo'
    const confirm = window.confirm("Tem certeza que deseja cancelar esta venda? Esta ação reverterá estoque, caixa, metas e fidelidade.");
    if (confirm) {
      toast.promise(
        new Promise((resolve) => setTimeout(resolve, 1500)), // Simulate API call
        {
          loading: "Processando estorno completo...",
          success: "Venda cancelada e valores estornados com sucesso!",
          error: "Erro ao cancelar venda."
        }
      );
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Histórico de Vendas</h1>
          <p className="text-slate-500 font-bold text-sm">Gestão e cancelamento de transações</p>
        </div>
      </div>

      <Card className="border-none shadow-sm bg-white rounded-xl overflow-hidden">
        <div className="p-8 border-b border-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input 
              placeholder="Buscar por cliente ou código da venda..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-14 pl-12 bg-slate-50 border-none font-bold text-sm rounded-lg focus:ring-2 focus:ring-blue-100" 
            />
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="h-12 rounded-xl font-semibold text-xs uppercase tracking-widest border-slate-100">
              <Calendar className="w-4 h-4 mr-2" /> Filtrar Data
            </Button>
          </div>
        </div>
        
        <ScrollArea className="h-[600px]">
          <div className="divide-y divide-slate-50">
            {mockVendas.map((v) => (
              <div key={v.id} className="p-8 flex items-center justify-between hover:bg-slate-50/50 transition-all group">
                <div className="flex items-center gap-6">
                  <div className="w-14 h-14 bg-slate-50 rounded-lg flex items-center justify-center text-slate-300 font-semibold text-lg">
                    #{v.id}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-semibold text-slate-900">{v.cliente}</h4>
                      <Badge className={cn(
                        "font-semibold text-[9px] uppercase tracking-widest px-2 py-0.5 border-none",
                        v.status === 'concluida' ? "bg-emerald-100 text-emerald-600" : "bg-red-100 text-red-600"
                      )}>
                        {v.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(v.data).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" /> {v.pagamento}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-10">
                  <div className="text-right">
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-300 block mb-1">Total da Venda</span>
                    <span className="text-xl font-semibold text-slate-900">R$ {(v.total / 100).toFixed(2)}</span>
                  </div>
                  
                  {v.status !== 'cancelada' && (
                    <Button 
                      onClick={() => handleCancelVenda(v.id)}
                      variant="ghost" 
                      className="text-red-400 hover:text-red-600 hover:bg-red-50 font-semibold text-[10px] uppercase tracking-widest h-12 px-4 rounded-xl opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <RefreshCcw className="w-4 h-4 mr-2" /> Cancelar
                    </Button>
                  )}
                  
                  <Button variant="outline" size="icon" className="h-12 w-12 rounded-xl border-slate-100 text-slate-400">
                    <History className="w-5 h-5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </Card>
    </div>
  );
}

function Clock(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}