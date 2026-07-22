/**
 * Regressão: fechar_caixa deve registrar a conciliação.
 *
 * Bug: o UPDATE direto em caixa_sessoes só marcava status='fechado',
 * deixando saldo_final / saldo_declarado / diferenca em NULL.
 */
import { describe, it, expect } from "vitest";
import { createTenantFixture } from "./_fixture";
import { admin } from "./_client";

describe("fechar_caixa — registra conciliação", () => {
  it("calcula saldo esperado com entradas/saídas e persiste a diferença", async () => {
    const fx = await createTenantFixture();

    // saldo_inicial = 0. Vamos abrir com 100,00 via update direto (fixture usa 0).
    await admin
      .from("caixa_sessoes")
      .update({ saldo_inicial: 10000 })
      .eq("id", fx.sessaoCaixaId);

    // suprimento +50,00 e sangria -20,00
    await admin.from("caixa_movimentacoes").insert([
      {
        tenant_id: fx.tenantId,
        loja_id: fx.lojaId,
        sessao_id: fx.sessaoCaixaId,
        tipo: "suprimento",
        valor: 5000,
        descricao: "test",
      },
      {
        tenant_id: fx.tenantId,
        loja_id: fx.lojaId,
        sessao_id: fx.sessaoCaixaId,
        tipo: "sangria",
        valor: 2000,
        descricao: "test",
      },
    ]);

    // esperado = 10000 + 5000 - 2000 = 13000. Contamos 12500 (falta 500).
    const { data, error } = await fx.client.rpc("fechar_caixa" as never, {
      _sessao_id: fx.sessaoCaixaId,
      _valor_declarado: 12500,
    });
    expect(error).toBeNull();
    expect((data as { saldo_esperado: number }).saldo_esperado).toBe(13000);
    expect((data as { diferenca: number }).diferenca).toBe(-500);

    const { data: sessao } = await admin
      .from("caixa_sessoes")
      .select("status, saldo_final, saldo_declarado, diferenca, fechado_em")
      .eq("id", fx.sessaoCaixaId)
      .single();
    expect(sessao!.status).toBe("fechado");
    expect(sessao!.saldo_final).toBe(13000);
    expect(sessao!.saldo_declarado).toBe(12500);
    expect(sessao!.diferenca).toBe(-500);
    expect(sessao!.fechado_em).not.toBeNull();

    // Segunda tentativa deve falhar.
    const { error: err2 } = await fx.client.rpc("fechar_caixa" as never, {
      _sessao_id: fx.sessaoCaixaId,
      _valor_declarado: 13000,
    });
    expect(err2).not.toBeNull();
  });
});
