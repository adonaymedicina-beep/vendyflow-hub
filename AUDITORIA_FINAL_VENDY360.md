# Auditoria final — Vendy360 2.0

Estados: Pendente · Com divergência visual · Com erro funcional · Corrigido · Testado · Aprovado.
Regra: "Aprovado" só com evidência (tela aberta em navegador real e comparada com a prancha, ou teste executado). Compilar não conta.

## 1. Evidências executadas

| Verificação | Resultado | Estado |
|---|---|---|
| TypeScript (`tsc --noEmit`) | 37 erros → 0. Causa raiz: `@tanstack/router-core` duplicado; react-router fixado em 1.170.42 + tipos de `validateSearch` corrigidos. | Corrigido / Aprovado |
| Testes unitários (vitest, sem integração) | 98 passados, 4 arquivos | Aprovado |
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

## 3. Comparação visual com as pranchas — estado após a rodada "Finalização total"

Metodologia: rota aberta em navegador real (mock local) e comparada lado a lado com a prancha `.dc.html`; telas sem dados no mock foram avaliadas pela estrutura.

**Aprovadas (estrutura confere):** tudo da lista anterior, mais — Ficha da cliente, Ficha do funcionário, Ficha do produto (estrutura; produto real não abre no mock), Central de ajuda, Backups, Descontos (com pedido/aprovação), Importação (3 etapas), Lojas, Consumo da Lu, Automações (Biblioteca, Fila e histórico, WhatsApp e regras, Editar), Segmentos (painel ao lado), Compras (receber pedido), Lotes (detalhe), Catálogo (coluna Vitrine, chip Sem estoque), Recompensas com brinde por meta.

**Links públicos:** Pesquisa de satisfação (NPS) refeita em 3 passos (nota → motivo → "Muito obrigada" com crédito e "Sair da lista"); Vitrine pública com "Reservar por 48 horas" e "Reserva feita"; Portal do contador com selo "Somente leitura" e downloads reais (XML das NFes e resultado do ano). Fluxos validados no banco com dados marcados como homologação e revertidos (ver `RELATORIO_DE_TESTES.md`).

**Divergências remanescentes (documentadas, não bloqueiam uso):** ver seção 4 de `RELATORIO_FINAL_DE_CORRECOES.md` (limitações conhecidas). Comparação visual quadro a quadro em celular existe só para as telas públicas novas por ausência de overflow, não pixel a pixel.

## 4. Pendências que dependem do usuário

- `ANTHROPIC_API_KEY`, `ASAAS_API_KEY` + token do webhook, reconexão Z-API (QR gerado pela equipe Vendy360), segredos do Vault/Edge Functions, troca da senha do banco, MFA, proteção contra senhas vazadas no Supabase Auth, plano Supabase Pro, importação de dados reais, ativar a vitrine da Lupink (`catalogo_config.ativo`).
- Advisor de segurança do Supabase: `pg_net` no schema público (aviso conhecido); funções SECURITY DEFINER executáveis por `anon` são só as dos links públicos (pesquisa, vitrine, rate limit); proteção contra senhas vazadas desligada (ação do usuário).

## 5. Conclusão

Tudo o que depende de código e banco foi implementado e testado conforme registrado. NÃO há aprovação irrestrita: restam as pendências da seção 4 (credenciais/ação do usuário) e as limitações listadas em `RELATORIO_FINAL_DE_CORRECOES.md`. Itens aprovados têm evidência em `RELATORIO_DE_TESTES.md`.
