/**
 * VENDY360-DOC — Comprovante de Venda
 * Arquivo: src/components/app/pos/Receipt.tsx
 *
 * Renderiza recibo branded (380px) com print, exportação PDF e compartilhamento WhatsApp.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import React, { useEffect, useRef, useState } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  IconCalendar,
  IconUser,
  IconUserCircle,
  IconDeviceDesktop,
  IconQrcode,
  IconCreditCard,
  IconCash,
  IconPrinter,
  IconFileTypePdf,
  IconBrandWhatsapp,
} from '@tabler/icons-react';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/hooks/use-tenant';
import { toast } from 'sonner';

const brl = (cents: number) =>
  `R$ ${(cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

const getIniciais = (nome: string) => {
  if (!nome) return 'LJ';
  const partes = nome.trim().split(/\s+/).slice(0, 2);
  return partes.map((p) => p[0]?.toUpperCase() ?? '').join('') || 'LJ';
};

const formatNumero = (n: string | number | null | undefined) => {
  if (!n) return '000000';
  const s = String(n).replace(/\D/g, '');
  if (!s) return String(n);
  return s.padStart(6, '0');
};

const formatEndereco = (e: any): string => {
  if (!e) return '';
  if (typeof e === 'string') return e;
  const partes = [e.logradouro, e.numero, e.bairro, e.cidade, e.uf]
    .filter(Boolean)
    .join(', ');
  return partes;
};

const pagamentoMeta: Record<string, { label: string; Icon: any }> = {
  pix: { label: 'PIX', Icon: IconQrcode },
  dinheiro: { label: 'Dinheiro', Icon: IconCash },
  credito: { label: 'Cartão de crédito', Icon: IconCreditCard },
  credit_card: { label: 'Cartão de crédito', Icon: IconCreditCard },
  debito: { label: 'Cartão de débito', Icon: IconCreditCard },
  debit_card: { label: 'Cartão de débito', Icon: IconCreditCard },
  cash: { label: 'Dinheiro', Icon: IconCash },
  credito_loja: { label: 'Crédito da loja', Icon: IconCreditCard },
  saldo_troca: { label: 'Saldo de troca', Icon: IconCreditCard },
  multiplas: { label: 'Múltiplas formas', Icon: IconCreditCard },
};

interface ReceiptProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  venda: {
    numero?: string | null;
    cart: any[];
    pagamentos: any[];
    vendedores: any[];
    cliente: any | null;
    total: number;
    subtotal?: number;
    desconto?: number;
    pdvName?: string;
  };
}

export const Receipt: React.FC<ReceiptProps> = ({ open, onOpenChange, venda }) => {
  const { tenantId } = useTenant();
  const [loja, setLoja] = useState<any>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!tenantId || !open) return;
    supabase
      .from('lojas')
      .select('nome, endereco, cnpj_especifico, telefone_contato')
      .eq('tenant_id', tenantId)
      .eq('is_principal', true)
      .maybeSingle()
      .then(({ data }) => setLoja(data));
  }, [tenantId, open]);

  const subtotal =
    venda.subtotal ??
    venda.cart.reduce((acc, i) => acc + i.preco_unitario * i.quantidade, 0);
  const desconto = venda.desconto ?? Math.max(0, subtotal - venda.total);

  const pgto = venda.pagamentos?.[0]?.forma_pagamento ?? 'dinheiro';
  const pgtoMulti = (venda.pagamentos?.length ?? 0) > 1;
  const meta = pgtoMulti
    ? pagamentoMeta.multiplas
    : pagamentoMeta[pgto] ?? pagamentoMeta.dinheiro;

  const nomeLoja = loja?.nome ?? 'Minha Loja';
  const iniciais = getIniciais(nomeLoja);
  const endereco = formatEndereco(loja?.endereco);
  const cnpj = loja?.cnpj_especifico ?? '';
  const telefone = loja?.telefone_contato ?? '';

  const receiptMessage =
    loja?.endereco?.receipt_message ?? 'Obrigada pela preferência!';
  const exchangePolicy =
    loja?.endereco?.exchange_policy ?? 'Troca em até 30 dias com nota fiscal.';

  const dataFmt = new Date().toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const vendedorNome = venda.vendedores?.[0]?.nome ?? 'Não informado';
  const clienteNome = venda.cliente?.nome ?? null;
  const pdvNome = venda.pdvName ?? 'Caixa 01';
  const numero = formatNumero(venda.numero);

  const handleImprimir = () => window.print();

  const handlePdf = async () => {
    if (!cardRef.current) return;
    try {
      const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ]);
      const canvas = await html2canvas(cardRef.current, {
        scale: 2,
        backgroundColor: '#ffffff',
      });
      const img = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ unit: 'mm', format: [80, (canvas.height / canvas.width) * 80] });
      pdf.addImage(img, 'PNG', 0, 0, 80, (canvas.height / canvas.width) * 80);
      pdf.save(`comprovante-${numero}.pdf`);
    } catch (e) {
      console.error(e);
      toast.error('Erro ao gerar PDF');
    }
  };

  const handleWhats = () => {
    const tel = (venda.cliente?.whatsapp ?? venda.cliente?.telefone ?? '').replace(/\D/g, '');
    const linhas = [
      `*${nomeLoja}* — Comprovante de venda`,
      `Nº ${numero} · ${dataFmt}`,
      '',
      ...venda.cart.map(
        (i: any) =>
          `• ${i.nome ?? i.produto?.nome ?? 'Item'} (${i.quantidade}x) — ${brl(
            i.preco_unitario * i.quantidade,
          )}`,
      ),
      '',
      `Total: ${brl(venda.total)}`,
      `Pagamento: ${meta.label}`,
      '',
      receiptMessage,
    ].join('\n');
    const url = `https://wa.me/${tel ? '55' + tel : ''}?text=${encodeURIComponent(linhas)}`;
    window.open(url, '_blank');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[440px] p-0 bg-transparent border-none shadow-none">
        <style>{`@media print {
          body * { visibility: hidden; }
          #receipt-printable, #receipt-printable * { visibility: visible; }
          #receipt-printable { position: absolute; left: 0; top: 0; width: 100%; }
          .no-print { display: none !important; }
        }`}</style>

        <div className="max-w-[380px] mx-auto w-full">
          <div
            id="receipt-printable"
            ref={cardRef}
            className="bg-white rounded-3xl overflow-hidden shadow-2xl"
          >
            {/* HEADER */}
            <div className="p-5 text-white" style={{ background: '#4F3EF5' }}>
              <div
                className="w-[52px] h-[52px] rounded-full flex items-center justify-center text-white mb-3"
                style={{
                  background: 'rgba(255,255,255,0.15)',
                  border: '1.5px solid rgba(255,255,255,0.3)',
                  fontSize: 22,
                }}
              >
                {iniciais}
              </div>
              <div className="text-[16px] font-medium">{nomeLoja}</div>
              <div
                className="text-[11px] mt-1"
                style={{ color: 'rgba(255,255,255,0.7)', lineHeight: 1.6 }}
              >
                {endereco && <div>{endereco}</div>}
                {cnpj && <div>CNPJ: {cnpj}</div>}
                {telefone && <div>Tel: {telefone}</div>}
              </div>
            </div>

            {/* BODY */}
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span
                  className="rounded-full px-3 py-1 text-[11px] font-medium"
                  style={{ background: '#EEEDFE', color: '#3C3489' }}
                >
                  Venda concluída
                </span>
                <span className="text-[11px] text-muted-foreground">Nº {numero}</span>
              </div>

              <div className="space-y-2 text-[13px]">
                <InfoLine Icon={IconCalendar} label="Data" value={dataFmt} />
                <InfoLine Icon={IconUser} label="Vendedor" value={vendedorNome} />
                {clienteNome && (
                  <InfoLine Icon={IconUserCircle} label="Cliente" value={clienteNome} />
                )}
                <InfoLine Icon={IconDeviceDesktop} label="PDV" value={pdvNome} />
              </div>

              <div style={{ borderTop: '1.5px dashed #E5E7EB' }} />

              <div>
                <div className="text-[11px] uppercase text-muted-foreground mb-2">Itens</div>
                <div className="space-y-3">
                  {venda.cart.map((i: any, idx: number) => (
                    <div key={idx} className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="text-[13px] text-slate-900">
                          {i.nome ?? i.produto?.nome ?? 'Item'}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {i.quantidade} × {brl(i.preco_unitario)}
                        </div>
                      </div>
                      <div className="text-[13px] font-semibold text-slate-900">
                        {brl(i.preco_unitario * i.quantidade)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ borderTop: '0.5px solid #E5E7EB' }} />

              <div className="space-y-2">
                <div className="flex justify-between text-[13px]">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{brl(subtotal)}</span>
                </div>
                {desconto > 0 && (
                  <div className="flex justify-between text-[13px]">
                    <span className="text-muted-foreground">Desconto</span>
                    <span style={{ color: '#0F6E56' }}>− {brl(desconto)}</span>
                  </div>
                )}
                <div className="flex justify-between items-baseline pt-1">
                  <span className="text-[14px] font-bold text-slate-900">Total</span>
                  <span style={{ color: '#4F3EF5', fontSize: 20, fontWeight: 500 }}>
                    {brl(venda.total)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="rounded-full inline-flex items-center gap-1.5"
                  style={{
                    background: '#EEEDFE',
                    color: '#3C3489',
                    padding: '6px 12px',
                    fontSize: 12,
                    fontWeight: 500,
                  }}
                >
                  <meta.Icon size={14} />
                  {meta.label}
                </span>
                <span className="text-[11px] text-muted-foreground">— pagamento confirmado</span>
              </div>
            </div>

            {/* FOOTER */}
            <div
              className="px-5 py-4 text-center space-y-1 bg-secondary"
              style={{ borderTop: '0.5px solid #E5E7EB' }}
            >
              <div className="text-[12px] text-slate-700">{receiptMessage}</div>
              <div className="text-[11px] text-muted-foreground">{exchangePolicy}</div>
              <div className="text-[11px] text-muted-foreground pt-2">
                Gerado por <span style={{ color: '#4F3EF5', fontWeight: 600 }}>Vendy360</span>
              </div>
            </div>
          </div>

          {/* ACTIONS */}
          <div className="no-print grid grid-cols-3 gap-2 mt-4">
            <Button variant="outline" onClick={handleImprimir} className="gap-1">
              <IconPrinter size={16} /> Imprimir
            </Button>
            <Button variant="outline" onClick={handlePdf} className="gap-1">
              <IconFileTypePdf size={16} /> PDF
            </Button>
            <Button
              onClick={handleWhats}
              className="gap-1 text-white"
              style={{ background: '#4F3EF5' }}
            >
              <IconBrandWhatsapp size={16} /> WhatsApp
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const InfoLine: React.FC<{ Icon: any; label: string; value: string }> = ({
  Icon,
  label,
  value,
}) => (
  <div className="flex items-center justify-between gap-3">
    <div className="flex items-center gap-2 text-muted-foreground">
      <Icon size={15} />
      <span className="text-[12px]">{label}</span>
    </div>
    <span className="text-[13px] font-semibold text-slate-900 text-right truncate max-w-[60%]">
      {value}
    </span>
  </div>
);
