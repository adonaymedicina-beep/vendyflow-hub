import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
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
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      // Mock data initially or real data from Supabase
      const { data: prods } = await supabase.from('produtos').select('*, produto_variantes(*)').eq('ativo', true).limit(100);
      if (prods) setProdutos(prods.map(p => ({
        ...p,
        variantes: p.produto_variantes || []
      })));

      const { data: clis } = await supabase.from('clientes').select('*').limit(50);
      if (clis) setClientes(clis);

      const { data: vends } = await (supabase as any).from('vendedores').select('*').eq('ativo', true);
      if (vends) setVendedores(vends);
      else {
        // Fallback mock
        setVendedores([
          { id: 'v1', nome: 'Mariana Silva', cargo: 'Vendedora Sênior' },
          { id: 'v2', nome: 'Ana Paula', cargo: 'Vendedora' },
          { id: 'v3', nome: 'Carla Souza', cargo: 'Gerente' }
        ]);
      }
    } catch (error) {
      console.error('Error loading PDV data:', error);
    }
  };

  const handleNext = () => setCurrentStep(prev => Math.min(prev + 1, steps.length));
  const handleBack = () => setCurrentStep(prev => Math.max(prev - 1, 1));

  const totalVenda = cart.reduce((acc, i) => acc + i.preco_unitario * i.quantidade, 0);

  const finalizarVenda = async () => {
    setLoading(true);
    try {
      // Simulação de finalização
      await new Promise(resolve => setTimeout(resolve, 2000));
      toast.success("Venda realizada com sucesso!");
      
      // Reset
      setCurrentStep(1);
      setCart([]);
      setClienteSelecionado(null);
      setVendedoresSelecionados([]);
      setPagamentos([]);
    } catch (error) {
      toast.error("Erro ao finalizar venda");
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
              // Lógica de adicionar simplificada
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
