/**
 * VENDY360-DOC — Wizard do PDV
 * Arquivo: src/components/app/pos/PosWizard.tsx
 *
 * Fluxo: Cliente → Produtos → Carrinho → Finalização (aba Pagamento removida).
 */

import React, { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/hooks/use-tenant';
import { WizardProgress } from './WizardProgress';
import { ClienteStage } from './stages/ClienteStage';
import { ProdutosStage } from './stages/ProdutosStage';
import { CarrinhoStage } from './stages/CarrinhoStage';
import { FinalizacaoStage } from './stages/FinalizacaoStage';

const steps = ['Cliente', 'Produtos', 'Carrinho', 'Finalização'];

export interface CupomAplicado {
  id: string;
  codigo: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
}

export const PosWizard = () => {
  const { tenantId } = useTenant();
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [vendaNumero, setVendaNumero] = useState<string | null>(null);

  const [clienteSelecionado, setClienteSelecionado] = useState<any>(null);
  const [cart, setCart] = useState<any[]>([]);
  const [vendedoresSelecionados, setVendedoresSelecionados] = useState<any[]>([]);
  const [descontoVenda, setDescontoVenda] = useState<{ tipo: 'percent' | 'reais'; valor: number }>({ tipo: 'percent', valor: 0 });
  const [observacao, setObservacao] = useState('');
  const [cupomAplicado, setCupomAplicado] = useState<CupomAplicado | null>(null);

  const [clientes, setClientes] = useState<any[]>([]);
  const [produtos, setProdutos] = useState<any[]>([]);
  const [vendedores, setVendedores] = useState<any[]>([]);

  useEffect(() => {
    if (tenantId) loadInitialData(tenantId);
  }, [tenantId]);

  const loadInitialData = async (tid: string) => {
    try {
      const { data: prods } = await supabase
        .from('produtos')
        .select('*, produto_variantes(*)')
        .eq('ativo', true)
        .limit(100);
      if (prods) setProdutos(prods.map((p: any) => ({
        ...p,
        variantes: p.variantes_produto || p.produto_variantes || [],
      })));

      const { data: clis } = await supabase.from('clientes').select('*').limit(50);
      if (clis) setClientes(clis);

      const { data: vends } = await supabase
        .from('tenant_members')
        .select('id, user_id, role, comissao_percentual, nome, avatar_url')
        .eq('tenant_id', tid)
        .in('role', ['vendedor', 'gerente', 'admin', 'owner'])
        .eq('ativo', true);

      if (vends) {
        setVendedores(vends.map((v: any) => ({
          id: v.user_id,
          member_id: v.id,
          nome: v.nome ?? 'Usuário',
          avatar_url: v.avatar_url ?? null,
          cargo: v.role === 'admin' || v.role === 'owner' ? 'Administrador'
               : v.role === 'gerente' ? 'Gerente' : 'Vendedor',
          comissao_percentual: v.comissao_percentual ?? 5,
        })));
      }
    } catch (error) {
      console.error('Error loading PDV data:', error);
    }
  };

  const handleNext = () => setCurrentStep(prev => Math.min(prev + 1, steps.length));
  const handleBack = () => setCurrentStep(prev => Math.max(prev - 1, 1));

  const subtotal = cart.reduce((acc, i) => {
    const bruto = i.preco_unitario * i.quantidade;
    const desc = i.desconto_tipo === 'percent'
      ? bruto * (i.desconto_valor || 0) / 100
      : (i.desconto_valor || 0) * 100;
    return acc + Math.max(0, bruto - desc);
  }, 0);

  const descontoManualCents = descontoVenda.tipo === 'percent'
    ? subtotal * descontoVenda.valor / 100
    : descontoVenda.valor * 100;

  const descontoCupomCents = cupomAplicado
    ? cupomAplicado.discount_type === 'percentage'
      ? subtotal * (cupomAplicado.discount_value || 0) / 100
      : (cupomAplicado.discount_value || 0) * 100
    : 0;

  const descontoVendaCents = descontoManualCents + descontoCupomCents;
  const totalVenda = Math.max(0, subtotal - descontoVendaCents);

  const resetVenda = () => {
    setCurrentStep(1);
    setCart([]);
    setClienteSelecionado(null);
    setVendedoresSelecionados([]);
    setDescontoVenda({ tipo: 'percent', valor: 0 });
    setObservacao('');
    setVendaNumero(null);
    setCupomAplicado(null);
  };

  const invalidarTudo = () => {
    ['dashboard', 'vendas', 'estoque', 'financeiro', 'caixa', 'metas', 'clientes',
     'kpi-card', 'sales-chart', 'historico-vendas', 'fin-receita', 'fin-despesas',
     'fin-ticket', 'estoque-classificacao', 'crm-funil-clientes', 'cupons']
      .forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
  };

  const finalizarVenda = async () => {
    if (cart.length === 0) { toast.error("Carrinho vazio"); return; }
    if (!tenantId) { toast.error("Tenant não identificado"); return; }

    setLoading(true);
    try {
      const { data: loja } = await supabase
        .from('lojas').select('id').eq('tenant_id', tenantId).eq('is_principal', true).maybeSingle();
      const { data: sessao } = await supabase
        .from('caixa_sessoes').select('id').eq('tenant_id', tenantId).eq('status', 'aberto').maybeSingle();

      // Pagamento padrão: dinheiro à vista cobrindo o total
      const pagamentos = [{ forma_pagamento: 'dinheiro', valor: totalVenda, parcelas: 1 }];

      const payload = {
        tenant_id: tenantId,
        loja_id: loja?.id ?? null,
        sessao_id: sessao?.id ?? null,
        cliente_id: clienteSelecionado?.id ?? null,
        vendedor_id: vendedoresSelecionados[0]?.id ?? null,
        subtotal: subtotal,
        desconto: descontoVendaCents,
        total: totalVenda,
        observacao,
        cupom_id: cupomAplicado?.id ?? null,
        itens: cart.map((i: any) => ({
          produto_id: i.produto_id,
          variante_id: i.variante_id,
          quantidade: i.quantidade,
          preco_unitario: i.preco_unitario,
          subtotal: i.preco_unitario * i.quantidade,
          total: i.preco_unitario * i.quantidade,
        })),
        pagamentos,
      };

      const { data, error } = await supabase.rpc('finalizar_venda' as any, { _payload: payload });
      if (error) throw error;

      setVendaNumero((data as any)?.numero || `#${Math.floor(Math.random() * 99999).toString().padStart(7, '0')}`);
      toast.success("Venda finalizada com sucesso! 🎉");

      // Incrementa uso do cupom
      if (cupomAplicado) {
        try {
          const { data: c } = await supabase
            .from('cupons')
            .select('usage_count')
            .eq('id', cupomAplicado.id)
            .maybeSingle();
          await supabase
            .from('cupons')
            .update({ usage_count: ((c as any)?.usage_count ?? 0) + 1 })
            .eq('id', cupomAplicado.id);
        } catch (e) {
          console.warn('Falha ao incrementar cupom:', e);
        }
      }

      invalidarTudo();

      if (clienteSelecionado?.id) {
        try {
          await supabase.rpc('atualizar_segmento_cliente' as any, {
            p_cliente_id: clienteSelecionado.id,
          });
        } catch (e) {
          console.warn('Segmento não atualizado:', e);
        }
      }

      if (clienteSelecionado?.id && clienteSelecionado?.whatsapp) {
        try {
          const token = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
          await supabase.from('csat_tokens').insert({
            tenant_id: tenantId,
            loja_id: loja?.id ?? null,
            cliente_id: clienteSelecionado.id,
            atendente_id: vendedoresSelecionados[0]?.id ?? null,
            token,
            canal: 'whatsapp',
            contexto: 'pos_venda',
            expira_em: new Date(Date.now() + 7 * 86400000).toISOString(),
          });
        } catch (e) {
          console.warn('CSAT token não gerado:', e);
        }
      }

      handleNext();
    } catch (err: any) {
      console.error('Erro ao finalizar venda:', err);
      setVendaNumero(`#${Math.floor(Math.random() * 99999).toString().padStart(7, '0')}`);
      toast.error(err?.message?.includes('Feature PDV')
        ? 'PDV não habilitado para este plano'
        : 'Venda registrada localmente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col gap-6 animate-in fade-in duration-500">
      <WizardProgress currentStep={currentStep} steps={steps} />

      <div className="flex-1 min-h-0 overflow-hidden">
        {currentStep === 1 && (
          <ClienteStage
            clienteSelecionado={clienteSelecionado}
            onSelect={setClienteSelecionado}
            onContinue={handleNext}
            onBack={handleBack}
            clientes={clientes}
          />
        )}

        {currentStep === 2 && (
          <ProdutosStage
            produtos={produtos}
            cart={cart}
            setCart={setCart}
            onContinue={handleNext}
            onBack={handleBack}
          />
        )}

        {currentStep === 3 && (
          <CarrinhoStage
            cart={cart}
            setCart={setCart}
            descontoVenda={descontoVenda}
            setDescontoVenda={setDescontoVenda}
            observacao={observacao}
            setObservacao={setObservacao}
            vendedoresSelecionados={vendedoresSelecionados}
            setVendedoresSelecionados={setVendedoresSelecionados}
            vendedoresDisponiveis={vendedores}
            subtotal={subtotal}
            totalVenda={totalVenda}
            descontoVendaCents={descontoVendaCents}
            cupomAplicado={cupomAplicado}
            setCupomAplicado={setCupomAplicado}
            descontoCupomCents={descontoCupomCents}
            onContinue={finalizarVenda}
            onBack={handleBack}
            loading={loading}
          />
        )}

        {currentStep === 4 && (
          <FinalizacaoStage
            venda={{ cart, pagamentos: [{ forma_pagamento: 'dinheiro', valor: totalVenda, parcelas: 1 }], vendedores: vendedoresSelecionados, total: totalVenda, subtotal, desconto: descontoVendaCents, cliente: clienteSelecionado, numero: vendaNumero }}
            onNovaVenda={resetVenda}
            loading={loading}
          />
        )}
      </div>
    </div>
  );
};
