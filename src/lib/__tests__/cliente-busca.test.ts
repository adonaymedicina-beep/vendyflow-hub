import { describe, expect, it } from "vitest";
import { limparTermo, montarFiltroBusca } from "@/lib/cliente-busca";

describe("busca de cliente", () => {
  it("ignora texto curto", () => {
    expect(montarFiltroBusca("")).toBeNull();
    expect(montarFiltroBusca(" a ")).toBeNull();
  });
  it("procura nome e e-mail", () => {
    const f = montarFiltroBusca("camila")!;
    expect(f).toContain("nome.ilike.%camila%");
    expect(f).toContain("email.ilike.%camila%");
    expect(f).not.toContain("whatsapp");
  });
  it("várias palavras do nome em qualquer ordem", () => {
    expect(montarFiltroBusca("silva maria")).toContain(
      "and(nome.ilike.%silva%,nome.ilike.%maria%)",
    );
  });
  it("telefone com máscara vira só dígitos", () => {
    const f = montarFiltroBusca("(11) 99999-0000")!;
    expect(f).toContain("whatsapp.ilike.%11999990000%");
    expect(f).toContain("documento.ilike.%11999990000%");
  });
  it("CPF com pontos procura também no formato digitado", () => {
    expect(montarFiltroBusca("123.456.789-00")).toContain("documento.ilike.%123.456.789-00%");
  });
  it("remove caracteres que quebram o filtro", () => {
    expect(limparTermo("a,b)c(d%e*f")).toBe("a b c d e f");
    expect(montarFiltroBusca("ana,or(id.eq.1)")).not.toMatch(/,or\(/);
  });
});
