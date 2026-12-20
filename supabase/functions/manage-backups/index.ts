/**
 * VENDY360-DOC — Edge Function — index
 * Arquivo: supabase/functions/manage-backups/index.ts
 *
 * Edge Function Deno executada no Supabase para tarefas que exigem service_role ou ambiente isolado.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";
import { buildCors } from "../_shared/cors.ts";

// Lista de tabelas do backup é resolvida em tempo de execução via
// public.get_backup_tables_ordered(), que devolve todas as tabelas do schema
// public com coluna tenant_id (mais 'tenants'), ordenadas por dependências de
// FK — pais antes das filhas. Excluímos apenas infra/log/deprecated no lado SQL.
// Cache por instância da worker para não bater no catálogo a cada request.
let TABLES_TO_BACKUP_CACHE: string[] | null = null;

async function resolveBackupTables(supabase): Promise<string[]> {
  if (TABLES_TO_BACKUP_CACHE) return TABLES_TO_BACKUP_CACHE;
  const { data, error } = await supabase.rpc("get_backup_tables_ordered");
  if (error) throw new Error(`Falha ao resolver tabelas de backup: ${error.message}`);
  const list = (data ?? []) as string[];
  if (!list.length) throw new Error("get_backup_tables_ordered retornou lista vazia");
  TABLES_TO_BACKUP_CACHE = list;
  return list;
}

// Verifica JWT do requisitante e retorna user autenticado, ou null.
async function getAuthUser(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  const authClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? "",
    { global: { headers: { Authorization: authHeader } } },
  );
  const {
    data: { user },
  } = await authClient.auth.getUser();
  return user ?? null;
}

// Verifica se o usuário é owner/admin do tenant, OU platform_admin.
async function authorizeTenantAccess(admin: any, userId: string, tenantId: string) {
  if (!tenantId) return false;
  const { data: member } = await admin
    .from("tenant_members")
    .select("role")
    .eq("tenant_id", tenantId)
    .eq("user_id", userId)
    .maybeSingle();
  if (member && (member.role === "owner" || member.role === "admin")) return true;

  const { data: pAdmin } = await admin
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();
  return !!pAdmin;
}

serve(async (req) => {
  const cors = buildCors(req);
  const jsonResponse = (body: unknown, status: number) =>
    new Response(JSON.stringify(body), {
      headers: { ...cors, "Content-Type": "application/json" },
      status,
    });

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const { action, type = "manual", tenant_id, backup_id } = await req.json();

    // backup-all é uma operação de sistema (cron): exige platform_admin.
    if (action === "backup-all") {
      const user = await getAuthUser(req);
      if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
      const { data: pAdmin } = await supabaseClient
        .from("platform_admins")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();
      if (!pAdmin) return jsonResponse({ error: "Forbidden" }, 403);
      return await handleBackupAllTenants(supabaseClient, cors);
    }

    if (!["create", "restore", "cleanup"].includes(action)) {
      return jsonResponse({ error: "Invalid action" }, 400);
    }

    // Autenticação + autorização cross-tenant.
    const user = await getAuthUser(req);
    if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
    if (!tenant_id) return jsonResponse({ error: "tenant_id required" }, 400);

    const allowed = await authorizeTenantAccess(supabaseClient, user.id, tenant_id);
    if (!allowed) return jsonResponse({ error: "Forbidden" }, 403);

    // Para restore/cleanup com backup_id, valida que o backup pertence ao tenant.
    if (backup_id) {
      const { data: backup, error: bErr } = await supabaseClient
        .from("backup_logs")
        .select("tenant_id")
        .eq("id", backup_id)
        .maybeSingle();
      if (bErr || !backup || backup.tenant_id !== tenant_id) {
        return jsonResponse({ error: "Forbidden: backup does not belong to this tenant" }, 403);
      }
    }

    if (action === "create") {
      return await handleCreateBackup(supabaseClient, tenant_id, type, cors);
    } else if (action === "restore") {
      return await handleRestoreBackup(supabaseClient, tenant_id, backup_id, cors);
    } else if (action === "cleanup") {
      return await handleCleanupBackups(supabaseClient, tenant_id, cors);
    }

    return jsonResponse({ error: "Invalid action" }, 400);
  } catch (error) {
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      headers: { ...cors, "Content-Type": "application/json" },
      status: 500,
    });
  }
});

async function handleCreateBackup(supabase, tenantId, type, cors: Record<string, string>) {
  // 1. Create entry in backup_logs
  const { data: log, error: logError } = await supabase
    .from("backup_logs")
    .insert({
      tenant_id: tenantId,
      tipo: type,
      status: "processando",
    })
    .select()
    .single();

  if (logError) throw logError;

  try {
    const backupData = {};
    const tables = await resolveBackupTables(supabase);

    // 2. Fetch data from each table
    for (const table of tables) {
      const { data, error } = await supabase.from(table).select("*").eq("tenant_id", tenantId);

      if (error && table !== "tenants") {
        console.error(`Error fetching ${table}:`, error);
        continue;
      }

      // Tenants table might not have tenant_id column if it's the primary key
      if (table === "tenants") {
        const { data: tenantData } = await supabase
          .from("tenants")
          .select("*")
          .eq("id", tenantId);
        backupData[table] = tenantData || [];
      } else {
        backupData[table] = data || [];
      }
    }

    // 3. Upload to storage
    const fileName = `${tenantId}/${type}_${Date.now()}.json`;
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("backups")
      .upload(fileName, JSON.stringify(backupData), {
        contentType: "application/json",
      });

    if (uploadError) throw uploadError;

    // 4. Update log
    const { error: updateError } = await supabase
      .from("backup_logs")
      .update({
        status: "sucesso",
        arquivo_url: fileName,
        tamanho_bytes: JSON.stringify(backupData).length,
      })
      .eq("id", log.id);

    if (updateError) throw updateError;

    // 5. Cleanup old backups (retention)
    await handleCleanupBackups(supabase, tenantId, cors);

    return new Response(JSON.stringify({ success: true, backup_id: log.id }), {
      headers: { ...cors, "Content-Type": "application/json" },
    });
  } catch (error) {
    await supabase.from("backup_logs").update({ status: "erro" }).eq("id", log.id);

    throw error;
  }
}

async function handleRestoreBackup(supabase, tenantId, backupId, cors: Record<string, string>) {
  // 1. Create safety backup
  await handleCreateBackup(supabase, tenantId, "seguranca", cors);

  // 2. Get backup file
  const { data: log, error: logError } = await supabase
    .from("backup_logs")
    .select("arquivo_url")
    .eq("id", backupId)
    .single();

  if (logError) throw logError;

  const { data: fileData, error: downloadError } = await supabase.storage
    .from("backups")
    .download(log.arquivo_url);

  if (downloadError) throw downloadError;

  const backupContent = JSON.parse(await fileData.text());

  // 3. Restore data (This is complex because of FKs)
  // Simplified: Delete existing and insert new
  // Order matters for FKs — filhas primeiro no delete, pais primeiro no insert.
  const tables = await resolveBackupTables(supabase);
  const REVERSE_TABLES = [...tables].reverse();

  for (const table of REVERSE_TABLES) {
    if (table === "tenants" || table === "tenant_members") continue; // Don't delete these to avoid losing access
    await supabase.from(table).delete().eq("tenant_id", tenantId);
  }

  for (const table of tables) {
    if (table === "tenants" || table === "tenant_members") continue;
    const data = backupContent[table];
    if (data && data.length > 0) {
      const { error } = await supabase.from(table).insert(data);
      if (error) console.error(`Error restoring ${table}:`, error);
    }
  }

  // 4. Notify (Mocked)
  console.log(`Notification sent for restoration of tenant ${tenantId}`);

  return new Response(JSON.stringify({ success: true }), {
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

async function handleCleanupBackups(supabase, tenantId, cors: Record<string, string>) {
  // Retention: Keep last 30 for automatic/manual, keep last 7 days for seguranca
  const { data: backups } = await supabase
    .from("backup_logs")
    .select("*")
    .eq("tenant_id", tenantId)
    .order("created_at", { ascending: false });

  if (!backups) return;

  const toDelete = [];

  // Clean seguranca older than 7 days
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const segurancaBackups = backups.filter((b) => b.tipo === "seguranca");
  for (const b of segurancaBackups) {
    if (new Date(b.created_at) < sevenDaysAgo) {
      toDelete.push(b);
    }
  }

  // Clean automatic/manual keeping only 30 most recent
  const regularBackups = backups.filter((b) => b.tipo !== "seguranca");
  if (regularBackups.length > 30) {
    toDelete.push(...regularBackups.slice(30));
  }

  for (const b of toDelete) {
    // Delete from storage
    if (b.arquivo_url) {
      await supabase.storage.from("backups").remove([b.arquivo_url]);
    }
    // Delete from log
    await supabase.from("backup_logs").delete().eq("id", b.id);
  }

  return new Response(JSON.stringify({ success: true, deleted_count: toDelete.length }), {
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

async function handleBackupAllTenants(supabase, cors: Record<string, string>) {
  const { data: tenantsAll, error } = await supabase.from("tenants").select("id, settings");

  if (error) throw error;

  // Respeita a preferência "Cópia automática todo dia" (Configurações > Backups).
  const tenants = (tenantsAll ?? []).filter((t) => t.settings?.backup?.auto !== false);
  const results = [];
  for (const tenant of tenants) {
    try {
      await handleCreateBackup(supabase, tenant.id, "automatico", cors);
      results.push({ id: tenant.id, status: "success" });
    } catch (err) {
      console.error(`Failed backup for tenant ${tenant.id}:`, err);
      results.push({ id: tenant.id, status: "error", message: err.message });
    }
  }

  return new Response(JSON.stringify({ results }), {
    headers: { ...cors, "Content-Type": "application/json" },
  });
}
