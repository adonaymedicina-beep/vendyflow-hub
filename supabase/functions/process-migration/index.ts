import { serve } from "https://deno.land/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.42.0";
import * as XLSX from "https://deno.land/x/sheetjs@v0.18.5/xlsx.mjs";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { jobId, action } = await req.json();

    if (!jobId) throw new Error("Job ID missing");

    // Fetch job details
    const { data: job, error: jobError } = await supabase
      .from("migration_jobs")
      .select("*")
      .eq("id", jobId)
      .single();

    if (jobError || !job) throw new Error("Job not found");

    // Get file from storage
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

      return new Response(JSON.stringify({ previewRows, totalRows }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "import") {
      await supabase.from("migration_jobs").update({ status: "processing", importadas: 0, erros: 0 }).eq("id", jobId);

      const mapping = job.mapeamento;
      let importadas = 0;
      let erros = 0;

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const mappedData: any = {};
        
        // Apply mapping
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
             // Handle some formatting for employees if needed
             const { error } = await supabase.from("funcionarios").insert(mappedData);
             insertError = error;
          } else if (job.tipo === "estoque") {
             // Inventory requires mapping to a specific store and product/variant
             // This is more complex, might need product lookup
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

        // Update progress every 10 rows or at the end
        if (i % 10 === 0 || i === rows.length - 1) {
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

    throw new Error("Invalid action");
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
