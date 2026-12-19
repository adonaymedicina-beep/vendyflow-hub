/**
 * Crediário — multa e juros por atraso.
 *
 * Regras: multa 2% + juros 1% ao mês pro rata dos dias de atraso.
 *  - Parcela em dia: cobra valor de face, sem acréscimo.
 *  - Parcela vencida há N dias: cobra face + 2% + 1%a.m.×(N/30).
 */
import { describe, it, expect } from "vitest";
import { createTenantFixture, createCliente } from "./_fixture";
import { admin } from "./_client";

async function criarParcela(
  tenantId: string,
  clienteId: string,
  valorCents: number,
  vencimento: Date,
): Promise<string> {
  const { data, error } = await admin
    .from("crediario_parcelas")
    .insert({
      tenant_id: tenantId,
      cliente_id: clienteId,
      numero_parcela: 1,
      valor: valorCents,
      data_vencimento: vencimento.toISOString().slice(0, 10),
      status: "pendente",
    })
    .select("id")
    .single();
  if (error) throw error;
  return data!.id as string;
}

describe("baixar_parcela_crediario — multa e juros por atraso", () => {
  it("parcela em dia cobra apenas o valor de face", async () => {
    const fx = await createTenantFixture();
    const cliente = await createCliente(fx.tenantId, { limiteCreditoCentavos: 100000 });
    // Vence daqui a 5 dias.
    const venc = new Date();
    venc.setDate(venc.getDate() + 5);
    const parcelaId = await criarParcela(fx.tenantId, cliente, 10000, venc);

    const { data, error } = await fx.client.rpc(
      "baixar_parcela_crediario" as never,
      {
        _parcela_id: parcelaId,
        _forma: "pix",
      } as never,
    );
    expect(error).toBeNull();
    const r = data as any;
    expect(r.valor_face).toBe(10000);
    expect(r.dias_atraso).toBe(0);
    expect(r.acrescimo).toBe(0);
    expect(r.valor).toBe(10000);

    const { data: linha } = await admin
      .from("crediario_parcelas")
      .select("valor_multa, valor_juros, valor_pago, dias_atraso")
      .eq("id", parcelaId)
      .single();
    expect(Number(linha!.valor_multa)).toBe(0);
    expect(Number(linha!.valor_juros)).toBe(0);
    expect(Number(linha!.valor_pago)).toBe(10000);
    expect(linha!.dias_atraso).toBe(0);
  });

  it("parcela vencida há 60 dias cobra face + 2% + 1%a.m.×(60/30)", async () => {
    const fx = await createTenantFixture();
    const cliente = await createCliente(fx.tenantId, { limiteCreditoCentavos: 100000 });
    const venc = new Date();
    venc.setDate(venc.getDate() - 60);
    const parcelaId = await criarParcela(fx.tenantId, cliente, 10000, venc);

    const { data, error } = await fx.client.rpc(
      "baixar_parcela_crediario" as never,
      {
        _parcela_id: parcelaId,
        _forma: "pix",
      } as never,
    );
    expect(error).toBeNull();
    const r = data as any;
    // Multa 2% de 10000 = 200; juros 1% * 60/30 = 2% de 10000 = 200; total = 10400.
    expect(r.dias_atraso).toBe(60);
    expect(r.valor_multa).toBe(200);
    expect(r.valor_juros).toBe(200);
    expect(r.acrescimo).toBe(400);
    expect(r.valor).toBe(10400);

    // Auditoria persistida.
    const { data: linha } = await admin
      .from("crediario_parcelas")
      .select(
        "valor_multa, valor_juros, valor_pago, dias_atraso, multa_pct_aplicada, juros_mensal_pct_aplicado",
      )
      .eq("id", parcelaId)
      .single();
    expect(Number(linha!.valor_multa)).toBe(200);
    expect(Number(linha!.valor_juros)).toBe(200);
    expect(Number(linha!.valor_pago)).toBe(10400);
    expect(linha!.dias_atraso).toBe(60);
    expect(Number(linha!.multa_pct_aplicada)).toBe(2);
    expect(Number(linha!.juros_mensal_pct_aplicado)).toBe(1);

    // Receita registrada bate com o valor cobrado (com acréscimo).
    const { data: lanc } = await admin
      .from("lancamentos_financeiros")
      .select("valor")
      .eq("tenant_id", fx.tenantId)
      .eq("categoria", "Crediário");
    expect((lanc ?? []).reduce((s, l: { valor: number }) => s + Number(l.valor), 0)).toBe(10400);
  });

  it("respeita configuracoes_crediario do tenant (multa 5%, juros 3%a.m.)", async () => {
    const fx = await createTenantFixture();
    const cliente = await createCliente(fx.tenantId, { limiteCreditoCentavos: 100000 });
    await admin.from("configuracoes_crediario").insert({
      tenant_id: fx.tenantId,
      multa_pct: 5,
      juros_mensal_pct: 3,
    });
    const venc = new Date();
    venc.setDate(venc.getDate() - 30);
    const parcelaId = await criarParcela(fx.tenantId, cliente, 10000, venc);

    const { data, error } = await fx.client.rpc(
      "baixar_parcela_crediario" as never,
      {
        _parcela_id: parcelaId,
        _forma: "pix",
      } as never,
    );
    expect(error).toBeNull();
    const r = data as any;
    // Multa 5% = 500; juros 3% * 30/30 = 3% = 300; total = 10800.
    expect(r.valor_multa).toBe(500);
    expect(r.valor_juros).toBe(300);
    expect(r.valor).toBe(10800);
  });
});
