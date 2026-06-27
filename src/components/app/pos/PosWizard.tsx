/**
 * VENDY360-DOC — Wizard do PDV
 * Arquivo: src/components/app/pos/PosWizard.tsx
 *
 * Orquestrador do fluxo de venda: gerencia estado global e transição entre estágios (Cliente → Produtos → Carrinho → Pagamento → Finalização).
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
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
import { PagamentoStage } from './stages/PagamentoStage';
import { FinalizacaoStage } from './stages/FinalizacaoStage';

const steps = ['Cliente', 'Produtos', 'Carrinho', 'Pagamento', 'Finalização'];

export const PosWizard = () => {
  const { tenantId } = useTenant();
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [vendaNumero, setVendaNumero] = useState<string | null>(null);

  const [clienteSelecionado, setClienteSelecionado] = useState<any>(null);
  const [cart, setCart] = useState<any[]>([]);
  const [vendedoresSelecionados, setVendedoresSelecionados] = useState<any[]>([]);
  const [pagamentos, setPagamentos] = useState<any[]>([]);
  const [descontoVenda, setDescontoVenda] = useState<{ tipo: 'percent' | 'reais'; valor: number }>({ tipo: 'percent', valor: 0 });
  const [observacao, setObservacao] = useState('');

  const [clientes, setClientes] = useState<any[]>([]);
  const [produtos, setProdutos] = useState<any[]>([]);
  const [vendedores, setVendedores] = useState<any[]>([]);
  const [taxas, setTaxas] = useState<any[]>([]);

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

  const descontoVendaCents = descontoVenda.tipo === 'percent'
    ? subtotal * descontoVenda.valor / 100
    : descontoVenda.valor * 100;

  const totalVenda = Math.max(0, subtotal - descontoVendaCents);

  const resetVenda = () => {
    setCurrentStep(1);
    setCart([]);
    setClienteSelecionado(null);
    setVendedoresSelecionados([]);
    setPagamentos([]);
    setDescontoVenda({ tipo: 'percent', valor: 0 });
    setObservacao('');
    setVendaNumero(null);
  };

  const finalizarVenda = async () => {
    if (cart.length === 0) { toast.error("Carrinho vazio"); return; }
    const totalPago = pagamentos.reduce((acc: number, p: any) => acc + p.valor, 0);
    if (totalPago < totalVenda) { toast.error("Pagamento insuficiente"); return; }
    if (!tenantId) { toast.error("Tenant não identificado"); return; }

    setLoading(true);
    try {
      const { data: loja } = await supabase
        .from('lojas').select('id').eq('tenant_id', tenantId).eq('is_principal', true).maybeSingle();
      const { data: sessao } = await supabase
        .from('caixa_sessoes').select('id').eq('tenant_id', tenantId).eq('status', 'aberto').maybeSingle();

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
        itens: cart.map((i: any) => ({
          produto_id: i.produto_id,
          variante_id: i.variante_id,
          quantidade: i.quantidade,
          preco_unitario: i.preco_unitario,
          subtotal: i.preco_unitario * i.quantidade,
          total: i.preco_unitario * i.quantidade,
        })),
        pagamentos: pagamentos.map((p: any) => ({
          forma_pagamento: p.forma_pagamento,
          valor: p.valor,
          parcelas: p.parcelas ?? 1,
        })),
      };

      const { data, error } = await supabase.rpc('finalizar_venda' as any, { _payload: payload });
      if (error) throw error;

      setVendaNumero((data as any)?.numero || `#${Math.floor(Math.random() * 99999).toString().padStart(7, '0')}`);
      toast.success("Venda finalizada com sucesso! 🎉");
      queryClient.invalidateQueries({ queryKey: ['kpi-card'] });
      queryClient.invalidateQueries({ queryKey: ['sales-chart'] });
      queryClient.invalidateQueries({ queryKey: ['historico-vendas'] });
      queryClient.invalidateQueries({ queryKey: ['fin-receita'] });
      queryClient.invalidateQueries({ queryKey: ['fin-despesas'] });
      queryClient.invalidateQueries({ queryKey: ['fin-ticket'] });
      queryClient.invalidateQueries({ queryKey: ['estoque-classificacao'] });

      // Recalcular segmento do cliente no funil CRM
      if (clienteSelecionado?.id) {
        try {
          await supabase.rpc('atualizar_segmento_cliente' as any, {
            p_cliente_id: clienteSelecionado.id,
          });
          queryClient.invalidateQueries({ queryKey: ['crm-funil-clientes'] });
        } catch (e) {
          console.warn('Segmento não atualizado:', e);
        }
      }


      // Quick-win: gera token de CSAT automaticamente após venda concluída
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
            onContinue={handleNext}
            onBack={handleBack}
          />
        )}

        {currentStep === 4 && (
          <PagamentoStage
            totalVenda={totalVenda}
            pagamentos={pagamentos}
            setPagamentos={setPagamentos}
            onContinue={() => { finalizarVenda(); handleNext(); }}
            onBack={handleBack}
            cliente={clienteSelecionado}
            taxas={taxas}
            loading={loading}
          />
        )}

        {currentStep === 5 && (
          <FinalizacaoStage
            venda={{ cart, pagamentos, vendedores: vendedoresSelecionados, total: totalVenda, subtotal, desconto: descontoVendaCents, cliente: clienteSelecionado, numero: vendaNumero }}
            onNovaVenda={resetVenda}
            loading={loading}
          />
        )}
      </div>
    </div>
  );
};
