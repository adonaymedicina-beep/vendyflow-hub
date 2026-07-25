/**
 * IDOR: funções SECURITY DEFINER com _tenant_id devem bloquear chamador
 * autenticado que não é membro do tenant alvo.
 * Cobertura: preview_segmento, listar_clientes_segmento, get_admin_dashboard_metrics.
 */
import { describe, it, expect, beforeAll } from "vitest";
import { randomUUID } from "node:crypto";
import { createTenantFixture } from "./_fixture";
import { admin } from "./_client";

describe("RPC cross-tenant IDOR", () => {
  let A: Awaited<ReturnType<typeof createTenantFixture>>;
  let B: Awaited<ReturnType<typeof createTenantFixture>>;

  beforeAll(async () => {
    A = await createTenantFixture();
    B = await createTenantFixture();
  });

  it("preview_segmento: user do A não pode ler tenant B", async () => {
    const { error } = await A.client.rpc("preview_segmento" as any, {
      _tenant_id: B.tenantId,
      _regras: { match: "all", conditions: [] },
    });
    expect(error).not.toBeNull();
    expect((error?.message || "") + (error?.code || "")).toMatch(/acesso negado|42501/);
  });

  it("preview_segmento: user do A no próprio tenant funciona", async () => {
    const { data, error } = await A.client.rpc("preview_segmento" as any, {
      _tenant_id: A.tenantId,
      _regras: { match: "all", conditions: [] },
    });
    expect(error).toBeNull();
    expect(data).toHaveProperty("count");
  });

  it("listar_clientes_segmento: user do A não pode ler tenant B", async () => {
    const segId = randomUUID();
    await admin.from("segmentos").insert({
      id: segId,
      tenant_id: B.tenantId,
      nome: "Seg B",
      regras: { match: "all", conditions: [] },
    });
    const { error } = await A.client.rpc("listar_clientes_segmento" as any, {
      _tenant_id: B.tenantId,
      _segmento_id: segId,
    });
    expect(error).not.toBeNull();
    expect((error?.message || "") + (error?.code || "")).toMatch(/acesso negado|42501/);
  });

  it("listar_clientes_segmento: user do A no próprio tenant funciona", async () => {
    const segId = randomUUID();
    await admin.from("segmentos").insert({
      id: segId,
      tenant_id: A.tenantId,
      nome: "Seg A",
      regras: { match: "all", conditions: [] },
    });
    const { error } = await A.client.rpc("listar_clientes_segmento" as any, {
      _tenant_id: A.tenantId,
      _segmento_id: segId,
    });
    expect(error).toBeNull();
  });

  it("get_admin_dashboard_metrics: usuário comum recebe acesso negado", async () => {
    const { error } = await A.client.rpc("get_admin_dashboard_metrics" as any);
    expect(error).not.toBeNull();
    expect((error?.message || "") + (error?.code || "")).toMatch(/acesso negado|42501/);
  });

  it("get_admin_dashboard_metrics: platform_admin consegue chamar", async () => {
    await admin.from("platform_admins").insert({ user_id: A.ownerId });
    try {
      const { data, error } = await A.client.rpc("get_admin_dashboard_metrics" as any);
      expect(error).toBeNull();
      expect(data).toHaveProperty("mrr_total");
    } finally {
      await admin.from("platform_admins").delete().eq("user_id", A.ownerId);
    }
  });
});
