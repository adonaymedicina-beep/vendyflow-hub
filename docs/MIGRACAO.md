# Migração do Vendy360 para fora da Lovable

Destino: **Supabase (conta própria) + Vercel**. O código desta branch já builda sem nada da Lovable
(`vite.config.ts` próprio, login Google nativo do Supabase, IA direto no Claude, Stripe removido).
Os e-mails ficam para depois (ver "Fora do escopo de hoje").

Tempo estimado: 1h30 a 2h, com o sistema parado para uso durante a etapa 5 a 7.
**Mantenha a Lovable funcionando até o fim.** Se algo der errado, o rollback é não trocar o domínio.

---

## 0. Contas e chaves de que você vai precisar

| Item                                                                          | Onde                                                                                                                   |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Conta Supabase (plano Pro)                                                    | supabase.com                                                                                                           |
| Conta Vercel (plano Hobby serve para uso pessoal; para uso comercial use Pro) | vercel.com                                                                                                             |
| Chave da API do Claude + créditos                                             | console.anthropic.com                                                                                                  |
| Credenciais OAuth do Google (opcional, só se quiser "Entrar com Google")      | console.cloud.google.com → APIs e serviços → Credenciais                                                               |
| Acesso ao banco antigo (connection string)                                    | painel da Lovable Cloud. **Se não achar a connection string, me avise: há plano B (exportar pelas telas do sistema).** |

Ferramentas na sua máquina: Node 22+, Bun, Supabase CLI (`brew install supabase/tap/supabase` ou `npm i -g supabase`), `psql`.

---

## 1. Criar o projeto Supabase novo

1. New project → região **South America (São Paulo)** → guarde a senha do banco.
2. Settings → API: anote **Project URL**, **anon/publishable key**, **service_role key** e o **Project ref**.
3. Database → Extensions: habilite `pg_cron`, `pg_net`, `pgcrypto`, `supabase_vault` (as migrations também tentam criar).

## 2. Schema (as 217 migrations)

```bash
git checkout migracao-independente
supabase login
supabase link --project-ref <REF_NOVO>
supabase db push
```

Se alguma migration falhar, **pare e me mande a mensagem de erro**.

## 3. Dados do banco antigo

```bash
export OLD_DB_URL='postgresql://postgres:SENHA@HOST:5432/postgres'      # banco antigo
export NEW_DB_URL='postgresql://postgres:SENHA@db.<REF_NOVO>.supabase.co:5432/postgres'
./scripts/migracao/dump-e-restore.sh
```

O script termina comparando contagens (tenants, lojas, produtos, clientes, vendas, usuários).
Qualquer linha "DIFERENTE" precisa ser investigada antes de seguir.
Usuários mantêm a senha (o hash vem junto no `auth.users`).

## 4. Arquivos (Storage)

```bash
OLD_SUPABASE_URL=... OLD_SERVICE_ROLE_KEY=... NEW_SUPABASE_URL=... NEW_SERVICE_ROLE_KEY=... \
  node scripts/migracao/copiar-storage.mjs
```

## 5. Segredos do banco (Vault) — os jobs do cron dependem disso

Abra `scripts/migracao/vault-novo-projeto.sql`, troque os valores e rode no SQL Editor do projeto novo.
**Confira a `app_encryption_key`**: precisa ser igual à do projeto antigo, senão credenciais criptografadas
(Z-API, certificado A1) ficam ilegíveis. O arquivo explica como comparar.

## 6. Edge Functions e seus segredos

```bash
supabase functions deploy            # as 13 funções
supabase secrets set \
  FOCUS_NFE_API_KEY_PRODUCAO=... FOCUS_NFE_API_KEY_HOMOLOGACAO=... \
  FOCUS_NFE_BASE_URL_PRODUCAO=... FOCUS_NFE_BASE_URL_HOMOLOGACAO=... \
  FOCUS_NFE_WEBHOOK_SECRET=... INTERNAL_CRON_SECRET=... \
  ALLOWED_ORIGINS=https://vendy360.com.br,https://www.vendy360.com.br,https://<seu-projeto>.vercel.app
```

Os valores você pega nos Secrets da Lovable Cloud / no painel da Focus NFe. `SUPABASE_URL`,
`SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` o Supabase injeta sozinho nas funções.

## 7. Autenticação (Supabase → Authentication)

- **URL Configuration:** Site URL = `https://vendy360.com.br` (ou a URL da Vercel enquanto testa) e adicione em _Redirect URLs_ as mesmas URLs com `/**`.
- **Providers → Google:** cole Client ID e Secret (a URL de callback que o Supabase mostra vai no Google Cloud).
- **MFA:** habilite TOTP (o app exige MFA para administradores).
- **Não configure "Send Email Hook"** por enquanto: sem ele o Supabase usa o e-mail padrão dele (limitado, serve para você sozinho).

## 8. Publicar o app na Vercel

1. Vercel → Add New Project → importe `adonaymedicina-beep/vendyflow-hub`, branch `migracao-independente` (depois `main`).
2. Framework preset: **Other**. Build command: `npm run build`. (O Nitro detecta a Vercel sozinho.)
3. Environment Variables (Production e Preview):

| Variável                                                                | Valor                                               |
| ----------------------------------------------------------------------- | --------------------------------------------------- |
| `VITE_SUPABASE_URL`                                                     | Project URL novo                                    |
| `VITE_SUPABASE_PUBLISHABLE_KEY`                                         | anon/publishable key nova                           |
| `VITE_SUPABASE_PROJECT_ID`                                              | Project ref novo                                    |
| `VITE_BILLING_ENFORCED`                                                 | `false`                                             |
| `SUPABASE_URL`                                                          | Project URL novo                                    |
| `SUPABASE_PUBLISHABLE_KEY`                                              | anon/publishable key nova                           |
| `SUPABASE_SERVICE_ROLE_KEY`                                             | service_role nova (**segredo**)                     |
| `CRON_SECRET`                                                           | uma string longa aleatória (`openssl rand -hex 32`) |
| `APP_URL`                                                               | URL final, ex. `https://vendy360.com.br`            |
| `ANTHROPIC_API_KEY`                                                     | chave do Claude (**segredo**)                       |
| `ADMIN_ZAPI_INSTANCE_ID`, `ADMIN_ZAPI_TOKEN`, `ADMIN_ZAPI_CLIENT_TOKEN` | os mesmos da Lovable (se usa a instância admin)     |

4. Deploy. Teste primeiro na URL `*.vercel.app`.

## 9. Domínio (Registro.br)

No Vercel → Domains, adicione `vendy360.com.br` e `www`. A Vercel mostra os registros DNS; crie-os no
Registro.br. Só faça isso **depois** de validar o checklist abaixo.

## 10. Reapontar integrações externas

| Serviço          | O que trocar                                                              |
| ---------------- | ------------------------------------------------------------------------- |
| Z-API (WhatsApp) | Webhook "ao receber" → `https://<dominio>/api/public/whatsapp/webhook`    |
| Focus NFe        | Webhook → `https://<REF_NOVO>.supabase.co/functions/v1/focus-nfe-webhook` |
| Asaas (se usar)  | Webhook para a URL do novo domínio, conforme a configuração atual         |

---

## Checklist de validação (faça tudo na URL nova antes de trocar o domínio)

- [ ] Login com e-mail e senha de um usuário existente; MFA se for administrador
- [ ] "Entrar com Google"
- [ ] Dashboard abre com os dados da loja (produtos, clientes, vendas antigas conferem)
- [ ] Abrir caixa → venda no PDV (dinheiro, cartão, PIX) → fechar caixa (diferença zerada)
- [ ] Troca/devolução parcial
- [ ] Estoque: entrada, conferência, ajuste
- [ ] Crediário: venda parcelada e baixa de parcela
- [ ] Financeiro/DRE carregam
- [ ] NFC-e em **homologação**
- [ ] WhatsApp: enviar e **receber** mensagem; Lu Bot responde (consome crédito da Anthropic)
- [ ] Assistente interno da Lu: lançar uma despesa de teste
- [ ] Cron: no Supabase → Database → Cron, jobs existem e `cron.job_run_details` sem erro 401/404 depois de rodar
- [ ] Backup diário: rodar `manage-backups` uma vez à mão

## Rollback

Enquanto o DNS não tiver mudado, nada foi afetado: a Lovable segue atendendo. Depois da troca, para
voltar basta apontar o DNS de volta (por isso, só desligue a Lovable depois de alguns dias estável).

## Fora do escopo de hoje

- **E-mails** (confirmação de cadastro, recuperação de senha, fila de e-mails transacionais): as rotas em
  `src/routes/lovable/email/*` ainda usam a infraestrutura de e-mail da Lovable e ficam inativas. Próximo
  passo: trocar por Resend (domínio próprio + SPF/DKIM) e configurar o SMTP/Hook do Supabase.
- **Cobrança da plataforma:** Stripe removido; `VITE_BILLING_ENFORCED=false` libera o uso sem assinatura.
  Se for vender para outras lojas, integrar um gateway (Asaas/AbacatePay) e ligar a flag.
- **Segurança de chaves:** a chave `anon` é pública por natureza; a `service_role` e a `ANTHROPIC_API_KEY`
  nunca vão para o GitHub nem para variáveis `VITE_*`.
