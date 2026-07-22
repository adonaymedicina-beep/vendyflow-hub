/**
 * Regressão: bater_ponto / bater_ponto_terminal devem usar timezone
 * America/Sao_Paulo.
 *
 * Bug: CURRENT_DATE/CURRENT_TIME retornam UTC. Uma batida às 22:00 BRT
 * (= 01:00 UTC do dia seguinte) era gravada no dia seguinte, quebrando a folha.
 *
 * Como não dá para "fixar now()" a partir do cliente, o teste assegura que a
 * data gravada é a data corrente em BRT (America/Sao_Paulo). Antes do fix,
 * durante a janela 00:00–02:59 UTC (21:00–23:59 BRT do dia anterior) a
 * assertiva falhava porque a função gravava a data UTC.
 */
import { describe, it, expect } from "vitest";
import { randomUUID } from "node:crypto";
import { createTenantFixture } from "./_fixture";
import { admin } from "./_client";

function brtToday(): string {
  // America/Sao_Paulo = UTC-3 fixo (sem DST desde 2019).
  const now = new Date();
  const brt = new Date(now.getTime() - 3 * 3600 * 1000);
  return brt.toISOString().slice(0, 10);
}

describe("bater_ponto — timezone America/Sao_Paulo", () => {
  it("grava a data do dia corrente em BRT (não UTC)", async () => {
    const fx = await createTenantFixture();

    const funcId = randomUUID();
    const { error: fErr } = await admin.from("funcionarios").insert({
      id: funcId,
      tenant_id: fx.tenantId,
      nome: "Func Teste",
      cargo: "vendedor",
      salario_base: 200000,
      tipo_contrato: "clt",
      status: "ativo",
      data_admissao: brtToday(),
    });
    if (fErr) throw fErr;

    const { data, error } = await admin.rpc("bater_ponto", {
      _tenant_id: fx.tenantId,
      _funcionario_id: funcId,
      _loja_id: fx.lojaId,
    });
    expect(error).toBeNull();
    expect((data as { slot: string }).slot).toBe("entrada1");

    const { data: reg, error: rErr } = await admin
      .from("registros_ponto")
      .select("data")
      .eq("funcionario_id", funcId)
      .single();
    expect(rErr).toBeNull();
    expect(reg!.data).toBe(brtToday());
  });
});
