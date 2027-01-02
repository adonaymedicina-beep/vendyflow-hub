import { describe, expect, it } from "vitest";
import {
  FOLHAS,
  calcGrade,
  escalaEtiqueta,
  margemAdesiva,
  folhaDaCategoria,
  fraseInicial,
  FRASE_LUPINK,
  logoPrecisaAssinar,
  parseTamanho,
  perfilEtiqueta,
  precoSemSimbolo,
} from "./etiqueta-layout";

const folha = (k: string) => FOLHAS.find((f) => f.key === k)!;

describe("calcGrade (margem 3 mm, espaço 1 mm)", () => {
  it("40×60 em A4 = 5×4 = 20", () => {
    expect(calcGrade(folha("A4"), 40, 60)).toEqual({ cols: 5, rows: 4, porFolha: 20 });
  });
  it("40×60 em A5 = 3×3 = 9", () => {
    expect(calcGrade(folha("A5"), 40, 60)).toEqual({ cols: 3, rows: 3, porFolha: 9 });
  });
  it("40×60 em Carta = 5×4 = 20", () => {
    expect(calcGrade(folha("Carta"), 40, 60)).toEqual({ cols: 5, rows: 4, porFolha: 20 });
  });
  it("etiqueta maior que a folha ainda cabe 1", () => {
    expect(calcGrade(folha("A5"), 300, 300).porFolha).toBe(1);
  });
  it("rolo = uma por vez", () => {
    expect(calcGrade(folha("Rolo"), 40, 60).porFolha).toBe(1);
  });
});

describe("perfil e escala", () => {
  it("escolhe o perfil certo por tamanho", () => {
    expect(perfilEtiqueta(40, 60)).toBe("vertical");
    expect(perfilEtiqueta(60, 40)).toBe("horizontal");
    expect(perfilEtiqueta(50, 30)).toBe("horizontal");
    expect(perfilEtiqueta(100, 50)).toBe("horizontal");
    expect(perfilEtiqueta(33, 22)).toBe("mini");
    expect(perfilEtiqueta(31, 17)).toBe("adesiva");
  });
  it("folha adesiva 9022: 6×16 = 96, margens medidas (5 mm lado, 14 mm topo)", () => {
    const f = folha("Adesiva");
    expect(calcGrade(f, 31, 17)).toEqual({ cols: 6, rows: 16, porFolha: 96 });
    expect(margemAdesiva(f)).toEqual({ left: 5, top: 14 });
    expect(escalaEtiqueta(31, 17)).toBe(1);
  });
  it("40×60 tem escala 1", () => {
    expect(escalaEtiqueta(40, 60)).toBe(1);
  });
  it("parseTamanho lê o texto do seletor", () => {
    expect(parseTamanho("100×50 mm")).toEqual({ w: 100, h: 50 });
  });
});

describe("frase, preço e logo", () => {
  it("Lupink começa com a frase padrão; outras lojas sem frase", () => {
    expect(fraseInicial("LUPINK", {})).toBe(FRASE_LUPINK);
    expect(fraseInicial("Boutique X", {})).toBe("");
  });
  it("frase salva vale, mesmo vazia", () => {
    expect(fraseInicial("LUPINK", { etiqueta_frase: "Minha frase" })).toBe("Minha frase");
    expect(fraseInicial("LUPINK", { etiqueta_frase: "" })).toBe("");
  });
  it("preço em centavos vira 109,90", () => {
    expect(precoSemSimbolo(10990)).toBe("109,90");
    expect(precoSemSimbolo(null)).toBe("0,00");
  });
  it("logo do storage precisa de URL assinada", () => {
    expect(logoPrecisaAssinar("logos/abc/logo-1.png")).toBe(true);
    expect(logoPrecisaAssinar("https://x/y.png")).toBe(false);
    expect(logoPrecisaAssinar(null)).toBe(false);
  });
});

describe("folhaDaCategoria", () => {
  it("cosméticos saem na adesiva por padrão", () => {
    expect(folhaDaCategoria("c1", "COSMETICO", {})).toBe("Adesiva");
    expect(folhaDaCategoria("c1", "Cosméticos", null)).toBe("Adesiva");
    expect(folhaDaCategoria("c2", "Blusa", {})).toBeNull();
  });
  it("a escolha da loja vale mais que o padrão", () => {
    expect(folhaDaCategoria("c1", "COSMETICO", { c1: "A4" })).toBe("A4");
    expect(folhaDaCategoria("c2", "Blusa", { c2: "Adesiva" })).toBe("Adesiva");
    expect(folhaDaCategoria("c2", "Blusa", { c2: "inexistente" })).toBeNull();
  });
});
