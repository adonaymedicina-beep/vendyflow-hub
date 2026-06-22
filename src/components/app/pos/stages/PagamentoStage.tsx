import React, { useState, useEffect } from 'react';
import { QrCode, Banknote, CreditCard, FileText, Store, Repeat, Layers, ChevronRight, ChevronLeft, Check, ShieldCheck, Receipt, MessageSquare, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface PagamentoStageProps {
  totalVenda: number;
  pagamentos: any[];
  setPagamentos: (pagamentos: any[]) => void;
  onContinue: () => void;
  onBack: () => void;
  cliente: any | null;
  taxas: any[];
  loading?: boolean;
}

const brl = (cents: number) => `R$ ${(cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

const formas = [
  { key: 'pix', label: 'PIX', icon: QrCode },
  { key: 'dinheiro', label: 'Dinheiro', icon: Banknote },
  { key: 'credito', label: 'Cartão Crédito', icon: CreditCard },
  { key: 'debito', label: 'Cartão Débito', icon: CreditCard },
  { key: 'credito_loja', label: 'Crédito Loja', icon: Store },
  { key: 'saldo_troca', label: 'Saldo (Troca)', icon: Repeat },
  { key: 'multiplas', label: 'Múltiplas Formas', icon: Layers },
];

export const PagamentoStage: React.FC<PagamentoStageProps> = ({
  totalVenda, pagamentos, setPagamentos, onContinue, onBack, loading,
}) => {
  const [forma, setForma] = useState<string>('dinheiro');
  const [valorInput, setValorInput] = useState((totalVenda / 100).toFixed(2));
  const [obsOpen, setObsOpen] = useState(false);
  const [obs, setObs] = useState('');

  useEffect(() => {
    setValorInput((totalVenda / 100).toFixed(2));
    setPagamentos([{ forma_pagamento: 'dinheiro', valor: totalVenda, parcelas: 1 }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalVenda]);

  const setarFormaUnica = (key: string) => {
    setForma(key);
    setPagamentos([{ forma_pagamento: key, valor: totalVenda, parcelas: 1 }]);
  };

  const formaSelecionada = formas.find(f => f.key === forma) || formas[1];

  return (
    <div className="h-full flex flex-col gap-4">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-4 flex-1 min-h-0 overflow-auto">
        {/* LEFT - Métodos */}
        <div className="bg-white rounded-xl border border-slate-100 p-6 flex flex-col">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-semibold text-sm">4</div>
            <h2 className="text-xl font-semibold text-slate-900">Pagamento</h2>
          </div>
          <p className="text-sm font-semibold text-slate-400 ml-11 mb-6">Escolha a forma de pagamento e finalize sua compra.</p>

          <p className="text-sm font-semibold text-slate-700 mb-3">Formas de pagamento</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            {formas.slice(0, 4).map(o => (
              <FormaCard key={o.key} active={forma === o.key} onClick={() => setarFormaUnica(o.key)} icon={o.icon} label={o.label} />
            ))}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            {formas.slice(4).map(o => (
              <FormaCard key={o.key} active={forma === o.key} onClick={() => setarFormaUnica(o.key)} icon={o.icon} label={o.label} />
            ))}
          </div>

          <p className="text-sm font-semibold text-slate-700 mb-3">Pagamento selecionado</p>
          <div className="rounded-lg border border-slate-100 p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <formaSelecionada.icon className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-sm text-slate-900">{formaSelecionada.label}</p>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-slate-400 font-bold text-xs">Total a pagar:</span>
              <span className="font-semibold text-blue-600">{brl(totalVenda)}</span>
              <ChevronDown className="w-4 h-4 text-slate-300" />
            </div>
            <Input
              type="number"
              value={valorInput}
              onChange={(e) => setValorInput(e.target.value)}
              className="w-28 h-10 text-center font-semibold text-sm bg-slate-50 border-slate-100 rounded-lg"
            />
          </div>

          <button
            onClick={() => setObsOpen(!obsOpen)}
            className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-blue-600 hover:text-blue-700 w-fit"
          >
            <MessageSquare className="w-4 h-4" /> Adicionar observação (opcional)
          </button>
          {obsOpen && (
            <Input
              value={obs}
              onChange={(e) => setObs(e.target.value)}
              placeholder="Observação do pagamento..."
              className="mt-2 h-11 bg-slate-50 border-slate-100 rounded-lg text-sm font-semibold"
            />
          )}
        </div>

        {/* RIGHT - Resumo */}
        <div className="flex flex-col gap-4">
          <div className="bg-white rounded-xl border border-slate-100 p-6">
            <div className="flex items-center gap-2 mb-5">
              <Receipt className="w-5 h-5 text-blue-600" />
              <h3 className="font-semibold text-slate-900">Resumo da venda</h3>
            </div>

            <div className="bg-blue-50 rounded-lg p-5 text-center mb-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500 mb-1">Total a pagar</p>
              <p className="text-4xl font-semibold text-blue-600">{brl(totalVenda)}</p>
            </div>

            <p className="text-xs font-semibold text-slate-700 border-b border-slate-100 pb-2 mb-3">Detalhes do pagamento</p>
            <div className="space-y-2 mb-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Forma selecionada</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                  <span className="text-sm font-semibold text-slate-900">{formaSelecionada.label}</span>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs font-bold text-slate-500">Valor</span>
                <span className="text-sm font-semibold text-slate-900">{brl(totalVenda)}</span>
              </div>
            </div>

            <Button
              disabled={loading}
              onClick={onContinue}
              className="w-full h-14 rounded-xl bg-blue-600 hover:bg-blue-700 font-semibold text-sm shadow-lg shadow-blue-600/20 gap-2"
            >
              {loading ? 'Processando...' : <>Finalizar venda <ChevronRight className="w-4 h-4" /></>}
            </Button>

            <div className="flex items-center justify-center gap-2 mt-3 text-xs text-slate-400 font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-500" /> Ambiente 100% seguro
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between bg-white rounded-xl border border-slate-100 p-4">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={onBack} className="h-12 rounded-xl font-semibold text-xs gap-2">
            <ChevronLeft className="w-4 h-4" /> Voltar
          </Button>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Total</p>
            <p className="text-lg font-semibold text-blue-600">{brl(totalVenda)}</p>
          </div>
        </div>
        <Button
          onClick={onContinue}
          disabled={loading}
          className="h-12 px-8 rounded-xl bg-blue-600 hover:bg-blue-700 font-semibold text-xs uppercase tracking-widest gap-2 shadow-lg shadow-blue-600/20"
        >
          <Check className="w-4 h-4" /> Finalizar venda · {brl(totalVenda)} <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};

const FormaCard: React.FC<{ active: boolean; onClick: () => void; icon: any; label: string }> = ({ active, onClick, icon: Icon, label }) => (
  <button
    onClick={onClick}
    className={cn(
      "relative h-24 rounded-lg border flex flex-col items-center justify-center gap-2 transition-all",
      active
        ? "border-blue-600 bg-blue-50/50 shadow-sm"
        : "border-slate-100 bg-white hover:border-slate-200"
    )}
  >
    <Icon className={cn("w-6 h-6", active ? "text-blue-600" : "text-slate-500")} />
    <span className={cn("text-xs font-semibold", active ? "text-blue-600" : "text-slate-700")}>{label}</span>
    {active && (
      <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center">
        <Check className="w-3 h-3" />
      </span>
    )}
  </button>
);
