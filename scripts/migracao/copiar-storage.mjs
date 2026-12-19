#!/usr/bin/env node
/**
 * Copia todos os arquivos do Storage do projeto Supabase ANTIGO para o NOVO.
 * Recria os buckets (mesmo nome e mesma visibilidade) e copia os objetos.
 *
 * Uso:
 *   OLD_SUPABASE_URL=https://antigo.supabase.co OLD_SERVICE_ROLE_KEY=... \
 *   NEW_SUPABASE_URL=https://novo.supabase.co   NEW_SERVICE_ROLE_KEY=... \
 *   node scripts/migracao/copiar-storage.mjs
 *
 * É seguro rodar de novo: objetos que já existem no destino são sobrescritos (upsert).
 */
import { createClient } from "@supabase/supabase-js";

const need = (k) => {
  const v = process.env[k];
  if (!v) {
    console.error(`Falta a variável ${k}`);
    process.exit(1);
  }
  return v;
};

const antigo = createClient(need("OLD_SUPABASE_URL"), need("OLD_SERVICE_ROLE_KEY"), {
  auth: { persistSession: false },
});
const novo = createClient(need("NEW_SUPABASE_URL"), need("NEW_SERVICE_ROLE_KEY"), {
  auth: { persistSession: false },
});

async function listarTudo(client, bucket, prefixo = "") {
  const arquivos = [];
  let offset = 0;
  for (;;) {
    const { data, error } = await client.storage
      .from(bucket)
      .list(prefixo, { limit: 100, offset, sortBy: { column: "name", order: "asc" } });
    if (error) throw new Error(`list ${bucket}/${prefixo}: ${error.message}`);
    if (!data || data.length === 0) break;
    for (const item of data) {
      const caminho = prefixo ? `${prefixo}/${item.name}` : item.name;
      if (item.id === null) arquivos.push(...(await listarTudo(client, bucket, caminho)));
      else arquivos.push({ caminho, tipo: item.metadata?.mimetype });
    }
    if (data.length < 100) break;
    offset += 100;
  }
  return arquivos;
}

const { data: buckets, error: errBuckets } = await antigo.storage.listBuckets();
if (errBuckets) throw errBuckets;

let copiados = 0;
let falhas = 0;
for (const b of buckets) {
  console.log(`\nBucket: ${b.name} (${b.public ? "público" : "privado"})`);
  const { error: errCriar } = await novo.storage.createBucket(b.name, {
    public: b.public,
    fileSizeLimit: b.file_size_limit ?? undefined,
    allowedMimeTypes: b.allowed_mime_types ?? undefined,
  });
  if (errCriar && !/already exists/i.test(errCriar.message)) {
    console.error(`  não consegui criar o bucket: ${errCriar.message}`);
    falhas++;
    continue;
  }
  const arquivos = await listarTudo(antigo, b.name);
  console.log(`  ${arquivos.length} arquivo(s)`);
  for (const a of arquivos) {
    const { data: blob, error: errDown } = await antigo.storage.from(b.name).download(a.caminho);
    if (errDown) {
      console.error(`  ✗ baixar ${a.caminho}: ${errDown.message}`);
      falhas++;
      continue;
    }
    const { error: errUp } = await novo.storage
      .from(b.name)
      .upload(a.caminho, blob, { upsert: true, contentType: a.tipo });
    if (errUp) {
      console.error(`  ✗ enviar ${a.caminho}: ${errUp.message}`);
      falhas++;
    } else {
      copiados++;
    }
  }
}
console.log(`\nConcluído: ${copiados} copiado(s), ${falhas} falha(s).`);
process.exit(falhas > 0 ? 1 : 0);
