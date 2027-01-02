/**
 * Transforma as páginas de etiquetas (elementos com data-pdf-pagina, tamanho em mm)
 * em um PDF com o tamanho exato do papel. Funciona no celular, onde window.print() não serve.
 *
 * O desenho vem do próprio navegador (html-to-image), que fica igual ao que se vê na tela.
 * Se esse método sair em branco (alguns Safari), usa o html2canvas como reserva.
 */

const ESCALA = 2.5; // ~240 dpi, leve o bastante para o iPhone: barras nítidas

/** true se o desenho tem tinta (barras, textos). Página toda branca = deu errado. */
function temTinta(c: HTMLCanvasElement): boolean {
  const ctx = c.getContext("2d");
  if (!ctx || c.width === 0 || c.height === 0) return false;
  const passo = Math.max(1, Math.floor(c.width / 200));
  const linha = Math.max(1, Math.floor(c.height / 200));
  for (let y = 0; y < c.height; y += linha) {
    const dados = ctx.getImageData(0, y, c.width, 1).data;
    for (let x = 0; x < c.width; x += passo) {
      if (dados[x * 4 + 3] > 0 && dados[x * 4] < 200) return true;
    }
  }
  return false;
}

async function desenhar(el: HTMLElement): Promise<HTMLCanvasElement> {
  try {
    const { toCanvas } = await import("html-to-image");
    const opcoes = {
      pixelRatio: ESCALA,
      backgroundColor: "#ffffff",
      cacheBust: false,
      skipFonts: true,
    };
    // Safari só carrega imagens e fontes na 2ª passada: a 1ª é descartada
    await toCanvas(el, opcoes).catch(() => null);
    const c = await toCanvas(el, opcoes);
    if (temTinta(c)) return c;
  } catch {
    /* cai para a reserva */
  }
  const { default: html2canvas } = await import("html2canvas");
  return html2canvas(el, {
    scale: ESCALA,
    backgroundColor: "#ffffff",
    useCORS: true,
    logging: false,
  });
}

export async function paginasParaPdf(raiz: HTMLElement): Promise<Blob> {
  const paginas = Array.from(raiz.querySelectorAll<HTMLElement>("[data-pdf-pagina]"));
  if (paginas.length === 0) throw new Error("Nenhuma página para gerar");
  const { jsPDF } = await import("jspdf");
  let doc: InstanceType<typeof jsPDF> | null = null;
  for (const el of paginas) {
    const w = Number(el.dataset.w);
    const h = Number(el.dataset.h);
    const canvas = await desenhar(el);
    const orient = w > h ? "l" : "p";
    if (!doc) doc = new jsPDF({ unit: "mm", format: [w, h], orientation: orient });
    else doc.addPage([w, h], orient);
    // JPEG em alta qualidade: PDF leve o bastante para abrir no celular
    doc.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, w, h);
    canvas.width = canvas.height = 0; // libera memória (iPhone)
  }
  return doc!.output("blob");
}
