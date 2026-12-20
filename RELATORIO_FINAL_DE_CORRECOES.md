# Relatório final de correções — Vendy360 2.0

## 1. O que foi feito nesta rodada

| Área | Entrega | Banco / backend |
|---|---|---|
| Recompensas / PDV | Brinde por meta (config, aviso "faltam R$ X", concessão) | `20261220160000_brinde_por_meta` |
| Fichas | Cliente, funcionário e produto conforme pranchas | `20261220170000_produto_vitrine_reserva` |
| Central de ajuda | Busca, chips de tema, "Mais lidos" | — |
| Backups | Tabela de cópias, painel Proteção (auto / aviso) | `set_backup_config`; `manage-backups` v2 respeita `backup.auto` |
| Descontos | Limites por função + pedido/aprovação (uso único, 30 min) | `20261220190000_pedidos_desconto` |
| Lojas | Tabela + Visão da rede | — |
| Consumo da Lu | Uso do mês, gráfico diário, Limites (avisar 80% / pausar) | `20261220200000_consumo_lu_config` (aplicada) |
| Importação | 3 etapas: enviar, conferir colunas, importar | — |
| Automações | 4 indicadores, Editar em página, Fila e histórico, Saúde do envio / Pausar, WhatsApp e regras de envio | `regras_envio`, `automacao_opcoes`; `system-automations` v3 |
| Segmentos | Painel "Criar grupo" ao lado, grupos prontos | — |
| Compras | Painel "Receber o pedido", número sequencial por loja | `compras_numero_pedido` |
| Lotes | Detalhe do lote, sugestão de promoção | `lotes_quantidade_inicial` |
| Catálogo | Coluna Vitrine, chip Sem estoque | — |
| Pesquisa NPS | 3 passos + crédito de agradecimento + "Sair da lista" | `get_nps_info`, `responder_nps_v2`, `comentar_nps`, `sair_da_lista_nps` |
| Vitrine pública | Reserva de 48 h pelo celular | `vitrine_reservar` |
| Portal do contador | "Somente leitura", downloads reais; removidos botões mortos | — |
| Segurança | Revogadas as RPCs antigas do NPS (`20261220260000`) | — |

## 2. Causas raiz tratadas (não só sintomas)

- Divergência de telas: refeitas sobre os primitivos `v2.tsx` em vez de remendos.
- Regras de envio fixas no código: passaram a vir de `tenants.settings.envio`, aplicadas no emissor e em `fn_enfileirar_auto`.
- Botões sem função no portal do contador: ligados às exportações existentes; os que não tinham fonte de dados foram removidos.

## 3. Estado de publicação

Commits na branch `migracao-independente`. Banco e Edge Functions já estão no ar. O site na Vercel só reflete esta rodada após o deploy (ver nota ao final do relatório de testes).

## 4. Limitações conhecidas (honestas)

- Starter: protótipo 149,90 x sistema 129,90 (mantido 129,90). Cadastro não coleta mais cidade/CNPJ/plano; `/onboarding` antigo inalcançável.
- Análises: previsão é tendência linear simples. PDV clássico sem brinde. Código de barras da ficha é por produto.
- Consumo da Lu mostra Tokens (não "Conversas"). Backup automático exibe 03:30 (prancha 03:00); alerta por e-mail é só preferência armazenada.
- Lojas: "Equipe" só faz sentido com loja única. Aprovação de desconto é de uso único e expira em 30 min.
- Reserva: o bloqueio de estoque vale para reservas da vitrine (`_origem='vitrine'`); máximo de 3 reservas abertas por telefone (anti-abuso simples, sem captcha).
- Automações: QR do WhatsApp é pedido por chamado (gerado via Z-API pela equipe); "Ver quem recebe hoje" só para aniversário e agradecimento; `fn_proximo_horario_envio` ainda agenda entre 9h e 20h; apenas 2 dos 5 grupos prontos de Segmentos existem (faltam campos de regra).
- Catálogo: chip Sem estoque filtra só a página carregada. Lotes: vendidas/sobraram derivados do estoque do produto (vendas não ligam a lote).
- Importação: o aviso "o sistema mostra o que vai mudar" usa o fluxo existente; não há tela separada de simulação.
- Portal do contador exige login; Pesquisa/vitrine/portal só foram vistos com dados reais no banco (testes revertidos), não com cliente real.
- `xlsx` (vulnerabilidade alta) mantida por ser só de escrita; `pg_net` no schema público.

## 5. Ações que só o usuário pode fazer

Ver seção 4 da `AUDITORIA_FINAL_VENDY360.md`.
