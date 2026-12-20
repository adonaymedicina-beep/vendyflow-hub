# Auditoria final — Vendy360 2.0

Estados: Pendente · Com divergência visual · Com erro funcional · Corrigido · Testado · Aprovado.
Regra: "Aprovado" só com evidência (tela aberta em navegador real e comparada com a prancha, ou teste executado). Compilar não conta.

## 1. Evidências executadas

| Verificação | Resultado | Estado |
|---|---|---|
| TypeScript (`tsc --noEmit`) | 37 erros → 0. Causa raiz: `@tanstack/router-core` duplicado; react-router fixado em 1.170.42 + tipos de `validateSearch` corrigidos. | Corrigido / Aprovado |
| Testes unitários (vitest, sem integração) | 95 passados, 4 arquivos | Aprovado |
| Varredura de rotas `/app` (76) em 1440, 768 e 390 px, navegador real contra mock local | 0 páginas em branco, 0 overflow horizontal, 0 erros de console (após correções) | Aprovado |
| Rotas públicas (15) em 360 px | 0 erros, 0 overflow | Aprovado |
| Build de produção | Build Vercel (preview dfa7e9b e produção) READY | Aprovado |
| `npm audit --omit=dev` | 17 → 4 (xlsx alta, usada só para ESCREVER exportações; glob/minimatch/react-email moderadas) | Aceito, documentado |
| Banco: RLS | 0 tabelas sem RLS; 0 tabelas com RLS sem política | Aprovado |
| Banco: integridade | 0 estoque negativo, 0 reservado>estoque, 0 vendas sem itens, 0 itens/pagamentos órfãos, 0 pagamentos duplicados | Aprovado |
| Banco: funções internas | EXECUTE revogado de 5 funções internas (migração `20261220150000`) | Corrigido |
| PDV (teste revertido, tenant Lupink) | Pix + crédito 2x: total = soma dos pagamentos (3780), comissão 189, estoque 8→6, 2 pagamentos, 1 movimentação; cancelamento devolve estoque a 8; nada persistiu | Testado |

## 2. Bugs encontrados e corrigidos nesta auditoria

- `/app/compras`: loop infinito de render (`Maximum update depth`) no diálogo de recebimento — corrigido (useMemo).
- `/app/estoque/historico`: `RangeError: Invalid time value` com datas inválidas — corrigido (guarda).
- `/app/assistente`: botão aninhado em botão (erro de hidratação) — corrigido (`div role=button`).
- 4 links com `search` obrigatório (crm/campanhas) — corrigido.
- Textos de 404/erro em inglês — traduzidos.
- Funções SECURITY DEFINER internas expostas à API — revogadas.
- Hoje: textos de dica/aniversário/`dias_sem_comprar` indefinido — corrigidos.
- Abas de Produtos (Vitrine online após Catálogo) e Funcionários (abre visão de Equipe) — alinhadas à prancha.

## 3. Comparação visual com as pranchas (lado a lado, 1440 px)

Aprovadas (estrutura, cabeçalho, cartões, painéis laterais, abas/filtros conferem): Login, Esqueci/Redefinir senha, Cadastro, Primeiro uso, Hoje, Funil, Lu (assistente e WhatsApp), Mensagens, DRE, Assinatura, Chamado novo, Vitrine, Configurações da loja, Equipe (visão/escala), Funcionários, Ponto, Folha, Acessos, Lotes (estrutura), Etiquetas (refeita: prévia da folha + painel Imprimir), Reposição (refeita: painel "Pedido sugerido"), Transferências, Histórico de movimentação, Catálogo, Contagem, Compras (cabeçalho Sugerir pedido / Novo pedido).

Com divergência conhecida (funcionalidade equivalente, não aprovadas como idênticas):
- **Segmentos**: a prancha tem painel inline "Criar grupo"; o app usa botão + diálogo.
- **Compras**: a prancha tem painel "Receber o pedido" lateral; o app tem cartão de instrução e recebe pelo diálogo.
- **Lotes**: a prancha mostra detalhe do lote e sugestão de promoção ao lado; o app mostra faixa de indicadores + lista.
- **Catálogo**: sem coluna "Vitrine" e sem chips de categoria na lista (o app tem faixa de indicadores a mais).
- Pranchas ainda sem rota mapeada/comparada nesta rodada: Celular, ClienteFinal, ClientePesquisa, Contador, FichaCliente, FichaFuncionario, FichaProduto.
- Pranchas aprovadas em rodadas anteriores e não re-comparadas depois das últimas alterações: Dinheiro, Análises, Clientes, Recompensas, Satisfação, Recebimentos, Contas, Custos, Fiscal, PDV, Caixa, Histórico de vendas, Pedidos, Trocas, Compre junto, Automações, Central, Backups, Descontos, Importação, Lojas, Consumo IA.

## 4. Não testado / depende de ação do usuário

- Testes de banco revertidos ainda não feitos: cupom, desconto, troco, reserva, crediário, `receber_compra` parcial, transferência, devolução, indicação/crédito.
- Advisors de performance do Supabase não executados; verificação cruzada de RLS entre tenants não repetida nesta rodada.
- Testes de integração/e2e contra banco real não executados (só mock local; nunca contra dados reais).
- Credenciais a configurar pelo usuário: `ANTHROPIC_API_KEY`, `ASAAS_API_KEY` + token do webhook, reconexão Z-API, segredos do Vault/Edge Functions, troca da senha do banco, MFA, proteção contra senhas vazadas (Supabase Auth), plano Supabase Pro.
- Observação: `pg_net` está no schema público (aviso do advisor).

## 5. Conclusão

NÃO é aprovação total: há divergências visuais conhecidas e testes de banco pendentes listados acima. Itens aprovados têm evidência registrada na seção 1.
