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

## 3. Comparação visual com as pranchas (lado a lado, 1440 px) — reauditoria completa

Metodologia: cada rota aberta em navegador real (mock local, dados de exemplo) e comparada com a prancha `.dc.html`. Telas vazias no mock foram avaliadas pela estrutura (cabeçalho, cartões, tabelas, painéis, abas).

**Aprovadas (estrutura confere):** Login, Esqueci/Redefinir senha, Cadastro, Primeiro uso, Hoje, Alertas, Funil, Clientes (visão), Recompensas (exceto brinde), Satisfação, Mensagens (biblioteca, com ressalvas abaixo), Dinheiro (painel), Recebimentos, Contas e crédito, Custos e taxas, DRE, Fiscal, PDV, Caixa, Histórico de vendas, Pedidos e separações, Trocas, Compre junto, Catálogo, Compras (cabeçalho), Contagem, Lotes (lista), Transferências, Histórico de movimentação, Etiquetas, Reposição, Análises (4 abas), Lu (Assistente), Lu no WhatsApp, Equipe (visão, Funcionários, Escala, Ponto, Folha, Acessos), Vitrine, Configurações > Loja, Assinatura, Chamado novo.

**DIVERGENTES (não aprovadas):**
| Tela | Divergência |
|---|---|
| Ficha da cliente (`/app/crm/cliente/:id`) | Prancha: título com nome, "Editar"/"Nova venda", cartão de identidade com selo VIP, faixa de 4 números, Histórico, "Próxima ação" com mensagem pronta, Preferências, Conversas. App: layout diferente (voltar ao CRM, "Indicada por", Dados cadastrais, histórico completo). |
| Ficha do funcionário (`/app/rh/funcionario/:id`) | Prancha: formulário Dados + Horário, cartões "Neste mês", Documentos, Férias e ocorrências, botões Editar/Ver ponto. App: cabeçalho com abas Perfil/Documentos/Férias/Histórico, dados pessoais e bancários. |
| Ficha do produto (`/app/produtos/:id/editar`) | Não foi possível abrir com o mock (produto não encontrado); precisa ser conferida com dado real. Prancha tem Dados, Preço com margem, Vitrine online, Etiqueta e Tamanhos/estoque. |
| Central de ajuda | Prancha: busca + chips de tema + "Mais lidos" com tempo de leitura. App: hero "Como podemos ajudar", Primeiros passos, grade de temas. |
| Backups | Prancha: tabela de cópias (Quando/Tamanho/Origem/Baixar) + painel Proteção com chaves. App: layout diferente, sem tabela de arquivos. |
| Descontos | Prancha: tabela por função (limite, "acima disso") + painel "Pedido de desconto" com Aprovar/Recusar. App: tabela por cargo com salvar por linha, sem painel de pedidos. |
| Importação | Prancha: assistente em 3 passos (planilha, conferir colunas, importar). App: quatro cartões de tipo. |
| Lojas | Prancha: tabela de lojas + "Visão da rede". App: cartão por loja, bloqueado por plano. |
| Consumo da Lu | Prancha: uso do mês com gráfico + painel Limites (avisar em 80%, pausar). App: tabela por loja. |
| Automações > Biblioteca | Faixa de 4 números na prancha (Ligadas, Enviadas 30d, Voltaram a comprar, Com erro); app tem 2. Sub-abas diferem (prancha: Automações/Campanhas/Fila/WhatsApp). |
| Automações > Fila e histórico | Prancha: tabela de envios + painel "Saúde do envio" e "Pausar envios". App: faixa + tabela única. |
| Automações > WhatsApp | Prancha: cartão de conexão (QR + passos) e "Regras de envio". App: tabela de números (conexão é feita pelo admin). |
| Automações > Editar | Prancha: editor com prévia de celular. Não verificada. |
| Segmentos | Painel inline "Criar grupo" na prancha; app usa diálogo. |
| Compras | Falta painel lateral "Receber o pedido". |
| Lotes | Falta detalhe do lote e sugestão de promoção. |
| Catálogo | Falta coluna "Vitrine" e chips de categoria. |
| Portal do contador / Pesquisa de satisfação (cliente) / Vitrine pública (celular) | Não conferidas: exigem token/slug válido; o mock mostra só o estado de erro. Verificar com dado real. |
| Celular (prancha geral) | Verificado apenas ausência de overflow; sem comparação visual quadro a quadro. |

## 3b. Funcionalidade prevista no desenho e NÃO implementada

- **Brinde por meta** (Recompensas e PDV): a tela mostra "Em breve"; o PDV não mostra "faltam R$ X para o brinde". Há apenas referências em `fidelidade.tsx` e `metas`.

## 4. Não testado / depende de ação do usuário

- Testes de banco revertidos ainda não feitos: cupom, desconto, troco, reserva, crediário, `receber_compra` parcial, transferência, devolução, indicação/crédito.
- Advisors de performance do Supabase não executados; verificação cruzada de RLS entre tenants não repetida nesta rodada.
- Testes de integração/e2e contra banco real não executados (só mock local; nunca contra dados reais).
- Credenciais a configurar pelo usuário: `ANTHROPIC_API_KEY`, `ASAAS_API_KEY` + token do webhook, reconexão Z-API, segredos do Vault/Edge Functions, troca da senha do banco, MFA, proteção contra senhas vazadas (Supabase Auth), plano Supabase Pro.
- Observação: `pg_net` está no schema público (aviso do advisor).

## 5. Conclusão

NÃO é aprovação total: há divergências visuais conhecidas e testes de banco pendentes listados acima. Itens aprovados têm evidência registrada na seção 1.
