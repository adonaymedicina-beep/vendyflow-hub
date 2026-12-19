import { describe, expect, it } from "vitest";
import { crc16, gerarPixCopiaECola } from "./pix";

describe("pix", () => {
  it("crc16 conhecido (CCITT-FALSE)", () => {
    expect(crc16("123456789")).toBe("29B1");
  });
  it("gera payload válido com valor e CRC correto", () => {
    const code = gerarPixCopiaECola({
      chave: "loja@exemplo.com",
      nome: "Lupink Moda",
      cidade: "São Luís",
      valorCentavos: 12990,
      txid: "VENDA1",
    });
    expect(code.startsWith("000201")).toBe(true);
    expect(code).toContain("5406129.90");
    expect(code).toContain("br.gov.bcb.pix");
    expect(code.slice(-4)).toBe(crc16(code.slice(0, -4)));
  });
  it("sem valor não inclui o campo 54", () => {
    const code = gerarPixCopiaECola({ chave: "11999999999", nome: "X", cidade: "Y" });
    expect(code).not.toContain("5404");
  });
});
