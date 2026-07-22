/**
 * Regressão IDOR (C-06): bater_ponto exige que o caller pertença ao tenant
 * e que o funcionário seja daquele tenant.
 *
 * Bug: qualquer usuário autenticado podia registrar ponto de qualquer
 * funcionário de qualquer tenant.
 */
import { describe, it, expect } from "vitest";
import { randomUUID } from "node:crypto";
import { createTenantFixture } from "./_fixture";
import { admin } from "./_client";

function brtToday(): string {
  const now = new Date();
  const brt = new Date(now.getTime() - 3 * 3600 * 1000);
  return brt.toISOString().slice(0, 10);
}

async function criarFuncionario(tenantId: string): Promise<string> {
  const id = randomUUID();
  const { error } = await admin.from("funcionarios").insert({
    id,
    tenant_id: tenantId,
    nome: "Func " + id.slice(0, 6),
    cargo: "vendedor",
    salario_base: 200000,
    tipo_contrato: "clt",
    status: "ativo",
    data_admissao: brtToday(),
  });
  if (error) throw error;
  return id;
}

describe("bater_ponto — bloqueia cross-tenant", () => {
  it("usuário do tenant A NÃO consegue bater ponto de funcionário do tenant B", async () => {
    const fxA = await createTenantFixture();
    const fxB = await createTenantFixture();
    const funcB = await criarFuncionario(fxB.tenantId);

    // Cliente autenticado como owner do tenant A tenta bater ponto no tenant B.
    const { error } = await fxA.client.rpc("bater_ponto", {
      _tenant_id: fxB.tenantId,
      _funcionario_id: funcB,
      _loja_id: fxB.lojaId,
    });
    expect(error).not.toBeNull();
    // assert_tenant_member falha antes mesmo do check de funcionário.
    expect(String(error?.message)).toMatch(/tenant|permiss|access|denied/i);
  });

  it("usuário do tenant A NÃO consegue bater ponto de funcionário estranho passando seu próprio tenant", async () => {
    const fxA = await createTenantFixture();
    const fxB = await createTenantFixture();
    const funcB = await criarFuncionario(fxB.tenantId);

    const { error } = await fxA.client.rpc("bater_ponto", {
      _tenant_id: fxA.tenantId,
      _funcionario_id: funcB,
      _loja_id: fxA.lojaId,
    });
    expect(error).not.toBeNull();
    expect(String(error?.message)).toMatch(/Funcionário não pertence/i);
  });

  it("usuário bate ponto de funcionário do próprio tenant normalmente", async () => {
    const fx = await createTenantFixture();
    const func = await criarFuncionario(fx.tenantId);

    const { data, error } = await fx.client.rpc("bater_ponto", {
      _tenant_id: fx.tenantId,
      _funcionario_id: func,
      _loja_id: fx.lojaId,
    });
    expect(error).toBeNull();
    expect((data as { slot: string }).slot).toBe("entrada1");
  });
});
