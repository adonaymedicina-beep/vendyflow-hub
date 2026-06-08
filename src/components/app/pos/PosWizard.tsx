import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/hooks/use-tenant';
import { WizardProgress } from './WizardProgress';
import { ClienteStage } from './stages/ClienteStage';
import { ProdutosStage } from './stages/ProdutosStage';
import { CompreJuntoStage } from './stages/CompreJuntoStage';
import { VendedoresStage } from './stages/VendedoresStage';
import { PagamentoStage } from './stages/PagamentoStage';
import { FinalizacaoStage } from './stages/FinalizacaoStage';

const steps = [
  'Identificação',
  'Produtos',
  'Compre Junto',
  'Vendedoras',
  'Pagamento',
  'Finalização'
];

export const PosWizard = () => {
  const { tenantId } = useTenant();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Dados da Venda
  const [clienteSelecionado, setClienteSelecionado] = useState<any>(null);
  const [cart, setCart] = useState<any[]>([]);
  const [vendedoresSelecionados, setVendedoresSelecionados] = useState<any[]>([]);
  const [pagamentos, setPagamentos] = useState<any[]>([]);

  // Dados do Sistema
  const [clientes, setClientes] = useState<any[]>([]);
  const [produtos, setProdutos] = useState<any[]>([]);
  const [vendedores, setVendedores] = useState<any[]>([]);
  const [taxas, setTaxas] = useState<any[]>([]);

  useEffect(() => {
    if (tenantId) loadInitialData(tenantId);
  }, [tenantId]);

  const loadInitialData = async (tid: string) => {
    try {
      // Produtos com variantes (fallback de nome de relação)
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

      // Vendedores via tenant_members
      const { data: vends } = await supabase
        .from('tenant_members')
        .select('id, user_id, role, comissao_percentual, nome, avatar_url')
        .eq('tenant_id', tenantId)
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

  const totalVenda = cart.reduce((acc, i) => acc + i.preco_unitario * i.quantidade, 0);

  const finalizarVenda = async () => {
    if (cart.length === 0) {
      toast.error("Carrinho vazio");
      return;
    }

    const totalPago = pagamentos.reduce((acc: number, p: any) => acc + p.valor, 0);
    const totalVendaCalc = cart.reduce((acc: number, i: any) => acc + i.preco_unitario * i.quantidade, 0);

    if (totalPago < totalVendaCalc) {
      toast.error("Pagamento insuficiente");
      return;
    }

    if (!tenantId) {
      toast.error("Tenant não identificado");
      return;
    }

    setLoading(true);
    try {
      // Buscar loja principal do tenant
      const { data: loja } = await supabase
        .from('lojas')
        .select('id')
        .eq('tenant_id', tenantId)
        .eq('is_principal', true)
        .maybeSingle();

      // Buscar sessão de caixa aberta
      const { data: sessao } = await supabase
        .from('caixa_sessoes')
        .select('id')
        .eq('tenant_id', tenantId)
        .eq('status', 'aberto')
        .maybeSingle();

      const payload = {
        tenant_id: tenantId,
        loja_id: loja?.id ?? null,
        sessao_id: sessao?.id ?? null,
        cliente_id: clienteSelecionado?.id ?? null,
        vendedor_id: vendedoresSelecionados[0]?.id ?? null,
        subtotal: totalVendaCalc,
        desconto: 0,
        total: totalVendaCalc,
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

      const { error } = await supabase.rpc('finalizar_venda' as any, {
        _payload: payload,
      });

      if (error) throw error;

      toast.success("Venda finalizada com sucesso! 🎉");

      setCurrentStep(1);
      setCart([]);
      setClienteSelecionado(null);
      setVendedoresSelecionados([]);
      setPagamentos([]);
    } catch (err: any) {
      console.error('Erro ao finalizar venda:', err);
      toast.error(err?.message?.includes('Feature PDV')
        ? 'PDV não habilitado para este plano'
        : 'Erro ao registrar venda. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col animate-in fade-in duration-500">
      <WizardProgress currentStep={currentStep} steps={steps} />

      <div className="flex-1 min-h-0 overflow-hidden mt-4">
        {currentStep === 1 && (
          <ClienteStage
            clienteSelecionado={clienteSelecionado}
            onSelect={setClienteSelecionado}
            onContinue={handleNext}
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
          <CompreJuntoStage
            onContinue={handleNext}
            onBack={handleBack}
            onAddItem={(p) => {
              toast.success(`${p.nome} adicionado!`);
              handleNext();
            }}
            suggestions={produtos.slice(0, 4)}
          />
        )}

        {currentStep === 4 && (
          <VendedoresStage
            onContinue={handleNext}
            onBack={handleBack}
            vendedoresSelecionados={vendedoresSelecionados}
            setVendedoresSelecionados={setVendedoresSelecionados}
            vendedoresDisponiveis={vendedores}
            totalVenda={totalVenda}
          />
        )}

        {currentStep === 5 && (
          <PagamentoStage
            totalVenda={totalVenda}
            pagamentos={pagamentos}
            setPagamentos={setPagamentos}
            onContinue={handleNext}
            onBack={handleBack}
            cliente={clienteSelecionado}
            taxas={taxas}
          />
        )}

        {currentStep === 6 && (
          <FinalizacaoStage
            venda={{ cart, pagamentos, vendedores: vendedoresSelecionados }}
            onFinish={finalizarVenda}
            onBack={handleBack}
            loading={loading}
          />
        )}
      </div>
    </div>
  );
};
