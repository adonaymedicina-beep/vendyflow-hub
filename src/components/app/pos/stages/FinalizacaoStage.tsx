/**
 * VENDY360-DOC — PDV — Etapa Finalização
 * Arquivo: src/components/app/pos/stages/FinalizacaoStage.tsx
 *
 * Confirma venda via RPC, abre comprovante, oferece nova venda ou envio por WhatsApp.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import React, { useEffect, useState } from 'react';
import { IconCircleCheck, IconPrinter, IconMessageCircle, IconPlus, IconEye, IconChevronRight, IconReceipt, IconCalendar, IconUser, IconCurrencyDollar, IconCreditCard, IconShieldCheck } from "@tabler/icons-react";
import { Receipt as ReceiptDialog } from '../Receipt';
import { Button } from '@/components/ui/button';

interface FinalizacaoStageProps {
  venda: any;
  onNovaVenda: () => void;
  loading: boolean;
}

const brl = (cents: number) => `R$ ${(cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

export const FinalizacaoStage: React.FC<FinalizacaoStageProps> = ({ venda, onNovaVenda, loading }) => {
  const dataFmt = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const formaPagamento = venda.pagamentos?.[0]?.forma_pagamento || 'dinheiro';
  const totalPago = venda.pagamentos?.reduce((a: number, p: any) => a + p.valor, 0) || venda.total;
  const [receiptOpen, setReceiptOpen] = useState(false);

  useEffect(() => {
    if (!loading) {
      const t = setTimeout(() => setReceiptOpen(true), 400);
      return () => clearTimeout(t);
    }
  }, [loading]);



  return (
    <div className="h-full flex flex-col gap-4">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-4 flex-1 min-h-0 overflow-auto">
        {/* LEFT - Sucesso */}
        <div className="bg-white rounded-3xl border border-slate-100 p-10 flex flex-col items-center justify-center">
          <div className="relative mb-6">
            <div className="absolute inset-0 -m-6 opacity-30">
              {[...Array(8)].map((_, i) => (
                <span key={i} className="absolute w-2 h-2 rounded-full" style={{
                  background: ['#60a5fa', '#34d399', '#f472b6', '#fbbf24'][i % 4],
                  top: `${Math.random() * 100}%`, left: `${Math.random() * 100}%`,
                }} />
              ))}
            </div>
            <div className="relative w-24 h-24 rounded-full bg-emerald-500 flex items-center justify-center shadow-xl shadow-emerald-500/30">
              <IconCircleCheck className="text-white" size={56} strokeWidth={3} />
            </div>
          </div>

          <h2 className="text-3xl font-semibold text-slate-900 mb-2">Venda realizada com sucesso!</h2>
          <p className="text-sm font-semibold text-slate-400 mb-8">Comprovante gerado e estoque atualizado.</p>

          <div className="grid grid-cols-2 gap-3 w-full max-w-md mb-3">
            <InfoCard icon={IconReceipt} label="Nº da venda" value={venda.numero || '#0000000'} />
            <InfoCard icon={IconCalendar} label="Data" value={dataFmt} />
            <InfoCard icon={IconUser} label="Cliente" value={venda.cliente?.nome || 'Consumidor Final'} />
            <InfoCard icon={IconCurrencyDollar} label="Total" value={brl(venda.total)} valueClass="text-emerald-500" />
          </div>

          <div className="w-full max-w-md rounded-2xl border border-slate-100 p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <IconCreditCard size={20} />
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Pagamento</p>
              <p className="text-sm font-semibold text-slate-900 capitalize">{formaPagamento.replace('_', ' ')}</p>
            </div>
            <p className="text-sm font-semibold text-slate-900">{brl(totalPago)}</p>
          </div>

          <div className="flex items-center gap-2 mt-6 text-xs font-semibold text-slate-400">
            <IconShieldCheck className="text-emerald-500" size={16} /> Seus dados estão protegidos
          </div>
        </div>

        {/* RIGHT - Próximas ações */}
        <div className="bg-white rounded-3xl border border-slate-100 p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-5">Próximas ações</h3>
          <div className="space-y-3">
            <ActionButton variant="primary" icon={IconReceipt} label="Ver comprovante" onClick={() => setReceiptOpen(true)} />
            <ActionButton variant="success" icon={IconMessageCircle} label="Enviar por WhatsApp" onClick={() => setReceiptOpen(true)} />
            <ActionButton variant="ghost" icon={IconPlus} label="Nova venda" onClick={onNovaVenda} />
            <ActionButton variant="ghost" icon={IconEye} label="Ver detalhes da venda" onClick={() => setReceiptOpen(true)} />
          </div>
        </div>
      </div>

      <ReceiptDialog open={receiptOpen} onOpenChange={setReceiptOpen} venda={venda} />
    </div>

  );
};

const InfoCard: React.FC<{ icon: any; label: string; value: string; valueClass?: string }> = ({ icon: Icon, label, value, valueClass = 'text-slate-900' }) => (
  <div className="rounded-2xl border border-slate-100 p-4 flex items-center gap-3">
    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
      <Icon className="w-5 h-5" />
    </div>
    <div className="min-w-0">
      <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">{label}</p>
      <p className={`text-sm font-semibold truncate ${valueClass}`}>{value}</p>
    </div>
  </div>
);

const ActionButton: React.FC<{ variant: 'primary' | 'success' | 'ghost'; icon: any; label: string; onClick: () => void }> = ({ variant, icon: Icon, label, onClick }) => {
  const styles = {
    primary: 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/20',
    success: 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/20',
    ghost: 'bg-white hover:bg-slate-50 text-slate-900 border border-slate-100',
  } as const;
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-3 p-4 rounded-2xl font-semibold text-sm transition-all ${styles[variant]}`}>
      <Icon className="w-5 h-5" />
      <span className="flex-1 text-left">{label}</span>
      <IconChevronRight className="opacity-70" size={16} />
    </button>
  );
};
