import { afterEach, describe, expect, it } from "vitest";
import { calcularCustoBrl, getModeloAssistente, getModeloCliente } from "../claude.server";

describe("claude.server", () => {
  afterEach(() => {
    delete process.env.USD_BRL;
    delete process.env.LUBOT_MODEL_CLIENTE;
    delete process.env.LUBOT_MODEL_ASSISTENTE;
  });

  it("calcula o custo do Haiku 5.5 em reais (US$ 0,10 entrada / US$ 0,50 saída por 1M)", () => {
    process.env.USD_BRL = "5";
    // 1M entrada + 1M saída = US$ 0,60 → R$ 3,00
    expect(calcularCustoBrl("claude-haiku-5-5", 1_000_000, 1_000_000)).toBeCloseTo(3, 6);
  });

  it("calcula o custo do Sonnet 5.5 (US$ 2 / US$ 10 por 1M)", () => {
    process.env.USD_BRL = "5";
    expect(calcularCustoBrl("claude-sonnet-5-5", 1_000_000, 1_000_000)).toBeCloseTo(60, 6);
  });

  it("modelo desconhecido usa o preço do Sonnet (conservador)", () => {
    process.env.USD_BRL = "5";
    expect(calcularCustoBrl("modelo-novo", 1_000_000, 0)).toBeCloseTo(10, 6);
  });

  it("cotação inválida cai no padrão 5,20", () => {
    process.env.USD_BRL = "abc";
    expect(calcularCustoBrl("claude-sonnet-5-5", 1_000_000, 0)).toBeCloseTo(10.4, 6);
  });

  it("modelos padrão e override por variável de ambiente", () => {
    expect(getModeloCliente()).toBe("claude-haiku-5-5");
    expect(getModeloAssistente()).toBe("claude-sonnet-5-5");
    process.env.LUBOT_MODEL_CLIENTE = "claude-sonnet-5-5";
    expect(getModeloCliente()).toBe("claude-sonnet-5-5");
  });
});
