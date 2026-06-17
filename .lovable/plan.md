# Redesign do Onboarding — 3 Fases (PR único)

## Objetivo
Migrar onboarding de "6 steps lineares com estado em localStorage" para "3 fases persistidas no banco", com gate de acesso ao `/app`, banner de retomada no dashboard e analytics de drop-off.

## Modelo das 3 fases

- **Fase 1 — Essencial (bloqueia `/app`)**: dados da loja + 1º produto.
- **Fase 2 — Operacional (não bloqueia)**: PDV tour + forma de pagamento.
- **Fase 3 — Opcional (não bloqueia)**: equipe + WhatsApp/Lu-Bot.

Só Fase 1 redireciona para `/onboarding`. Fases 2 e 3 aparecem como banner/nudge no dashboard.

## Mudanças

### 1. Migration `onboarding_phases`
```text
tenant_id uuid PK -> tenants.id
phase1_complete bool default false
phase2_complete bool default false
phase3_complete bool default false
phase1_completed_at, phase2_completed_at, phase3_completed_at timestamptz
skipped_steps text[] default '{}'   -- substitui localStorage
active_step text                     -- substitui localStorage
updated_at timestamptz
```
+ GRANTs + RLS (membros do tenant podem ler/escrever) + trigger updated_at.

Mantém `onboarding_steps` (tabela existente) para histórico granular.

### 2. Gate em `src/routes/app.tsx`
No `beforeLoad`, após paywall, checar `onboarding_phases.phase1_complete`. Se falso → `redirect({ to: '/onboarding' })`. Bypass para platform_admins.

### 3. Refatorar `/onboarding`
- `src/routes/onboarding.tsx`: agrupa os 6 steps existentes em 3 fases visuais (stepper com 3 bolinhas, sub-passos dentro).
- Ao concluir cada fase: marca `phaseN_complete = true` via server fn.
- "Pular" em Fase 2/3 grava em `skipped_steps[]` no banco (não mais localStorage).
- Após Fase 1 concluída: CTA "Ir para o app" liberado; Fases 2/3 ficam acessíveis mas com botão "Concluir depois".

### 4. Banner de retomada no dashboard
- `src/components/dashboard/OnboardingResumeBanner.tsx`: novo componente.
- Renderizado em `src/routes/app/index.tsx` quando `phase2_complete=false` OU `phase3_complete=false`.
- Mostra: progresso (2/3), lista de passos pulados, CTA "Retomar" → `/onboarding?phase=2`.
- Dismissible por sessão (localStorage para o dismiss, não para o estado).

### 5. Analytics de drop-off
- Server fn `track-onboarding-event.functions.ts`: grava em `onboarding_steps` com `step`, `event` (`viewed|completed|skipped|abandoned`), `field_errors jsonb`.
- Migration adiciona colunas `event text`, `field_errors jsonb`, `created_at` em `onboarding_steps`.
- Dispara eventos nos sub-passos (mount, submit success, skip click).
- Atualiza `src/lib/onboarding-metrics.functions.ts` para agregar funil por fase (taxa de conclusão F1→F2→F3, top fields com erro).
- Nova view admin em `src/routes/app/admin.consumo-ia.tsx` (ou rota nova `admin.onboarding.tsx`): funil visual.

### 6. Cleanup
- Remover leitura/escrita de `active-step` e `skipped-steps` do `localStorage` em `useOnboardingDraft` e companhia. Manter apenas o draft de form (UX de digitação).

## Arquivos tocados (estimativa)

**Novos:**
- `supabase/migrations/<ts>_onboarding_phases.sql`
- `src/lib/onboarding-phases.functions.ts` (get/set fase, mark complete, skip)
- `src/lib/track-onboarding-event.functions.ts`
- `src/components/dashboard/OnboardingResumeBanner.tsx`
- `src/components/onboarding/PhaseStepper.tsx`

**Editados:**
- `src/routes/app.tsx` (gate F1)
- `src/routes/onboarding.tsx` (agrupar em 3 fases)
- `src/routes/app/index.tsx` (montar banner)
- `src/components/onboarding/*Step.tsx` (disparar eventos, ler/escrever skipped do banco)
- `src/lib/onboarding-progress.ts` (consumir nova tabela)
- `src/lib/onboarding-metrics.functions.ts` (funil por fase)

## Riscos
- Tenants existentes precisam de backfill: a migration insere `onboarding_phases` para todos os `tenants` com `phase1_complete = (existe ≥1 produto E loja com dados completos)` para não trancar quem já usa o app.
- `is_demo = false` em todas as métricas (regra existente).
- Sem nova dependência (confetti via CSS keyframes se necessário).

## Validação pós-deploy
1. Login novo → cai em `/onboarding`, Fase 1 visível.
2. Completar Fase 1 → libera `/app`.
3. Pular Fase 2 → banner aparece no dashboard com CTA.
4. Admin vê funil em `/app/admin.onboarding`.
5. Tenant existente com produto+loja → `phase1_complete=true` no backfill, sem redirect.

## Próximo passo
Começo pela **migration**. Após aprovação, sigo com server fns + refactor de UI.
