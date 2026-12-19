# Restaura o backup do banco antigo (Lovable) no Supabase novo (vendy360).
# Uso (PowerShell, dentro da pasta do projeto):  .\scripts\migracao\restaurar-dados.ps1
# Requer: PostgreSQL 17 (somente "Command Line Tools") instalado.
param([string]$Backup = "", [switch]$SoAuth)
$ErrorActionPreference = "Stop"

# 1) Ferramentas do Postgres 17
$bin = "C:\Program Files\PostgreSQL\17\bin"
if (-not (Test-Path "$bin\pg_restore.exe")) { throw "Nao achei o PostgreSQL 17 em $bin. Instale as ferramentas de linha de comando primeiro." }
$pgrestore = "$bin\pg_restore.exe"; $psql = "$bin\psql.exe"

# 2) Arquivo de backup (.backup, ou .zip que contem o .backup)
if (-not $Backup) {
  $achado = Get-ChildItem "$HOME\Downloads","$HOME\Desktop" -Filter "*.backup*" -File -ErrorAction SilentlyContinue |
            Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if (-not $achado) { throw "Backup nao encontrado em Downloads/Desktop. Use: -Backup 'C:\caminho\arquivo.backup'" }
  $Backup = $achado.FullName
}
if ($Backup -like "*.zip") {
  $tmp = Join-Path $env:TEMP "vendy-backup"; Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
  Expand-Archive -Path $Backup -DestinationPath $tmp -Force
  $Backup = (Get-ChildItem $tmp -Recurse -File | Select-Object -First 1).FullName
}
Write-Host "Backup: $Backup"

# 3) Conexao com o banco NOVO: so a senha e digitada (aceita qualquer simbolo, ex: @ # /)
$sec = Read-Host "Digite a SENHA do banco do Supabase novo (nao aparece na tela)" -AsSecureString
$senha = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec))
$senhaUrl = [uri]::EscapeDataString($senha)
$ref = "gvydsnbgvqjbwpsfdqbx"
$url = $null
foreach ($h in @("aws-1-sa-east-1.pooler.supabase.com","aws-0-sa-east-1.pooler.supabase.com")) {
  $try = "postgresql://postgres.${ref}:${senhaUrl}@${h}:5432/postgres"
  & $psql $try -c "select 1" *> $null
  if ($LASTEXITCODE -eq 0) { $url = $try; Write-Host "Conectado em $h"; break }
}
if (-not $url) { throw "Nao consegui conectar. Confira a senha do banco (Supabase > Database > Settings)." }

# 4) Gera os arquivos SQL de dados a partir do backup
$work = Join-Path $env:TEMP "vendy-restore"; New-Item -ItemType Directory -Force $work | Out-Null
$pre = Join-Path $PSScriptRoot "restaurar-dados.pre.sql"
& $pgrestore --data-only --no-owner --no-privileges -n public -f "$work\public.sql" $Backup
& $pgrestore --data-only --no-owner --no-privileges -n auth -t users -t identities -f "$work\auth.sql" $Backup
if ((Get-Item "$work\auth.sql").Length -lt 2000) { throw "Nao encontrei usuarios no backup (auth.sql vazio)." }

# 5) Carrega tudo em uma unica transacao (se algo falhar, nada fica pela metade)
if ($SoAuth) {
  & $psql $url -v ON_ERROR_STOP=1 --single-transaction -c "SET session_replication_role = replica" -f "$work\auth.sql"
} else {
  & $psql $url -v ON_ERROR_STOP=1 --single-transaction -f $pre -f "$work\auth.sql" -f "$work\public.sql"
}
if ($LASTEXITCODE -ne 0) { throw "A restauracao falhou. Nada foi gravado. Copie o erro acima e me envie." }

# 6) Conferencia
& $psql $url -c "select (select count(*) from auth.users) usuarios, (select count(*) from public.tenants) lojas, (select count(*) from public.produtos) produtos, (select count(*) from public.vendas) vendas, (select count(*) from public.clientes) clientes, (select count(*) from public.platform_admins) admins"
Write-Host "Restauracao concluida." -ForegroundColor Green
