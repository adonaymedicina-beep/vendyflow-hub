import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { normalizarClienteImportado, parseDataNascimento } from "./clientes.ts";

Deno.test("parseDataNascimento aceita formato brasileiro", () => {
  assertEquals(parseDataNascimento("07/01/2008"), "2008-01-07");
});

Deno.test("parseDataNascimento corrige anos de 5 dígitos gerados por CSV", () => {
  assertEquals(parseDataNascimento("19685-08-19"), "1985-08-19");
  assertEquals(parseDataNascimento("20004-12-13"), "2004-12-13");
});

Deno.test("normalizarClienteImportado limpa telefone e preserva campos válidos", () => {
  const result = normalizarClienteImportado({
    nome: "  Maria   Silva  ",
    whatsapp: "(98) 99124-0749",
    data_nascimento: "19/08/1985",
  });

  assertEquals(result, {
    ok: true,
    data: {
      nome: "Maria Silva",
      documento: null,
      email: null,
      whatsapp: "98991240749",
      data_nascimento: "1985-08-19",
    },
  });
});