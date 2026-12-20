# Vendy360

ERP/PDV para lojas de moda, rodando na Vercel (TanStack Start) com Supabase.

## Setup local

```bash
bun install
bun run dev
```

O app sobe em `http://localhost:8080`.

## Variáveis de ambiente

Copie `.env.example` para `.env` e preencha com os valores do seu projeto:

```bash
cp .env.example .env
```

### Chaves públicas (podem ficar no .env do dev)

| Variável                        | Descrição                                                        |
| ------------------------------- | ---------------------------------------------------------------- |
| `SUPABASE_URL`                  | URL do projeto Supabase (`https://<ref>.supabase.co`).           |
| `SUPABASE_PROJECT_ID`           | Ref do projeto Supabase.                                         |
| `SUPABASE_PUBLISHABLE_KEY`      | Publishable (anon) key — pública por design em apps client-side. |
| `VITE_SUPABASE_URL`             | Mesmo valor de `SUPABASE_URL`, exposto ao bundle do frontend.    |
| `VITE_SUPABASE_PROJECT_ID`      | Mesmo valor de `SUPABASE_PROJECT_ID`, exposto ao bundle.         |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Mesmo valor de `SUPABASE_PUBLISHABLE_KEY`, exposto ao bundle.    |

> Em produção, estas variáveis ficam em **Settings → Environment Variables** na Vercel.

### Segredos sensíveis (NUNCA no .env)

`service_role`, chaves de terceiros (Focus NF-e, Z-API, Stripe, etc.) e webhook secrets são
configurados na Vercel (variáveis de ambiente) e no Supabase (Edge Function secrets e Vault).

## Higiene de segredos

- `.env` e `.env.*` estão no `.gitignore` (exceto `.env.example`).
- Se o `.env` foi versionado por engano no passado, remova-o do controle de versão:
  ```bash
  git rm --cached .env
  git commit -m "chore: remove .env from version control"
  ```
- Rotacione qualquer chave que tenha sido exposta no histórico do repositório.
