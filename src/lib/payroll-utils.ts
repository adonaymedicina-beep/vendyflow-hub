/**
 * VENDY360-DOC — Utilitários de Folha
 * Arquivo: src/lib/payroll-utils.ts
 *
 * Cálculos de holerite, INSS, FGTS, IRRF.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

/**
 * Cálculos simplificados de INSS e IRRF (Tabelas 2024)
 * IMPORTANTE: Estes valores são estimativas e devem ser conferidos por um contador.
 */

export const calculateINSS = (salarioBruto: number): number => {
  // Tabela INSS 2024
  // Até 1.412,00 -> 7,5%
  // De 1.412,01 até 2.666,68 -> 9%
  // De 2.666,69 até 4.000,03 -> 12%
  // De 4.000,04 até 7.786,02 -> 14%
  
  const s = salarioBruto / 100;
  let inss = 0;

  if (s <= 1412) {
    inss = s * 0.075;
  } else if (s <= 2666.68) {
    inss = (1412 * 0.075) + (s - 1412) * 0.09;
  } else if (s <= 4000.03) {
    inss = (1412 * 0.075) + (2666.68 - 1412) * 0.09 + (s - 2666.68) * 0.12;
  } else if (s <= 7786.02) {
    inss = (1412 * 0.075) + (2666.68 - 1412) * 0.09 + (4000.03 - 2666.68) * 0.12 + (s - 4000.03) * 0.14;
  } else {
    inss = 908.85; // Teto
  }

  return Math.round(inss * 100);
};

export const calculateIRRF = (salarioBruto: number, inssValor: number, dependentes: number = 0): number => {
  // Tabela IRRF 2024
  // Base = Bruto - INSS - (Dependentes * 189,59)
  const base = (salarioBruto - inssValor) / 100 - (dependentes * 189.59);
  let irrf = 0;

  if (base <= 2259.20) {
    irrf = 0;
  } else if (base <= 2826.65) {
    irrf = (base * 0.075) - 169.44;
  } else if (base <= 3751.05) {
    irrf = (base * 0.15) - 381.44;
  } else if (base <= 4664.68) {
    irrf = (base * 0.225) - 662.77;
  } else {
    irrf = (base * 0.275) - 896;
  }

  return Math.round(Math.max(0, irrf) * 100);
};

export const calculateFGTS = (salarioBruto: number): number => {
  return Math.round(salarioBruto * 0.08);
};
