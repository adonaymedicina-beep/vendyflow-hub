/**
 * VENDY360 — Helpers de exportação (CSV, Excel, PDF, XML).
 * Import dinâmico das libs pesadas para não pesar o bundle inicial.
 */

import { toast } from "sonner";

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Baixa um XML remoto forçando o filename correto. */
export async function downloadXml(url: string, filename: string): Promise<void> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Falha ao baixar XML (${res.status})`);
  const blob = await res.blob();
  saveBlob(new Blob([blob], { type: "application/xml" }), filename);
}

/** Exporta linhas para CSV (BOM UTF-8 para Excel abrir com acentos). */
export function downloadCsv(rows: (string | number | null | undefined)[][], filename: string) {
  const esc = (v: any) => {
    const s = v == null ? "" : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = rows.map((r) => r.map(esc).join(";")).join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  saveBlob(blob, filename);
}

/** Exporta objetos para .xlsx via lib xlsx (import dinâmico). */
export async function downloadXlsx(
  rows: Record<string, any>[],
  filename: string,
  sheetName = "Dados",
): Promise<void> {
  const XLSX = await import("xlsx");
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  saveBlob(
    new Blob([out], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    filename,
  );
}

/** Gera PDF simples em modo tabela via jspdf + autotable-less (manual). */
export async function downloadPdfTable(
  title: string,
  headers: string[],
  rows: string[][],
  filename: string,
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 32;
  let y = margin;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(title, margin, y);
  y += 20;

  doc.setFontSize(9);
  const colW = (pageW - margin * 2) / headers.length;

  const drawRow = (cells: string[], bold: boolean) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    let maxLines = 1;
    const wrapped = cells.map((c) => {
      const lines = doc.splitTextToSize(String(c ?? ""), colW - 4);
      maxLines = Math.max(maxLines, lines.length);
      return lines;
    });
    const rowH = maxLines * 11 + 4;
    if (y + rowH > pageH - margin) {
      doc.addPage();
      y = margin;
    }
    wrapped.forEach((lines, i) => {
      doc.text(lines, margin + i * colW + 2, y + 10);
    });
    y += rowH;
    doc.setDrawColor(220);
    doc.line(margin, y, pageW - margin, y);
  };

  drawRow(headers, true);
  rows.forEach((r) => drawRow(r, false));

  doc.save(filename);
}

/** Wrapper para chamar uma ação com feedback (toast + loading callback). */
export async function withExportFeedback(
  label: string,
  fn: () => Promise<void>,
  setLoading?: (b: boolean) => void,
) {
  try {
    setLoading?.(true);
    await fn();
    toast.success(`${label} concluído.`);
  } catch (err: any) {
    console.error(`[export] ${label}:`, err);
    toast.error(err?.message || `Falha ao exportar ${label.toLowerCase()}.`);
  } finally {
    setLoading?.(false);
  }
}
