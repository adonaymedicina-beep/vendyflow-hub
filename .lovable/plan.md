## Plano de Reformulação do PDV (Fluxo Wizard)

Reformularemos o PDV para um fluxo de 6 etapas (Cliente, Produtos, Compre Junto, Vendedores, Pagamento, Finalização) ocupando a área útil da tela, utilizando uma barra de progresso no topo.

### Passos de Implementação

1.  **Componente Wizard**
    - Criar `src/components/app/pos/PosWizard.tsx` com o estado centralizado para gerenciar a etapa atual (1 a 6) e dados da venda.
    - Implementar a barra de progresso horizontal persistente no topo.

2.  **Estrutura de Etapas**
    - Criar componentes modulares para cada etapa em `src/components/app/pos/stages/`:
        - `ClienteStage.tsx`
        - `ProdutosStage.tsx`
        - `CompreJuntoStage.tsx` (opcional/lógica condicional)
        - `VendedoresStage.tsx`
        - `PagamentoStage.tsx`
        - `FinalizacaoStage.tsx`

3.  **Migração de Lógica**
    - Transferir a lógica de estado do carrinho, seleção de clientes e pagamentos do arquivo `src/routes/app/pdv.tsx` para o novo fluxo.
    - Garantir a persistência de dados entre etapas.

4.  **Integração e Refatoração**
    - Substituir o conteúdo atual de `src/routes/app/pdv.tsx` pelo novo `PosWizard`.
    - Garantir que as funcionalidades existentes (ex: malinha, busca) continuem funcionando dentro da nova estrutura.

5.  **Ajustes de UI/UX**
    - Implementar navegação fluida ("Voltar" e "Avançar") ocupando a área principal.
    - Garantir responsividade total.
