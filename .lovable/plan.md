# Personalização da Lu — Aprendizado + Ajuste Manual

## Objetivo
A Lu aprende sozinha o que cada usuário mais consulta e prioriza esses insights ao abrir o chat. O dono da loja define um **padrão do tenant** e cada usuário pode **sobrescrever** (ou deixar automático).

---

## 1. Modelo de dados

### Nova tabela `lu_preferencias`
Armazena override manual + padrão do tenant.

| coluna | tipo | descrição |
|---|---|---|
| `id` | uuid PK | |
| `tenant_id` | uuid FK | obrigatório |
| `user_id` | uuid FK nullable | `NULL` = padrão do tenant; preenchido = override do usuário |
| `modo` | text | `'auto'` (IA aprende) \| `'manual'` (usa `widgets_ativos`) |
| `widgets_ativos` | jsonb | array de slugs quando `modo='manual'` |
| `widgets_ocultos` | jsonb | array de slugs que o usuário clicou "não mostrar" |
| `created_at`, `updated_at` | timestamptz | |

Unique: `(tenant_id, user_id)` (NULL user_id = 1 linha por tenant).
RLS: leitura/escrita escopada por tenant do usuário; padrão do tenant só o admin/dono edita.

### Nova tabela `lu_eventos_uso`
Log leve pra IA aprender. Uma linha por interação relevante.

| coluna | tipo |
|---|---|
| `id`, `tenant_id`, `user_id`, `created_at` | |
| `tipo` | `'pergunta'` \| `'tool_call'` \| `'card_clicado'` \| `'card_dispensado'` |
| `categoria` | slug do widget/tema (`estoque`, `financeiro`, `clientes`, `vendas`, `metas`...) |
| `payload` | jsonb (opcional, ex: nome da tool) |

Retenção: sugerir cron que apaga eventos > 90 dias.

---

## 2. Catálogo de widgets (código, não banco)

Arquivo `src/lib/lubot/widgets-catalog.ts` com definição estática:

```ts
{ slug: 'contas_vencendo', categoria: 'financeiro', label: 'Contas vencendo', 
  fetch: async (ctx) => {...}, render: 'AlertCard' }
```

Widgets iniciais: `contas_vencendo`, `estoque_critico`, `clientes_inativos`, `vendas_abaixo_media`, `fluxo_projetado`, `top_produto_dia`, `metas_em_risco`, `aniversariantes`.

---

## 3. Lógica de "IA aprende sozinha"

Server function `getLuInsights({ user_id, tenant_id })`:

1. Busca preferência do usuário → se não existir, herda padrão do tenant → se não existir, usa fallback.
2. Se `modo = 'manual'`: executa só widgets em `widgets_ativos`.
3. Se `modo = 'auto'`:
   - Agrega `lu_eventos_uso` dos últimos 30 dias do usuário por `categoria`.
   - Pontua cada widget: `score = 2*perguntas + 3*cliques - 5*dispensas + peso_base`.
   - Filtra `widgets_ocultos`.
   - Executa top 3–4 em paralelo, retorna cards.
4. Registra evento `card_clicado`/`card_dispensado` quando o usuário interage.

Cold start: sem histórico → mostra os 3 widgets mais populares do tenant (fallback: `contas_vencendo`, `estoque_critico`, `vendas_abaixo_media`).

Aprendizado passivo: toda `tool_call` do assistente já grava evento na `categoria` correspondente (mapeamento tool → categoria).

---

## 4. UI

### No chat (`src/routes/app/assistente.tsx`)
- Cards de insight renderizados **acima** da caixa de sugestões, ao abrir o chat.
- Cada card: ícone + título + valor + botões `Ver detalhes` / `✕ Não mostrar` (grava `card_dispensado` e adiciona a `widgets_ocultos`).
- Ícone **⚙️** no cabeçalho da Lu → abre `Sheet` lateral com:
  - Toggle "Deixar a Lu decidir" (modo auto/manual)
  - Lista de widgets com checkboxes (quando manual)
  - Link "Configurar padrão da loja" (só admin)

### Página em Configurações
Nova rota `src/routes/app/configuracoes.assistente.tsx`:
- Mesma UI do Sheet, versão full-page.
- Aba "Meu perfil" (override do usuário).
- Aba "Padrão da loja" (só quem tem role admin do tenant) — define o que novos usuários herdam.
- Estatística: "Categorias mais consultadas nos últimos 30 dias" (visual do aprendizado).

### Entrada no menu
Adicionar item "Assistente Lu" em Configurações no `AppSidebar`/página de configurações.

---

## 5. Fluxo de eventos

- Ao enviar mensagem → registra `pergunta` com categoria inferida (heurística por palavra-chave OU classificação leve pela própria IA no `assistenteChat`).
- Ao executar tool → `tools-operacional.server.ts` grava `tool_call` com categoria.
- Ao clicar card → cliente chama `registrarEventoLu({ tipo: 'card_clicado', categoria })`.
- Ao dispensar card → mesmo endpoint + update em `widgets_ocultos`.

---

## Detalhes técnicos

- Server functions em `src/lib/lubot/preferencias.functions.ts` (get/update preferência, registrar evento, listar insights).
- Migration com `GRANT` completo + policies escopadas ao tenant via `tenant_members`.
- Padrão do tenant: verificar `has_role(user_id, 'admin')` antes de permitir editar linha com `user_id IS NULL`.
- Reaproveitar `useTenant()` e `useAuth()` no cliente.
- Executar `getLuInsights` em paralelo com `Promise.all` (timeout de 4s por widget; falha silenciosa individual).
- Componentes de card em `src/components/lubot/insight-cards/` (um por widget slug).

## Escopo
Este plano só entra em `src/lib/lubot/*`, `src/routes/app/assistente.tsx`, nova rota de config, novos componentes de card e a migration. Não muda dashboard, financeiro, RH nem outras páginas existentes.
