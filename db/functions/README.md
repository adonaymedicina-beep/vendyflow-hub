# Funções SQL versionadas

Este diretório contém definições de funções SQL cujo corpo canônico vive
em migrations e é espelhado aqui só para revisão em code review.

## `encrypt_sensitive_data` / `decrypt_sensitive_data`

Estas funções usam uma chave simétrica lida do GUC `app.settings.encryption_key`
(fallback literal em ambientes antigos — em processo de rotação).

### Rotação de chave — procedimento obrigatório

**Alterar a chave sem re-encriptar dados existentes deixa todos os registros
antigos ilegíveis (retornam `NULL` no `decrypt_sensitive_data`).** Por isso a
rotação exige o seguinte fluxo, em uma migration única e transacional:

1. Ler todos os registros criptografados de cada tabela que use as funções
   (ex.: `configuracoes_zapi.instance_token`, `funcionarios.cpf`, etc.).
2. Decriptar com a chave antiga.
3. Trocar a chave (`ALTER DATABASE ... SET app.settings.encryption_key = ...`
   ou equivalente via `set_config`).
4. Re-encriptar cada registro com a chave nova e escrever de volta.
5. Só depois disso remover a chave antiga do vault/segredo.

O passo 1-4 deve rodar dentro da mesma transação: se a escrita falhar, o
`ROLLBACK` restaura o estado anterior (chave antiga + dados na chave antiga).

### Permissões

`EXECUTE` está revogado de `PUBLIC`, `anon` e `authenticated`. Apenas
`service_role` pode invocar estas funções (via edge functions ou
migrations administrativas).
