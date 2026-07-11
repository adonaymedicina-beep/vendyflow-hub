/**
 * VENDY360-DOC — PDV — Etapa Pagamento
 * Arquivo: src/components/app/pos/stages/PagamentoStage.tsx
 *
 * Escolha de forma de pagamento, incluindo múltiplas formas com somatório validado.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import React, { useState, useEffect } from 'react';
import { QrCode, Banknote, CreditCard, Store, Repeat, Layers, ChevronRight, ChevronLeft, Check, ShieldCheck, Receipt, MessageSquare, Plus, Trash2 } from 'lucide-react';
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
  saldoCliente?: number;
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

const formasSimples = formas.filter(f => f.key !== 'multiplas');

export const PagamentoStage: React.FC<PagamentoStageProps> = ({
  totalVenda, pagamentos, setPagamentos, onContinue, onBack, cliente, saldoCliente = 0, loading,
}) => {
  const [forma, setForma] = useState<string>('dinheiro');
  const [multi, setMulti] = useState<any[]>([{ forma_pagamento: 'dinheiro', valor: totalVenda, parcelas: 1 }]);
  const [obsOpen, setObsOpen] = useState(false);
  const [obs, setObs] = useState('');

  useEffect(() => {
    if (forma !== 'multiplas') {
      setPagamentos([{ forma_pagamento: forma, valor: totalVenda, parcelas: 1 }]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalVenda]);

  const setarFormaUnica = (key: string) => {
    setForma(key);
    if (key === 'multiplas') {
      const init = multi.length ? multi : [{ forma_pagamento: 'dinheiro', valor: totalVenda, parcelas: 1 }];
      setMulti(init);
      setPagamentos(init);
    } else {
      setPagamentos([{ forma_pagamento: key, valor: totalVenda, parcelas: 1 }]);
    }
  };

  const updateMulti = (next: any[]) => {
    setMulti(next);
    setPagamentos(next);
  };

  const addLinha = () => {
    const totalAtual = multi.reduce((s, p) => s + (Number(p.valor) || 0), 0);
    const restante = Math.max(0, totalVenda - totalAtual);
    updateMulti([...multi, { forma_pagamento: 'pix', valor: restante, parcelas: 1 }]);
  };

  const removerLinha = (idx: number) => {
    updateMulti(multi.filter((_, i) => i !== idx));
  };

  const alterarLinha = (idx: number, patch: any) => {
    updateMulti(multi.map((p, i) => i === idx ? { ...p, ...patch } : p));
  };

  const totalPago = forma === 'multiplas' ? multi.reduce((s, p) => s + (Number(p.valor) || 0), 0) : totalVenda;
  const diferenca = totalVenda - totalPago;

  const formaSelecionada = formas.find(f => f.key === forma) || formas[1];

  // Validações para credito_loja / saldo_troca (compartilham a mesma carteira)
  const formasSaldo = ['credito_loja', 'credito_carteira', 'saldo_troca'];
  const usoSaldo = (pagamentos || [])
    .filter((p: any) => formasSaldo.includes(p.forma_pagamento))
    .reduce((s: number, p: any) => s + (Number(p.valor) || 0), 0);
  const precisaCliente = usoSaldo > 0 && !cliente?.id;
  const saldoInsuficiente = usoSaldo > 0 && !!cliente?.id && usoSaldo > saldoCliente;
  const saldoInvalido = precisaCliente || saldoInsuficiente;

  return (
    <div className="h-full flex flex-col gap-4">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-4 flex-1 min-h-0 overflow-auto">
        {/* LEFT - Métodos */}
        <div className="bg-white rounded-3xl border border-slate-100 p-6 flex flex-col">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-black text-sm">4</div>
            <h2 className="text-xl font-black text-slate-900">Pagamento</h2>
          </div>
          <p className="text-sm font-semibold text-slate-400 ml-11 mb-6">Escolha a forma de pagamento e finalize sua compra.</p>

          <p className="text-sm font-black text-slate-700 mb-3">Formas de pagamento</p>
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

          {forma === 'multiplas' && (
            <div className="border border-slate-100 rounded-2xl p-4 bg-slate-50/50">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-black text-slate-700">Dividir pagamento</p>
                <Button size="sm" onClick={addLinha} className="h-8 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-black gap-1">
                  <Plus className="w-3.5 h-3.5" /> Adicionar
                </Button>
              </div>

              <div className="space-y-2">
                {multi.map((p, idx) => (
                  <div key={idx} className="grid grid-cols-[1fr_140px_auto] gap-2 items-center bg-white rounded-xl p-2 border border-slate-100">
                    <select
                      value={p.forma_pagamento}
                      onChange={(e) => alterarLinha(idx, { forma_pagamento: e.target.value })}
                      className="h-10 rounded-lg border border-slate-100 bg-white text-xs font-bold text-slate-700 px-2"
                    >
                      {formasSimples.map(f => (
                        <option key={f.key} value={f.key}>{f.label}</option>
                      ))}
                    </select>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={(Number(p.valor) || 0) / 100}
                      onChange={(e) => alterarLinha(idx, { valor: Math.round(parseFloat(e.target.value || '0') * 100) })}
                      className="h-10 rounded-lg text-xs font-bold text-right"
                    />
                    <button
                      onClick={() => removerLinha(idx)}
                      disabled={multi.length === 1}
                      className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between text-xs font-black">
                <span className="text-slate-500">Total informado</span>
                <span className="text-slate-900">{brl(totalPago)}</span>
              </div>
              <div className={cn(
                "flex items-center justify-between text-xs font-black mt-1",
                diferenca === 0 ? "text-emerald-600" : "text-amber-600"
              )}>
                <span>{diferenca === 0 ? "Pagamento completo" : diferenca > 0 ? "Falta" : "Excedente"}</span>
                <span>{brl(Math.abs(diferenca))}</span>
              </div>
            </div>
          )}

          <button
            onClick={() => setObsOpen(!obsOpen)}
            className="mt-4 inline-flex items-center gap-2 text-xs font-black text-blue-600 hover:text-blue-700 w-fit"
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
          <div className="bg-white rounded-3xl border border-slate-100 p-6">
            <div className="flex items-center gap-2 mb-5">
              <Receipt className="w-5 h-5 text-blue-600" />
              <h3 className="font-black text-slate-900">Resumo da venda</h3>
            </div>

            <div className="bg-blue-50 rounded-2xl p-5 text-center mb-5">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-1">Total a pagar</p>
              <p className="text-4xl font-black text-blue-600">{brl(totalVenda)}</p>
            </div>

            <p className="text-xs font-black text-slate-700 border-b border-slate-100 pb-2 mb-3">Detalhes do pagamento</p>
            <div className="space-y-2 mb-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Forma selecionada</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                  <span className="text-sm font-black text-slate-900">{formaSelecionada.label}</span>
                </div>
              </div>
              {forma === 'multiplas' && (
                <div className="space-y-1 pt-2">
                  {multi.map((p, i) => {
                    const f = formasSimples.find(x => x.key === p.forma_pagamento);
                    return (
                      <div key={i} className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 font-bold">{f?.label}</span>
                        <span className="text-slate-900 font-black">{brl(Number(p.valor) || 0)}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {saldoInvalido && (
              <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800">
                {precisaCliente
                  ? 'Selecione um cliente para usar Crédito da Loja ou Saldo de Troca.'
                  : `Saldo insuficiente. Disponível: ${brl(saldoCliente)} — solicitado: ${brl(usoSaldo)}.`}
              </div>
            )}
            <Button
              disabled={loading || saldoInvalido || (forma === 'multiplas' && diferenca !== 0)}
              onClick={onContinue}
              className="w-full h-14 rounded-xl bg-blue-600 hover:bg-blue-700 font-black text-sm shadow-lg shadow-blue-600/20 gap-2"
            >
              {loading ? 'Processando...' : <>Finalizar venda <ChevronRight className="w-4 h-4" /></>}
            </Button>

          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between bg-white rounded-3xl border border-slate-100 p-4">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={onBack} className="h-12 rounded-xl font-black text-xs gap-2">
            <ChevronLeft className="w-4 h-4" /> Voltar
          </Button>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total</p>
            <p className="text-lg font-black text-blue-600">{brl(totalVenda)}</p>
          </div>
        </div>
        <Button
          onClick={onContinue}
          disabled={loading || saldoInvalido || (forma === 'multiplas' && diferenca !== 0)}
          className="h-12 px-8 rounded-xl bg-blue-600 hover:bg-blue-700 font-black text-xs uppercase tracking-widest gap-2 shadow-lg shadow-blue-600/20"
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
      "relative h-24 rounded-2xl border flex flex-col items-center justify-center gap-2 transition-all",
      active
        ? "border-blue-600 bg-blue-50/50 shadow-sm"
        : "border-slate-100 bg-white hover:border-slate-200"
    )}
  >
    <Icon className={cn("w-6 h-6", active ? "text-blue-600" : "text-slate-500")} />
    <span className={cn("text-xs font-black", active ? "text-blue-600" : "text-slate-700")}>{label}</span>
    {active && (
      <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center">
        <Check className="w-3 h-3" />
      </span>
    )}
  </button>
);
