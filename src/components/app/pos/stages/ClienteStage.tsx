import React, { useState } from 'react';
import { Search, UserPlus, Phone, CreditCard, Award, Wallet, History, ChevronRight } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

interface ClienteStageProps {
  onSelect: (cliente: any) => void;
  clienteSelecionado: any | null;
  onContinue: () => void;
  clientes: any[];
}

export const ClienteStage: React.FC<ClienteStageProps> = ({ 
  onSelect, 
  clienteSelecionado, 
  onContinue,
  clientes 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isNewClient, setIsNewClient] = useState(false);

  const filteredClientes = clientes.filter(c => 
    c.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.whatsapp && c.whatsapp.includes(searchTerm))
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 h-full">
      {/* Área Principal - Busca e Lista */}
      <div className="lg:col-span-2 space-y-6 flex flex-col h-full">
        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nome, telefone ou CPF..."
              className="h-14 pl-12 bg-white border-none shadow-sm rounded-2xl text-lg font-semibold"
            />
          </div>
          <Button 
            className="h-14 px-8 rounded-2xl bg-blue-600 hover:bg-blue-700 font-black text-xs uppercase tracking-widest gap-2 shadow-lg shadow-blue-600/20"
            onClick={() => setIsNewClient(true)}
          >
            <UserPlus className="w-5 h-5" /> Novo Cliente
          </Button>
        </div>

        <div className="flex-1 min-h-0 bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-sm font-black uppercase tracking-[0.2em] text-slate-400">Clientes Encontrados</h3>
            <Badge variant="outline" className="rounded-lg">{filteredClientes.length} resultados</Badge>
          </div>
          
          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-3">
              <Button
                variant="ghost"
                className="w-full h-20 justify-start px-6 rounded-2xl bg-slate-50 border border-dashed border-slate-200 hover:bg-slate-100 group"
                onClick={() => {
                  onSelect(null);
                  onContinue();
                }}
              >
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 group-hover:text-blue-600 transition-colors">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div className="ml-4 text-left">
                  <p className="font-black text-sm text-slate-900">Venda sem cliente identificado</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Venda rápida (Consumidor Final)</p>
                </div>
              </Button>

              {filteredClientes.map((cliente) => (
                <Card 
                  key={cliente.id}
                  className={cn(
                    "cursor-pointer hover:border-blue-600 transition-all border shadow-none",
                    clienteSelecionado?.id === cliente.id ? "border-blue-600 bg-blue-50/50" : "border-slate-100"
                  )}
                  onClick={() => onSelect(cliente)}
                >
                  <CardContent className="p-4 flex items-center">
                    <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center text-slate-400 font-black">
                      {cliente.nome.charAt(0)}
                    </div>
                    <div className="ml-4 flex-1">
                      <h4 className="font-black text-slate-900">{cliente.nome}</h4>
                      <div className="flex items-center gap-4 mt-1">
                        <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                          <Phone className="w-3 h-3" /> {cliente.whatsapp || 'N/A'}
                        </span>
                        {cliente.total_compras > 0 && (
                          <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-500 uppercase tracking-widest">
                            <History className="w-3 h-3" /> {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cliente.total_compras / 100)} em compras
                          </span>
                        )}
                      </div>
                    </div>
                    {clienteSelecionado?.id === cliente.id && (
                      <Badge className="bg-blue-600 text-white border-none px-3 py-1 font-black text-[9px] uppercase tracking-widest">Selecionado</Badge>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </div>
      </div>

      {/* Área Lateral - Informações do Cliente Selecionado */}
      <div className="space-y-6 flex flex-col h-full">
        <div className="flex-1 bg-slate-950 rounded-3xl p-8 text-white relative overflow-hidden flex flex-col">
          <div className="relative z-10 flex flex-col h-full">
            {clienteSelecionado ? (
              <div className="space-y-8 flex-1">
                <div>
                  <p className="text-blue-400 text-[10px] font-black uppercase tracking-[0.3em] mb-2">Cliente Selecionado</p>
                  <h2 className="text-2xl font-black">{clienteSelecionado.nome}</h2>
                  <p className="text-slate-400 font-bold text-sm mt-1">{clienteSelecionado.whatsapp || 'Sem telefone'}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
                    <p className="text-white/40 text-[9px] font-black uppercase tracking-widest mb-1">Crédito</p>
                    <p className="text-blue-400 font-black">R$ {(clienteSelecionado.saldo_credito || 0) / 100}</p>
                  </div>
                  <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
                    <p className="text-white/40 text-[9px] font-black uppercase tracking-widest mb-1">Fidelidade</p>
                    <p className="text-emerald-400 font-black">{clienteSelecionado.pontos_fidelidade || 0} pts</p>
                  </div>
                  <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
                    <p className="text-white/40 text-[9px] font-black uppercase tracking-widest mb-1">Limite Crediário</p>
                    <p className="text-amber-400 font-black">R$ 1.500,00</p>
                  </div>
                  <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
                    <p className="text-white/40 text-[9px] font-black uppercase tracking-widest mb-1">Dívida</p>
                    <p className="text-red-400 font-black">R$ 0,00</p>
                  </div>
                </div>

                <div className="space-y-4 pt-4">
                   <div className="flex justify-between items-center px-1">
                      <span className="text-[10px] font-black uppercase tracking-widest text-white/30">Ticket Médio</span>
                      <span className="text-sm font-black">R$ 185,90</span>
                   </div>
                   <div className="flex justify-between items-center px-1">
                      <span className="text-[10px] font-black uppercase tracking-widest text-white/30">Total Gasto</span>
                      <span className="text-sm font-black">R$ 2.450,00</span>
                   </div>
                   <div className="flex justify-between items-center px-1">
                      <span className="text-[10px] font-black uppercase tracking-widest text-white/30">Última Compra</span>
                      <span className="text-sm font-black">12/05/2026</span>
                   </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center opacity-40">
                <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center mb-4">
                  <CreditCard className="w-8 h-8" />
                </div>
                <p className="text-xs font-black uppercase tracking-widest">Nenhum cliente selecionado</p>
                <p className="text-[10px] font-medium text-slate-500 mt-1">Busque ou cadastre um cliente à esquerda</p>
              </div>
            )}

            <Button
              disabled={!clienteSelecionado && searchTerm !== ''}
              onClick={onContinue}
              className="w-full h-16 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-sm uppercase tracking-widest mt-8 shadow-xl shadow-blue-600/20 gap-3"
            >
              Continuar <ChevronRight className="w-5 h-5" />
            </Button>
          </div>
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 rounded-full blur-[100px] -mr-32 -mt-32"></div>
        </div>
      </div>
    </div>
  );
};
