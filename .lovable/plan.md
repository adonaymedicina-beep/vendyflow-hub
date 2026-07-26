
# Plano Básico — R$49,90/mês

## 1. Backend — Fonte única de entitlements

Nova migração `20260726_add_plano_basico.sql`:

**a) Enum/CHECK do plano.** Alterar o CHECK constraint de `feature_flags.plan` e de qualquer outra tabela (ex.: `subscriptions.plan`, `tenants.plan`, `plan_prices.plan`) para aceitar `'basico'`.

**b) Popular `feature_flags` para plan='basico'.**

Liberado (`enabled=true`): `pdv`, `estoque`, `crm_basico`, `financeiro`, `produtos_limit=200`, `usuarios_limit=1`.

Explicitamente desligado (`enabled=false`) — para a UI e o `check_feature` retornarem consistente: `fiscal`, `nfce`, `lubot_vendas_wpp`, `central_ia`, `ia_chat`, `rh`, `crm_completo`, `campanhas`, `automacoes_crm`, `fidelidade`, `malinha`, `dre`, `crediario`, `inventario`, `transferencia_lojas`, `multi_loja`, `api_access`, `webhooks`, `zapi_propria`, `suporte`.

**c) Feature flag `fiscal` no plano `basico` = false**, `starter+` = true. Popular também para trial/starter/profissional/empresarial onde o valor faltar. (`emissao_fiscal` no código já usa `check_feature('fiscal')` via `useFiscalAtivo` que lê `configuracoes_fiscais.ativo` — manter comportamento mas adicionar gate por feature flag na emissão).

**d) `resolve_tenant_plan`.** Adicionar `'basico'` no CASE com prioridade 0 (abaixo de starter=1). Manter fallback ao `tenants.plan`.

**e) RPC helper `public.require_plan_feature(_tenant_id, _feature)`** que faz RAISE EXCEPTION com SQLSTATE `PGRST` e mensagem `plan_required:<feature>` quando `check_feature` retorna false. Guard nas RPCs bloqueadas: `bater_ponto`, `fechar_folha_pagamento`, `preview_segmento`, `listar_clientes_segmento`, `enviar_campanha`, `baixar_parcela_crediario` (só bloqueia se `credit_sale` — mantém baixa de venda à vista), `finalizar_inventario`, `ajustar_estoque_conferencia`, `transferir_estoque`, `resgatar_fidelidade`.

**f) Edge functions bloqueadas.** No início de `emitir-nfce`, `cancelar-nfce`, `focus-nfe-upload-certificate`, `marketing-automations`, `check-tax-alerts` chamar `check_feature` via RPC ao Supabase; se false retornar 403 `{ error: 'plan_required', feature }`.

**g) Server functions.** Em `src/lib/lubot/*.functions.ts` e `crediario-whatsapp.functions.ts`: `assistente`, `preferencias`, `instances`, disparo WhatsApp — no handler, chamar `context.supabase.rpc('check_feature', {...})` e throw `Response('plan_required', {status: 403})` quando bloqueado.

**h) RLS reforço.** Policies existentes de escrita em `notas_fiscais`, `folhas_pagamento`, `registros_ponto`, `funcionarios`, `crediario_parcelas` (INSERT), `inventario_contagens`, `transferencias_estoque`, `fidelidade_movimentos`, `malinhas`, `campanhas`, `automacoes_marketing`, `lubot_conversas`, `lubot_mensagens` — acrescentar `AND check_feature(tenant_id, '<feat>')` no WITH CHECK. (Onde policy é ampla — ex. `USING (my_tenant_id() = tenant_id)` — adicionar policy irmã `<name>_plan_gate` com `WITH CHECK` explícito).

## 2. Frontend (app)

**a) `src/lib/plan-features.ts`.** Adicionar `PlanFeature` tipos: `'fiscal' | 'rh' | 'dre' | 'crediario' | 'inventario' | 'transferencia_lojas' | 'automacoes_crm' | 'suporte'`. Manter `useFeature` como está.

**b) Novo helper `getResolvedPlan(tenant)`** para saber se é `'basico'`.

**c) Route guards.** Envolver componentes de rota em `<PlanGate feature="…">` (já existe): rotas `/app/fiscal/*`, `/app/rh/*`, `/app/lubot/*`, `/app/financeiro/dre`, `/app/financeiro/crediario`, `/app/estoque/inventario`, `/app/estoque/transferencias`, `/app/crm/segmentos`, `/app/crm/automacoes`, `/app/fidelidade`, `/app/malinha`.

**d) Botão de emitir NFC-e no fim da venda.** No `FinalizacaoStage.tsx` / `Receipt.tsx`, envolver com `useFeature('fiscal')`: se falso, renderizar CTA "Disponível a partir do Starter" (com Link para checkout).

**e) Menu.** Em `AppSidebar.tsx`, itens bloqueados no básico ficam com ícone de cadeado.

**f) Suporte oculto.** Em `SupportChat.tsx` / `LuFloatingButton.tsx`: se `plan==='basico'`, `return null`.

## 3. Stripe + Checkout + Webhook

**a) Criar product+prices** via tool `payments--create_product`:
- product_id `plano_basico`, price_id `basico_mensal` R$49,90.
- price adicional `basico_anual` R$49,90*12*0.83 (mesmo desconto proporcional que os demais anuais).

**b) `src/routes/checkout.tsx`.** Adicionar card "Básico" como primeiro item na lista de planos, apontando para `basico_mensal`.

**c) `src/routes/api/public/payments/webhook.ts`.** Adicionar mapping `basico_mensal | basico_anual → plan='basico'`. `plan_prices` também recebe INSERT via migração para os price_ids humanos.

## 4. Landing (`src/routes/index.tsx`)

**a) Seção de preços:** adicionar card "Básico" como primeiro (esquerda de Starter). Preço R$49,90/mês, botão "Começar" → `/checkout?plan=basico`. Sem badge "mais popular".

**b) Card lista features liberadas** (PDV com grade, caixa, histórico de vendas, CRM básico, estoque básico, financeiro básico) + destaque "Sem emissão de NFC-e", "Sem IA", "Sem RH", "Sem suporte".

**c) Tabela comparativa** — adicionar coluna Básico com ✔/— coerente com entitlements.

**d) Hero.** Se aparecer "a partir de R$ 129,90" (ou similar), trocar para "a partir de R$ 49,90".

**e) FAQ.** Ajustar/adicionar pergunta: "Todos os planos emitem NFC-e?" resposta clara: Básico NÃO; disponível a partir do Starter.

## 5. Testes

Novo arquivo `src/lib/__tests__/integration/plano-basico.test.ts`:
- Cria tenant no plano `basico`.
- Chama `check_feature` para features liberadas → true; bloqueadas → false.
- Chama `bater_ponto` como tenant básico → espera erro `plan_required`.
- Chama `finalizar_venda` (PDV, à vista) → sucesso.
- Simula webhook Stripe com `basico_mensal` → `subscriptions.plan='basico'`.
- Upgrade para `starter` → `check_feature('fiscal')` retorna true.

## 6. Guardrails

- Não alterar entitlements dos planos existentes.
- Downgrade apenas bloqueia leitura/escrita nas features removidas — não apaga dados.
- Manter comportamento atual do PREVIEW_UNLOCK em plan-features.ts (dev/preview desbloqueia tudo).

## Estrutura de execução

Executarei em ordem:
1. Migração SQL (adiciona `basico` em CHECKs, popula flags, atualiza `resolve_tenant_plan`, cria `require_plan_feature`, gates RLS).
2. Sync dos scripts SQL das RPCs modificadas (`bater_ponto`, `finalizar_inventario`, etc.).
3. Frontend: `plan-features.ts`, `PlanGate` já cobre; envolver rotas; ocultar botão NFC-e no `basico`.
4. Edge functions: guard `check_feature` no início de `emitir-nfce`, `cancelar-nfce`, `focus-nfe-upload-certificate`, `marketing-automations`.
5. Server functions Lubot / crediário — mesmo guard.
6. Stripe products + `checkout.tsx` + `webhook.ts` + landing `index.tsx`.
7. Test suite.

Tudo em uma única leva de tool calls por fase.
