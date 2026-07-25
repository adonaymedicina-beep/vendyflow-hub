/**
 * VENDY360-DOC — Edge Function — process-migration
 * Importação em massa de planilhas: clientes, produtos (com variações), funcionários, estoque.
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.42.0";
import * as XLSX from "https://esm.sh/xlsx@0.18.5";
import { getAuthUser, isTenantAdminOrPlatform } from "../_shared/authz.ts";
import { buildCors } from "../_shared/cors.ts";
import {
  clienteKey,
  normalizarClienteImportado,
  soDigitos,
  type ClienteImportData,
} from "./clientes.ts";

// ----- Helpers -----

/** Converte "20", "20,00", "20.00", "1.299,90" em centavos (integer). */
function parseMoedaCentavos(v: any): number | null {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "number") return Math.round(v * 100);
  let s = String(v)
    .trim()
    .replace(/[R$\s]/g, "");
  if (!s) return null;
  const hasComma = s.includes(",");
  const hasDot = s.includes(".");
  if (hasComma && hasDot) {
    // formato BR: 1.299,90 → milhar + decimal
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (hasComma) {
    // 20,00
    s = s.replace(",", ".");
  }
  const n = Number(s);
  if (!isFinite(n)) return null;
  return Math.round(n * 100);
}

function parseInteiro(v: any): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(String(v).replace(",", ".").trim());
  if (!isFinite(n)) return null;
  return Math.trunc(n);
}

/** EAN-13 válido a partir de 12 dígitos numéricos aleatórios. */
function gerarEAN13(): string {
  let base = "";
  for (let i = 0; i < 12; i++) base += Math.floor(Math.random() * 10);
  let soma = 0;
  for (let i = 0; i < 12; i++) {
    const d = parseInt(base[i], 10);
    soma += i % 2 === 0 ? d : d * 3;
  }
  const dv = (10 - (soma % 10)) % 10;
  return base + dv;
}

function slugify(s: string): string {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toUpperCase()
    .slice(0, 20);
}

function gerarSKU(nome: string, cor: string, tamanho: string): string {
  const base = [slugify(nome), slugify(cor), slugify(tamanho)].filter(Boolean).join("-");
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${base}-${rand}`;
}

/** Busca o valor da linha por qualquer alias de coluna (case-insensitive + acentos). */
function pega(row: any, aliases: string[]): any {
  const keys = Object.keys(row);
  const norm = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
  for (const alias of aliases) {
    const na = norm(alias);
    const k = keys.find((k) => norm(k) === na);
    if (k && row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== "") return row[k];
  }
  return null;
}

// Mapa fixo de aliases → chave canônica interna
const ALIASES: Record<string, string[]> = {
  nome: ["Nome do Produto", "Nome", "Produto", "Descricao", "Descrição"],
  cor: ["Cor", "Color"],
  tamanho: ["Tamanho", "Size", "Numeração", "Numeracao"],
  variante: ["Variante", "Variação", "Variacao", "Variant"],
  preco_venda: [
    "Valor de Venda",
    "Preco de Venda",
    "Preço de Venda",
    "Preco",
    "Preço",
    "Preco Venda",
  ],
  preco_custo: ["Valor de Custo", "Preco de Custo", "Preço de Custo", "Custo", "Preco Custo"],
  estoque: ["Quantidade em Estoque", "Estoque", "Quantidade", "Qtd", "Qtde"],
  codigo_barras: ["Codigo de Barras", "Código de Barras", "EAN", "Barras"],
  sku: ["SKU", "Codigo", "Código"],
  categoria: ["Categoria"],
  marca: ["Marca"],
  fornecedor: ["Fornecedor"],
  ncm: ["NCM"],
};

/** Divide o campo "Variante" (ex: "unico / preto", "cor 550", "PRETO M", "—")
 *  em (cor, tamanho) da melhor forma. Fallback: usa o valor inteiro como tamanho. */
function splitVariante(v: string | null): { cor: string | null; tamanho: string | null } {
  if (!v) return { cor: null, tamanho: null };
  const s = String(v).trim();
  if (!s || s === "—" || s === "-") return { cor: null, tamanho: null };
  if (s.includes("/")) {
    const [a, b] = s.split("/").map((x) => x.trim());
    return { cor: b || null, tamanho: a || null };
  }
  return { cor: null, tamanho: s };
}

Deno.serve(async (req) => {
  const corsHeaders = buildCors(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    // Autenticação: exige JWT válido.
    const user = await getAuthUser(req);
    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { jobId, action } = await req.json();
    if (!jobId) throw new Error("Job ID missing");

    const { data: job, error: jobError } = await supabase
      .from("migration_jobs")
      .select("*")
      .eq("id", jobId)
      .single();
    if (jobError || !job) throw new Error("Job not found");

    // Autorização: tenant_id vem SEMPRE do job carregado no servidor,
    // nunca do corpo da requisição.
    const allowed = await isTenantAdminOrPlatform(supabase, user.id, job.tenant_id);
    if (!allowed) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: fileData, error: fileError } = await supabase.storage
      .from("migrations")
      .download(job.arquivo_url);
    if (fileError) throw new Error("Erro ao baixar arquivo: " + fileError.message);

    const buf = new Uint8Array(await fileData.arrayBuffer());
    // Detecta CSV/texto vs XLSX (zip começa com "PK"). Para CSV, lemos como texto
    // e forçamos células a virarem string (raw:false + cellText:true), evitando
    // que "109,9" seja interpretado como 1099 pelo parser numérico do XLSX.
    const isZip = buf[0] === 0x50 && buf[1] === 0x4b;
    let wb: XLSX.WorkBook;
    if (isZip) {
      wb = XLSX.read(buf, { type: "array" });
    } else {
      const text = new TextDecoder("utf-8").decode(buf).replace(/^\uFEFF/, "");
      // Detecta delimitador (; tem precedência quando presente, senão ,)
      const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
      const FS = firstLine.includes(";") ? ";" : ",";
      wb = XLSX.read(text, { type: "string", raw: true, cellText: true, FS });
    }
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws, { defval: "", raw: false }) as any[];

    if (action === "preview") {
      await supabase
        .from("migration_jobs")
        .update({ total_linhas: rows.length, status: "pending" })
        .eq("id", jobId);
      return new Response(
        JSON.stringify({
          previewRows: rows.slice(0, 5),
          totalRows: rows.length,
          columns: rows.length > 0 ? Object.keys(rows[0]) : [],
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    if (action !== "import") {
      return new Response(JSON.stringify({ error: "Invalid action" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    await supabase
      .from("migration_jobs")
      .update({ status: "processing", importadas: 0, erros: 0 })
      .eq("id", jobId);

    let importadas = 0;
    let erros = 0;

    // ================= PRODUTOS (fluxo novo com variações) =================
    if (job.tipo === "produtos") {
      // 1) Validar e agrupar por nome
      type LinhaValida = {
        idx: number;
        nome: string;
        cor: string;
        tamanho: string;
        preco_venda: number;
        preco_custo: number;
        estoque: number;
        codigo_barras: string | null;
        sku: string | null;
        categoria: string | null;
        marca: string | null;
        fornecedor: string | null;
        ncm: string | null;
      };
      const validas: LinhaValida[] = [];

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const nome = pega(row, ALIASES.nome);
        let cor = pega(row, ALIASES.cor);
        let tamanho = pega(row, ALIASES.tamanho);
        // Se a planilha usa uma coluna única "Variante", extrai cor/tamanho dela.
        if (!cor || !tamanho) {
          const variante = pega(row, ALIASES.variante);
          const parts = splitVariante(variante ? String(variante) : null);
          if (!cor && parts.cor) cor = parts.cor;
          if (!tamanho && parts.tamanho) tamanho = parts.tamanho;
        }
        // Fallback final: produto sem variação real usa "único".
        if (!cor) cor = "único";
        if (!tamanho) tamanho = "único";

        const pv = parseMoedaCentavos(pega(row, ALIASES.preco_venda));
        const pc = parseMoedaCentavos(pega(row, ALIASES.preco_custo));
        const est = parseInteiro(pega(row, ALIASES.estoque));

        const faltando: string[] = [];
        if (!nome) faltando.push("Nome do Produto");
        if (pv === null) faltando.push("Valor de Venda");
        if (pc === null) faltando.push("Valor de Custo");
        if (est === null) faltando.push("Quantidade em Estoque");

        if (faltando.length > 0) {
          erros++;
          await supabase.from("migration_rows").insert({
            job_id: jobId,
            tenant_id: job.tenant_id,
            linha: i + 2, // +1 header +1 base 1
            dados_originais: row,
            status: "erro",
            erro_msg: "Campos obrigatórios ausentes: " + faltando.join(", "),
          });
          continue;
        }

        validas.push({
          idx: i + 2,
          nome: String(nome).trim(),
          cor: String(cor).trim(),
          tamanho: String(tamanho).trim(),
          preco_venda: pv!,
          preco_custo: pc!,
          estoque: est!,
          codigo_barras: pega(row, ALIASES.codigo_barras)
            ? String(pega(row, ALIASES.codigo_barras)).trim()
            : null,
          sku: pega(row, ALIASES.sku) ? String(pega(row, ALIASES.sku)).trim() : null,
          categoria: pega(row, ALIASES.categoria)
            ? String(pega(row, ALIASES.categoria)).trim()
            : null,
          marca: pega(row, ALIASES.marca) ? String(pega(row, ALIASES.marca)).trim() : null,
          fornecedor: pega(row, ALIASES.fornecedor)
            ? String(pega(row, ALIASES.fornecedor)).trim()
            : null,
          ncm: pega(row, ALIASES.ncm) ? String(pega(row, ALIASES.ncm)).trim() : null,
        });
      }

      // 2) Cache de lookups
      const catCache = new Map<string, string | null>();
      const fornCache = new Map<string, string | null>();

      async function buscarCategoriaId(nome: string): Promise<string | null> {
        const key = nome.toLowerCase();
        if (catCache.has(key)) return catCache.get(key)!;
        const { data } = await supabase
          .from("categorias")
          .select("id")
          .eq("tenant_id", job.tenant_id)
          .ilike("nome", nome)
          .maybeSingle();
        const id = data?.id ?? null;
        catCache.set(key, id);
        return id;
      }
      async function buscarFornecedorId(nome: string): Promise<string | null> {
        const key = nome.toLowerCase();
        if (fornCache.has(key)) return fornCache.get(key)!;
        const { data } = await supabase
          .from("fornecedores")
          .select("id")
          .eq("tenant_id", job.tenant_id)
          .ilike("nome", nome)
          .maybeSingle();
        const id = data?.id ?? null;
        fornCache.set(key, id);
        return id;
      }

      // 3) Agrupar por nome (case-insensitive)
      const grupos = new Map<string, LinhaValida[]>();
      for (const l of validas) {
        const key = l.nome.toLowerCase();
        if (!grupos.has(key)) grupos.set(key, []);
        grupos.get(key)!.push(l);
      }

      // 4) Processar cada grupo
      for (const [, linhas] of grupos) {
        const primeira = linhas[0];
        try {
          const categoria_id = primeira.categoria
            ? await buscarCategoriaId(primeira.categoria)
            : null;
          const fornecedor_id = primeira.fornecedor
            ? await buscarFornecedorId(primeira.fornecedor)
            : null;

          // Verifica produto existente
          const { data: existente } = await supabase
            .from("produtos")
            .select("id")
            .eq("tenant_id", job.tenant_id)
            .ilike("nome", primeira.nome)
            .eq("ativo", true)
            .maybeSingle();

          let produtoId: string;
          if (existente) {
            produtoId = existente.id;
          } else {
            const codigoBarrasProduto = primeira.codigo_barras || gerarEAN13();
            const skuProduto =
              primeira.sku || gerarSKU(primeira.nome, primeira.cor, primeira.tamanho);

            const { data: novoProduto, error: eProd } = await supabase
              .from("produtos")
              .insert({
                tenant_id: job.tenant_id,
                nome: primeira.nome,
                sku: skuProduto,
                ean: codigoBarrasProduto,
                codigo_barras: codigoBarrasProduto,
                preco_venda: primeira.preco_venda,
                preco_custo: primeira.preco_custo,
                categoria_id,
                marca: primeira.marca,
                fornecedor_id,
                ncm: primeira.ncm,
                ativo: true,
              })
              .select("id")
              .single();
            if (eProd) throw eProd;
            produtoId = novoProduto!.id;
          }

          // Variações
          for (const l of linhas) {
            try {
              // Evitar variação duplicada (mesma cor+tamanho)
              const { data: varExiste } = await supabase
                .from("produto_variantes")
                .select("id")
                .eq("produto_id", produtoId)
                .ilike("cor", l.cor)
                .ilike("tamanho", l.tamanho)
                .maybeSingle();

              if (varExiste) {
                erros++;
                await supabase.from("migration_rows").insert({
                  job_id: jobId,
                  tenant_id: job.tenant_id,
                  linha: l.idx,
                  dados_originais: l,
                  status: "erro",
                  erro_msg: `Variação já existe: ${l.cor} / ${l.tamanho}`,
                });
                continue;
              }

              const { error: eVar } = await supabase.from("produto_variantes").insert({
                tenant_id: job.tenant_id,
                produto_id: produtoId,
                nome: l.nome,
                cor: l.cor,
                tamanho: l.tamanho,
                estoque: l.estoque,
              });
              if (eVar) throw eVar;
              importadas++;
            } catch (ev: any) {
              erros++;
              await supabase.from("migration_rows").insert({
                job_id: jobId,
                tenant_id: job.tenant_id,
                linha: l.idx,
                dados_originais: l,
                status: "erro",
                erro_msg: ev.message ?? String(ev),
              });
            }
          }
        } catch (eg: any) {
          // Falha ao criar/obter o produto: marca todas as linhas do grupo como erro
          for (const l of linhas) {
            erros++;
            await supabase.from("migration_rows").insert({
              job_id: jobId,
              tenant_id: job.tenant_id,
              linha: l.idx,
              dados_originais: l,
              status: "erro",
              erro_msg: "Erro no produto: " + (eg.message ?? String(eg)),
            });
          }
        }

        // progresso
        await supabase.from("migration_jobs").update({ importadas, erros }).eq("id", jobId);
      }

      await supabase
        .from("migration_jobs")
        .update({ importadas, erros, status: "completed" })
        .eq("id", jobId);

      return new Response(JSON.stringify({ success: true, importadas, erros }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const mapping = job.mapeamento;

    // ================= CLIENTES (normalização + importação idempotente) =================
    if (job.tipo === "clientes") {
      const normalizados: Array<{
        linha: number;
        original: any;
        mapped: any;
        data: ClienteImportData;
      }> = [];
      const rowErrors: any[] = [];

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i] as any;
        const mappedData: any = {};
        Object.entries(mapping || {}).forEach(([targetField, sourceField]: [string, any]) => {
          if (sourceField && row[sourceField] !== undefined)
            mappedData[targetField] = row[sourceField];
        });

        const parsed = normalizarClienteImportado(mappedData);
        if (!parsed.ok) {
          erros++;
          rowErrors.push({
            job_id: jobId,
            tenant_id: job.tenant_id,
            linha: i + 2,
            dados_originais: row,
            dados_mapeados: mappedData,
            status: "erro",
            erro_msg: parsed.erro,
          });
          continue;
        }

        normalizados.push({ linha: i + 2, original: row, mapped: mappedData, data: parsed.data });
      }

      const { data: existentes, error: existentesError } = await supabase
        .from("clientes")
        .select("id,nome,whatsapp,documento,data_nascimento")
        .eq("tenant_id", job.tenant_id);
      if (existentesError) throw existentesError;

      const byWhatsapp = new Map<string, string>();
      const byDocumento = new Map<string, string>();
      const byNomeData = new Map<string, string>();

      for (const c of existentes ?? []) {
        const id = c.id as string;
        const w = soDigitos(c.whatsapp);
        const d = soDigitos(c.documento);
        if (w && !byWhatsapp.has(w)) byWhatsapp.set(w, id);
        if (d && !byDocumento.has(d)) byDocumento.set(d, id);
        if (c.nome) byNomeData.set(clienteKey(c.nome, c.data_nascimento ?? null), id);
      }

      const payloadById = new Map<string, any>();

      for (const item of normalizados) {
        const d = item.data.documento;
        const w = item.data.whatsapp;
        const nd = clienteKey(item.data.nome, item.data.data_nascimento);
        const id =
          (d ? byDocumento.get(d) : undefined) ??
          (w ? byWhatsapp.get(w) : undefined) ??
          byNomeData.get(nd) ??
          crypto.randomUUID();

        const payload = {
          id,
          tenant_id: job.tenant_id,
          nome: item.data.nome,
          documento: item.data.documento,
          email: item.data.email,
          whatsapp: item.data.whatsapp,
          data_nascimento: item.data.data_nascimento,
        };

        payloadById.set(id, payload);
        if (d) byDocumento.set(d, id);
        if (w) byWhatsapp.set(w, id);
        byNomeData.set(nd, id);
      }

      const payloads = Array.from(payloadById.values());
      const chunkSize = 500;
      let falhasPersistencia = 0;
      for (let i = 0; i < payloads.length; i += chunkSize) {
        const chunk = payloads.slice(i, i + chunkSize);
        const { error: upsertError } = await supabase
          .from("clientes")
          .upsert(chunk, { onConflict: "id" });

        if (upsertError) {
          for (const record of chunk) {
            const { error: rowError } = await supabase
              .from("clientes")
              .upsert(record, { onConflict: "id" });
            if (rowError) {
              erros++;
              falhasPersistencia++;
              rowErrors.push({
                job_id: jobId,
                tenant_id: job.tenant_id,
                linha: null,
                dados_originais: record,
                dados_mapeados: record,
                status: "erro",
                erro_msg: rowError.message,
              });
            }
          }
        }

        importadas = Math.max(0, payloads.length - falhasPersistencia);
        await supabase.from("migration_jobs").update({ importadas, erros }).eq("id", jobId);
      }

      for (let i = 0; i < rowErrors.length; i += chunkSize) {
        await supabase.from("migration_rows").insert(rowErrors.slice(i, i + chunkSize));
      }

      await supabase
        .from("migration_jobs")
        .update({ importadas, erros, status: "completed" })
        .eq("id", jobId);

      return new Response(JSON.stringify({ success: true, importadas, erros }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ================= OUTROS TIPOS (fluxo antigo, inalterado) =================

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i] as any;
      const mappedData: any = {};
      Object.entries(mapping || {}).forEach(([targetField, sourceField]: [string, any]) => {
        if (sourceField && row[sourceField] !== undefined) {
          mappedData[targetField] = row[sourceField];
        }
      });
      mappedData.tenant_id = job.tenant_id;

      let insertError: any = null;
      try {
        if (job.tipo === "clientes") {
          const { error } = await supabase.from("clientes").insert(mappedData);
          insertError = error;
        } else if (job.tipo === "funcionarios") {
          const { error } = await supabase.from("funcionarios").insert(mappedData);
          insertError = error;
        } else if (job.tipo === "estoque") {
          const { error } = await supabase.from("movimentacoes_estoque").insert({
            tenant_id: job.tenant_id,
            loja_id: mappedData.loja_id,
            variante_id: mappedData.variante_id,
            quantidade: mappedData.quantidade,
            tipo: "entrada",
            motivo: "Importação Inicial",
          });
          insertError = error;
        }

        if (insertError) {
          erros++;
          await supabase.from("migration_rows").insert({
            job_id: jobId,
            tenant_id: job.tenant_id,
            linha: i + 1,
            dados_originais: row,
            dados_mapeados: mappedData,
            status: "erro",
            erro_msg: insertError.message,
          });
        } else {
          importadas++;
        }
      } catch (e: any) {
        erros++;
        await supabase.from("migration_rows").insert({
          job_id: jobId,
          tenant_id: job.tenant_id,
          linha: i + 1,
          dados_originais: row,
          status: "erro",
          erro_msg: e.message,
        });
      }

      if (i % 20 === 0 || i === rows.length - 1) {
        await supabase
          .from("migration_jobs")
          .update({
            importadas,
            erros,
            status: i === rows.length - 1 ? "completed" : "processing",
          })
          .eq("id", jobId);
      }
    }

    return new Response(JSON.stringify({ success: true, importadas, erros }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
