/**
 * VENDY360-DOC — Edge Function — index
 * Arquivo: supabase/functions/process-migration/index.ts
 *
 * Edge Function Deno executada no Supabase para tarefas que exigem service_role ou ambiente isolado.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.42.0";
import * as XLSX from "https://esm.sh/xlsx@0.18.5";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const body = await req.json();
    const { jobId, action } = body;

    if (!jobId) throw new Error("Job ID missing");

    const { data: job, error: jobError } = await supabase
      .from("migration_jobs")
      .select("*")
      .eq("id", jobId)
      .single();

    if (jobError || !job) throw new Error("Job not found");

    const { data: fileData, error: fileError } = await supabase.storage
      .from("migrations")
      .download(job.arquivo_url);

    if (fileError) throw new Error("Error downloading file: " + fileError.message);

    const arrayBuffer = await fileData.arrayBuffer();
    const workbook = XLSX.read(new Uint8Array(arrayBuffer), { type: "array" });
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json(worksheet);

    if (action === "preview") {
      const previewRows = rows.slice(0, 5);
      const totalRows = rows.length;

      await supabase.from("migration_jobs").update({
        total_linhas: totalRows,
        status: "pending"
      }).eq("id", jobId);

      return new Response(JSON.stringify({ 
        previewRows, 
        totalRows, 
        columns: rows.length > 0 ? Object.keys(rows[0] as object) : [] 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "import") {
      await supabase.from("migration_jobs").update({ 
        status: "processing", 
        importadas: 0, 
        erros: 0 
      }).eq("id", jobId);

      const mapping = job.mapeamento;
      let importadas = 0;
      let erros = 0;

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i] as any;
        const mappedData: any = {};
        
        Object.entries(mapping).forEach(([targetField, sourceField]: [string, any]) => {
          if (sourceField && row[sourceField] !== undefined) {
            mappedData[targetField] = row[sourceField];
          }
        });

        mappedData.tenant_id = job.tenant_id;

        let insertError = null;
        try {
          if (job.tipo === "clientes") {
            const { error } = await supabase.from("clientes").insert(mappedData);
            insertError = error;
          } else if (job.tipo === "produtos") {
            const { error } = await supabase.from("produtos").insert(mappedData);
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
               tipo: 'entrada',
               motivo: 'Importação Inicial'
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
              status: "error",
              erro_msg: insertError.message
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
            status: "error",
            erro_msg: e.message
          });
        }

        if (i % 20 === 0 || i === rows.length - 1) {
          await supabase.from("migration_jobs").update({
            importadas,
            erros,
            status: i === rows.length - 1 ? "completed" : "processing"
          }).eq("id", jobId);
        }
      }

      return new Response(JSON.stringify({ success: true, importadas, erros }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
