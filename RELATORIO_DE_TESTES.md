# Relatório de testes — Vendy360 2.0

Regra: testes no banco real só dentro de blocos revertidos (`RAISE EXCEPTION`), conferindo depois que nada persistiu. Tenant Lupink tem dados reais: nenhuma escrita permanente. Tokens/dados de teste marcados "Homologacao".

## Automáticos
| Teste | Resultado |
|---|---|
| `tsc --noEmit` | 0 erros |
| vitest (sem integração) | 98 passados / 4 arquivos |
| Varredura de rotas (mock local) | 76 rotas `/app` em 1440/768/390 sem página em branco, overflow ou erro de console (rodada anterior); telas novas conferidas lado a lado |

## Banco (revertidos)
| Fluxo | Casos | Resultado |
|---|---|---|
| `set_envio_config` | salvar; horário inválido; outro tenant | gravou; bloqueou; bloqueou; nada persistiu |
| `set_lu_config` | salvar; usuário intruso | gravou; intruso bloqueado |
| Numeração de compras | 2 pedidos | 1, 2 sequencial |
| CSAT (link) | token válido / expirado / inválido; nota 9; repetir | 1 linha / 0 / 0; bloqueou; resposta ok; repetição recusada |
| NPS v2 (link) | info; nota; repetir; comentário; repetir comentário; sair da lista; token falso | ok; crédito R$ 10,00 (saldo 0→1000); recusada; gravado; recusado; `aceita_marketing=false`; nulo |
| NPS nota 11 | fora da faixa | bloqueada |
| Vitrine pública | inativa; ativa (revertido); slug inexistente | null; 1 item correto; null |
| `vitrine_reservar` (anon) | reserva ok; nome curto; telefone inválido; slug falso; produto fora da vitrine; tamanho inexistente | 1 reserva (expira +48 h); 5 erros esperados |
| Brinde, descontos, backups, PDV, cancelamento | testes da rodada anterior | aprovados |

## Segurança
- Advisor: sem tabelas sem RLS; `anon` executa só RPCs dos links públicos; RPCs antigas do NPS revogadas; pendentes: `pg_net` em `public`, senhas vazadas desativado (ação do usuário).

## Não executado
- E2E contra produção com cliente real; testes de carga; Z-API/Asaas/Anthropic reais (dependem de chaves do usuário).
- Cupom, crediário, transferência e devolução em bloco revertido (já cobertos parcialmente em rodadas anteriores; não repetidos nesta).
