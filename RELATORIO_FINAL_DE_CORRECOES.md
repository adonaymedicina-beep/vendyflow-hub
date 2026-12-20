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

---

## Rodada Z-API + Automações (20/12/2026)

**Problemas reais encontrados e corrigidos**

| # | Problema | Correção |
|---|----------|----------|
| 1 | Cron do envio chamava a Edge Function com `Authorization: Bearer service_role`, mas a função exigia `x-internal-secret`: a fila nunca era consumida | Função v4 aceita a chamada do cron (service_role) ou o segredo interno |
| 2 | Cadastrar instância Z-API sempre falhava: `tenant_id` tinha FK para `auth.users` | FK trocada para `tenants` + instância única |
| 3 | Criptografia dos tokens quebrada (`pgp_sym_encrypt` fora do `search_path`) | Funções corrigidas; leitura descriptografada só pelo servidor (`fn_zapi_credenciais`, service_role) |
| 4 | Qualquer membro lia token, client-token e segredo do webhook (RLS ALL) | Tabela fechada ao navegador (SELECT só de colunas seguras); escritas só no servidor, só admin |
| 5 | Z-API não envia cabeçalhos, então o webhook com `x-webhook-secret` nunca funcionaria | Nova rota `/api/public/whatsapp/webhook/<segredo>` (a antiga continua) |
| 6 | Status de entrega/leitura e desconexão eram ignorados | Webhook trata `MessageStatusCallback`, `Connected/DisconnectedCallback`; fila mostra Enviada/Entregue/Lida |
| 7 | Descadastro ("SAIR") impossível e envio de NPS legado duplicava mensagens | `fn_optout_whatsapp` (SAIR/PARAR/…; VOLTAR) e hook legado desativado |
| 8 | Envio podia duplicar e travar em "processando" | `fn_fila_claim` atômico (SKIP LOCKED) + recuperação após 5 min |
| 9 | 12 automações da tela sem gerador | 21 gatilhos implementados (casamento, namoro, parceiro, carrinho, cupom, indicação, pontos, NPS, CSAT, presente amiga…) |
| 10 | Erros de envio sem explicação; falha de credencial queimava tentativas | Coluna `erro`; 400/422 definitivo, 401/403 pausa e marca desconectado, 429/5xx/timeout com espera crescente |

**Proteções:** automações só olham eventos *depois* da ativação do WhatsApp (sem avalanche para clientes antigas), limite diário, 1 mensagem por cliente a cada 20 h, horário e pausa respeitados, envio só com número conectado.

**Tela Conexão:** status real, "Verificar agora", QR code com atualização automática; cadastro de cliente ganhou parceiro(a), aniversário do parceiro, casamento e namoro.

**Testes (banco, revertidos):** token/segredo ilegíveis para membro; INSERT direto bloqueado; claim 3+2+0 sem repetição; recuperação de travadas; desconectado/pausado não saem; status só sobe (lida > recebida), instância errada ignorada; SAIR/VOLTAR; conversa normal não descadastra; gerador de casamento (1 mensagem, 2ª execução não duplica).

**Depende do dono (não é código):** colar `edge_function_url` e `service_role_key` no Vault (cron), `INTERNAL_CRON_SECRET`, cadastrar a instância em Lu › Números, escanear o QR, colar o webhook (com segredo) na Z-API em Ao receber / Status da mensagem / Ao desconectar, `ANTHROPIC_API_KEY`.
