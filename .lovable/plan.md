
## Lu-Bot WhatsApp Multi-Loja — Plano de Implementação

Você já tem boa parte da base: tabelas `configuracoes_zapi`, `lubot_config`, `lubot_conversas`, `lubot_mensagens`, `zapi_logs`, feature flag `lubot_vendas_wpp` e `zapi_propria`. Vamos amarrar tudo num fluxo funcional.

---

### 1. Camada WhatsApp por número/loja

**Schema (migration):**
- Estender `configuracoes_zapi` para 1-N por tenant (já tem `loja_id`, garantir índice único `(tenant_id, loja_id)`).
- Adicionar colunas se faltarem: `instance_id`, `instance_token`, `client_token`, `numero_whatsapp`, `webhook_secret`, `ia_ativa boolean`, `modo` (`'vendas' | 'atendimento' | 'ambos'`).
- Tabela `whatsapp_numeros` opcional caso o usuário queira múltiplos números por loja (por ora 1 número por loja já cobre).

**Webhook único público:**
- `src/routes/api/public/whatsapp/webhook.ts` — recebe POST da Z-API.
- Identifica a instância pelo `instance_id` no payload → resolve `tenant_id` + `loja_id`.
- Verifica `webhook_secret` (HMAC) antes de processar.
- Salva mensagem em `lubot_mensagens`, dispara IA via server function.

**Envio:**
- `src/lib/zapi.server.ts` (já existe) — adicionar `sendMessage(instanceId, token, clientToken, phone, text)`.

---

### 2. Isolamento multi-loja / multi-tenant

- Todas as queries da IA recebem `tenant_id` + `loja_id` no contexto.
- RLS já garante no DB. As tools recebem esses IDs server-side, **nunca** vindos do cliente.
- Conversa é chaveada por `(tenant_id, loja_id, telefone_cliente)` em `lubot_conversas`.
- System prompt é montado com dados específicos da loja: nome, horário, política de troca, formas de pagamento.

---

### 3. Tools (function calling) que a IA chama

Server function única `processarMensagemLuBot` usando AI SDK + Lovable AI Gateway (`google/gemini-3-flash-preview`) com as tools:

| Tool | O que faz |
|---|---|
| `buscar_produtos` | Busca por nome/categoria/tag → retorna nome, preço, estoque |
| `consultar_estoque` | Estoque de variante específica naquela loja |
| `consultar_preco` | Preço + promoções ativas |
| `buscar_cliente` | Por telefone → nome, histórico, saldo fidelidade |
| `criar_pedido_rascunho` | Monta carrinho, retorna resumo |
| `gerar_link_pagamento` | Cria link Pix/cartão (Asaas ou Abacate já configurados) |
| `registrar_followup` | Agenda mensagem futura na `fila_mensagens` |
| `escalar_humano` | Marca conversa para atendimento humano |

Cada tool tem `inputValidator` Zod e roda com `supabaseAdmin` filtrando por `tenant_id`/`loja_id` injetados pelo servidor (não pelo modelo).

---

### 4. Memória de conversa

- `lubot_conversas`: 1 linha por `(loja_id, telefone)`, com `ultimo_contato`, `status` (`ativo`/`escalado`/`fechado`), `resumo` (atualizado a cada 20 msgs para economizar tokens).
- `lubot_mensagens`: histórico completo (`role`, `content`, `tool_calls`, `created_at`).
- Ao chamar IA: envia últimas 20 mensagens + `resumo` + system prompt da loja.
- Job (`recalc-lubot-resumo`) compacta histórico antigo via IA.

---

### 5. UI no painel

Página `/app/lubot` (já existe) recebe:
- Lista de números/lojas conectados, status (online/offline), QR code Z-API.
- Toggle "IA ativa" por número.
- Editor do system prompt da loja (tom, instruções extras).
- Histórico de conversas em tempo real (realtime do `lubot_mensagens`).
- Botão "Assumir conversa" → pausa IA naquele contato.

---

### Arquivos a criar/editar

```text
supabase/migrations/<ts>_lubot_whatsapp.sql   # ajustes schema + grants + RLS
src/routes/api/public/whatsapp/webhook.ts     # webhook Z-API
src/lib/lubot/process-message.functions.ts    # server fn principal com tools
src/lib/lubot/tools.server.ts                 # implementação das tools
src/lib/lubot/prompt.server.ts                # montagem system prompt
src/lib/zapi.server.ts                        # adicionar sendMessage
src/routes/app/lubot.tsx                      # painel de gestão
src/components/lubot/NumeroCard.tsx           # card por número
src/components/lubot/ConversaView.tsx         # chat em tempo real
src/components/lubot/PromptEditor.tsx
```

---

## Estimativa de custo

**1. Desenvolvimento (créditos Lovable):**
- Tudo acima em build mode: **estimativa ~80–150 créditos** dependendo de iterações (UI costuma puxar mais). Não dá pra cravar — depende de quantos ajustes você pedir.

**2. Custo operacional mensal por loja ativa (rodando):**

| Item | Custo aprox. |
|---|---|
| **Lovable AI** (Gemini 3 Flash) | ~US$ 0,001–0,003 por mensagem de IA. 1.000 msgs/mês ≈ **US$ 2–5** |
| **Z-API** (1 número) | **R$ 99/mês** por instância |
| **WhatsApp Cloud API** (alternativa oficial) | 1.000 conversas iniciadas pela empresa ≈ **US$ 25–80** dependendo do país/categoria |
| **Asaas/Abacate** (pagamentos) | 0,99% Pix / ~3% cartão — só se usar |

**Cenário típico (1 loja, 2.000 msgs/mês, Z-API):**
- IA: ~US$ 5 (~R$ 28)
- Z-API: R$ 99
- **Total: ~R$ 130/mês por loja**

**Cenário multi-loja (5 lojas, 10k msgs/mês total):**
- IA: ~US$ 25 (~R$ 140)
- Z-API: 5 × R$ 99 = R$ 495
- **Total: ~R$ 635/mês**

Você cobra isso embutido no plano Profissional/Empresarial e a margem é sua. Se quiser quebra mais fina (custo por token, por tool call), posso detalhar depois.

---

Aprova esse plano? Posso começar pela migration + webhook + server function da IA, e depois subir a UI.
