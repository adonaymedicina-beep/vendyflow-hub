# Auditoria funcional — Vendy360 (20/12/2026)

Ambiente: app local (Vite) apontando para um Supabase simulado (mock) — nada foi gravado em produção pelos testes de interface.
Testes de banco: executados no projeto real em blocos `DO $$ … RAISE EXCEPTION`, que sempre revertem (nada persiste). Dados de teste marcados "Homologacao".

## Totais

| Item                                            | Resultado                                                                                                                                                         |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rotas do app abertas e verificadas (1440 px)    | 72 de 72 (sem erro de console, sem tela vazia, sem rolagem lateral)                                                                                               |
| Botões/links/abas identificados nas 72 rotas    | 1.687                                                                                                                                                             |
| Clicados e observados (URL, DOM, rede, console) | 1.569                                                                                                                                                             |
| Não clicados                                    | 118 (desabilitados por regra, links externos, "Sair", itens que mudaram de lugar após um clique)                                                                  |
| Cliques sem efeito visível                      | 23 — todos analisados: 22 eram estado atual (aba/filtro já ativo), download de arquivo, impressão, rolagem ou limpar campo vazio; 1 era defeito real (ver abaixo) |
| Regras de negócio verificadas no banco          | 24 verificações em 7 fluxos (ver tabela)                                                                                                                          |
| Integrações                                     | WhatsApp/Z-API: testes de banco e fila revertidos na rodada anterior; QR/conexão real e Asaas/Anthropic **não executados** (dependem de credenciais)              |
| Testes automáticos                              | 102 unitários/estáticos passando; 1 teste de integração novo (transferência de estoque) — exige banco de teste, não roda neste ambiente                           |

## Problemas encontrados e corrigidos

| #   | Problema                                                                                                                                                 | Correção                                                                                                    | Verificação                                                                    |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 1   | **Câmera bloqueada em todo o sistema** (`Permissions-Policy: camera=()`): o leitor de código de barras do PDV e da Conferência nunca abriria em produção | `camera=(self)` em `src/start.ts`                                                                           | Erro "camera is not allowed" identificado no navegador; corrigido no cabeçalho |
| 2   | `transferir_estoque` aceitava quantidade 0, negativa, acima do estoque e mesma loja de origem e destino                                                  | Migração `20261220280000_transferir_estoque_validacoes.sql` (aplicada no banco)                             | Teste revertido: 3 un. ok; 999, 0, −2 e mesma loja bloqueados                  |
| 3   | Botão "Editar" da maquininha estava desabilitado ("em breve")                                                                                            | Edição implementada em Taxas e maquininhas (validação 0–100 %, nome duplicado, preserva taxa fixa e status) | Compila; teste estático impede botão "em breve"                                |
| 4   | "Bater ponto": quebrava a tela se a resposta viesse vazia                                                                                                | Tratamento da resposta nula em `rh/ponto.tsx`                                                               | Erro reproduzido no rastreador                                                 |
| 5   | "Voltar" na primeira etapa do PDV não fazia nada                                                                                                         | Na etapa 1 volta para Hoje                                                                                  | Encontrado pelo rastreador                                                     |

## Regras de negócio verificadas (banco real, tudo revertido)

| Fluxo                   | Verificado                                                                                                                                                                                                                                                                   |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Venda (PDV)             | total com desconto de item + desconto manual; troco; baixa de estoque; receita lançada; comissão gerada; movimento de caixa                                                                                                                                                  |
| Proteções da venda      | estoque insuficiente bloqueia; pagamento que não fecha com o total bloqueia; mesma chave de idempotência não duplica venda nem baixa estoque                                                                                                                                 |
| Cancelamento            | cancelar venda devolve o estoque e marca "cancelada"                                                                                                                                                                                                                         |
| Caixa                   | fechamento calcula esperado × declarado e diferença; venda em caixa fechado bloqueada                                                                                                                                                                                        |
| Transferência           | ver problema 2                                                                                                                                                                                                                                                               |
| Compras                 | recebimento parcial (status parcial, estoque, custo do produto), acima do pedido bloqueado, recebimento final, duplo recebimento bloqueado, movimentos de entrada = 2                                                                                                        |
| Brinde por meta         | concede 1 vez; segunda tentativa não duplica; abaixo do valor mínimo bloqueado                                                                                                                                                                                               |
| Permissões e isolamento | usuário sem vínculo não vende, não transfere, não fecha caixa e não enxerga clientes/vendas/produtos/Z-API da loja; anônimo sem acesso a dados nem às funções; todas as 140+ tabelas do schema public com RLS ligado; sem login, 7 rotas protegidas redirecionam para /login |

## Dependências externas (não declaradas como aprovadas)

- Z-API: registrar instância, ler QR e colar webhook — só o usuário; nenhuma mensagem real foi enviada.
- Asaas, Anthropic (Lu Bot), Vault/segredos das funções: dependem de chaves que o usuário informa.
- Fiscal (NFC-e / Focus NFe): emissão real depende de contrato e certificado; botões de XML/DANFE ficam desabilitados enquanto a nota não tem arquivo.
- Portal do contador: download de documentos depende de bucket de armazenamento.

## Limites desta auditoria (o que NÃO foi feito)

- Os 1.569 cliques provam que cada controle responde e não quebra a tela; **não** provam o resultado de cada formulário no banco. Formulários foram cobertos pelas regras no banco (acima) e pelos testes existentes, não preenchidos um a um na interface.
- Sem rodada de celular (390 px) nesta auditoria; sem teste das páginas públicas (vitrine, NPS, CSAT, portal do contador) e das rotas de API.
- O aviso de hidratação (SSR) do React aparece só no modo de desenvolvimento ao navegar com o banner de cookies; não afetou nenhum fluxo.

## Rastreabilidade (resumo por módulo)

Todas as 72 rotas: Hoje, Vender (PDV, PDV clássico, Vendas, Trocas, Caixa, Reservas, Encomendas, Malinhas), Produtos e estoque (Catálogo, Compras, Conferência, Lotes, Transferências, Histórico, Etiquetas, Estoque inteligente, Auditoria), Clientes (CRM, Funil, Segmentos, Cupons, Fidelidade, Indicações, NPS, CSAT, Campanhas, Lista de espera, Upsell), Dinheiro (Painel, Carteira, Comissões, Contas a receber, Crediário, Custos, DRE, Recebimentos, Taxas, Fiscal), Equipe (Funcionários, Escala, Ponto, Terminal, Férias, Advertências, Folha, Jornada, Metas), Lu (Bot, Números, Assistente, Automações), Análises, Configurações, Ajuda, Backups, Importação, Portal do contador, Admin.
Evidência bruta: saída do rastreador (`/tmp/crawl_00.json`, `/tmp/crawl_01.json`) e testes `src/lib/__tests__/audit-estatico.test.ts` e `integration/transferir-estoque.test.ts`.
