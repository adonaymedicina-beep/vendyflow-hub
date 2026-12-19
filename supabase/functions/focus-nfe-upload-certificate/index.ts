// Edge Function: upload de certificado A1 (.pfx) para Focus NFe.
// Recebe o arquivo em base64 + senha + dados da empresa, envia para a Focus NFe
// e devolve { empresa_id, certificado_validade }. NUNCA persiste o .pfx nem a senha.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { buildCors } from "../_shared/cors.ts";

const FOCUS_NFE_BASE_URL = Deno.env.get("FOCUS_NFE_BASE_URL") ?? "https://api.focusnfe.com.br";

interface Payload {
  pfx_base64: string;
  senha: string;
  cnpj: string;
  razao_social: string;
  nome_fantasia?: string | null;
  inscricao_estadual?: string | null;
  regime_tributario: "simples_nacional" | "lucro_presumido" | "lucro_real";
  uf: string;
  logradouro?: string | null;
  numero?: string | null;
  complemento?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  cep?: string | null;
}

Deno.serve(async (req) => {
  const cors = buildCors(req);
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json", ...cors },
    });
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const FOCUS_NFE_API_KEY = Deno.env.get("FOCUS_NFE_API_KEY");
  if (!FOCUS_NFE_API_KEY) {
    return json(
      { error: "missing_focus_nfe_api_key", message: "FOCUS_NFE_API_KEY não configurada." },
      500,
    );
  }

  // Autenticação: requer usuário logado e membro de tenant
  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace("Bearer ", "");
  if (!token) return json({ error: "unauthorized" }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseAnon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const supabaseService = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  const userClient = createClient(supabaseUrl, supabaseAnon, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false },
  });

  const { data: userRes, error: userErr } = await userClient.auth.getUser();
  if (userErr || !userRes?.user) return json({ error: "unauthorized" }, 401);

  const admin = createClient(supabaseUrl, supabaseService, { auth: { persistSession: false } });
  const { data: member } = await admin
    .from("tenant_members")
    .select("tenant_id, role")
    .eq("user_id", userRes.user.id)
    .limit(1)
    .maybeSingle();
  if (!member?.tenant_id) return json({ error: "no_tenant" }, 403);
  // Certificado digital é credencial fiscal da empresa: só administrador envia/troca.
  if (!["owner", "admin", "dono"].includes(String(member.role ?? "").toLowerCase())) {
    return json({ error: "forbidden_admin_only" }, 403);
  }

  let payload: Payload;
  try {
    payload = await req.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }

  if (
    !payload.pfx_base64 ||
    !payload.senha ||
    !payload.cnpj ||
    !payload.razao_social ||
    !payload.regime_tributario ||
    !payload.uf
  ) {
    return json({ error: "missing_fields" }, 400);
  }

  // Endpoint Focus NFe: cadastro/atualização da empresa com certificado.
  // Doc: https://focusnfe.com.br/doc/#empresas
  const focusBody = {
    nome: payload.razao_social,
    nome_fantasia: payload.nome_fantasia ?? payload.razao_social,
    cnpj: payload.cnpj.replace(/\D/g, ""),
    inscricao_estadual: payload.inscricao_estadual ?? "",
    regime_tributario:
      payload.regime_tributario === "simples_nacional"
        ? 1
        : payload.regime_tributario === "lucro_presumido"
          ? 2
          : 3,
    uf: payload.uf,
    logradouro: payload.logradouro ?? "",
    numero: payload.numero ?? "",
    complemento: payload.complemento ?? "",
    bairro: payload.bairro ?? "",
    municipio: payload.cidade ?? "",
    cep: (payload.cep ?? "").replace(/\D/g, ""),
    arquivo_certificado_base64: payload.pfx_base64,
    senha_certificado: payload.senha,
    habilita_nfce: true,
  };

  const basic = btoa(`${FOCUS_NFE_API_KEY}:`);
  const focusRes = await fetch(`${FOCUS_NFE_BASE_URL}/v2/empresas`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Basic ${basic}` },
    body: JSON.stringify(focusBody),
  });

  const focusText = await focusRes.text();
  let focusJson: any = {};
  try {
    focusJson = JSON.parse(focusText);
  } catch {
    /* keep raw */
  }

  if (!focusRes.ok) {
    return json(
      { error: "focus_nfe_error", status: focusRes.status, details: focusJson || focusText },
      502,
    );
  }

  const empresaId: string | undefined =
    focusJson?.id?.toString() ?? focusJson?.token_producao ?? focusJson?.token_homologacao;
  const validade: string | null =
    focusJson?.certificado_valido_ate ?? focusJson?.certificado_validade ?? null;

  if (!empresaId) {
    return json({ error: "focus_nfe_no_id", details: focusJson }, 502);
  }

  // Persiste no Supabase (apenas referência e validade — nunca o .pfx nem a senha)
  const { error: upErr } = await admin
    .from("configuracoes_fiscais")
    .update({
      focus_nfe_empresa_id: empresaId,
      certificado_validade: validade,
      certificado_status: validade ? "valido" : "pendente",
      updated_at: new Date().toISOString(),
    })
    .eq("tenant_id", member.tenant_id);

  if (upErr) return json({ error: "db_update_failed", details: upErr.message }, 500);

  return json({ ok: true, focus_nfe_empresa_id: empresaId, certificado_validade: validade });
});
