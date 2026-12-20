import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

function walk(dir: string, out: string[] = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (p.endsWith(".tsx")) out.push(p);
  }
  return out;
}
const arquivos = [...walk("src/routes/app"), ...walk("src/components")];
const ler = (p: string) => readFileSync(p, "utf8");

describe("Auditoria estática de interface", () => {
  it("PageHeader mostra só título e ações (nenhum subtítulo 'sub=')", () => {
    const ruins: string[] = [];
    for (const f of arquivos) {
      const s = ler(f);
      for (const m of s.matchAll(/<PageHeader\b[^>]*?>/gs)) {
        if (/\ssub=/.test(m[0])) ruins.push(f);
      }
    }
    expect(ruins).toEqual([]);
  });

  it("não há botões com onClick vazio nem links href='#'", () => {
    const ruins: string[] = [];
    for (const f of arquivos) {
      const s = ler(f);
      if (/onClick=\{\(\)\s*=>\s*\{\s*\}\}/.test(s) || /href="#"/.test(s)) ruins.push(f);
    }
    expect(ruins).toEqual([]);
  });

  it("não há botão 'em breve' desabilitado (ação falsa)", () => {
    const ruins: string[] = [];
    for (const f of arquivos) {
      if (/title="[^"]*em breve[^"]*"/i.test(ler(f))) ruins.push(f);
    }
    expect(ruins).toEqual([]);
  });
});

describe("Migrações de regras de negócio", () => {
  it("transferir_estoque valida quantidade, lojas distintas e estoque disponível", () => {
    const sql = readFileSync(
      "supabase/migrations/20261220280000_transferir_estoque_validacoes.sql",
      "utf8",
    );
    expect(sql).toMatch(/_quantidade <= 0/);
    expect(sql).toMatch(/_origem_loja_id = _destino_loja_id/);
    expect(sql).toMatch(/Estoque insuficiente para transferir/);
  });
});
