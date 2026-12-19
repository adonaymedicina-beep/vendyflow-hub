/**
 * VENDY360-DOC — Comprovante de Venda
 * Arquivo: src/components/app/pos/Receipt.tsx
 *
 * Layout minimalista preto e branco, fonte Inter, otimizado para impressão 80mm.
 */

import React, { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { toast } from "sonner";
import { NfceBadge } from "@/components/fiscal/NfceBadge";

const brl = (cents: number) =>
  `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

const formatNumero = (n: string | number | null | undefined) => {
  if (!n) return "00000000";
  const s = String(n).replace(/\D/g, "");
  if (!s) return String(n).padStart(8, "0");
  return s.padStart(8, "0");
};

const formatEndereco = (e: any): string => {
  if (!e) return "";
  if (typeof e === "string") return e;
  return [e.logradouro, e.numero, e.bairro, e.cidade, e.uf].filter(Boolean).join(", ");
};

// Desconto do item em centavos (PDV: percent/reais; histórico: desconto_centavos).
const descontoItem = (i: any): number => {
  if (i.desconto_centavos != null) return Number(i.desconto_centavos) || 0;
  const bruto = (i.preco_unitario || 0) * (i.quantidade || 0);
  if (!i.desconto_valor) return 0;
  return i.desconto_tipo === "percent"
    ? Math.floor((bruto * i.desconto_valor) / 100)
    : Math.round(i.desconto_valor * 100);
};

const formatDoc = (d?: string | null) => {
  const n = (d ?? "").replace(/\D/g, "");
  if (n.length === 11) return n.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  if (n.length === 14) return n.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
  return d ?? "";
};

const pagamentoLabel: Record<string, string> = {
  pix: "PIX",
  dinheiro: "Dinheiro",
  cash: "Dinheiro",
  credito: "Cartão de crédito",
  credit_card: "Cartão de crédito",
  debito: "Cartão de débito",
  debit_card: "Cartão de débito",
  credito_loja: "Crédito da loja",
  saldo_troca: "Saldo de troca",
};

interface ReceiptProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  venda: {
    id?: string | null;
    numero?: string | null;
    cart: any[];
    pagamentos: any[];
    vendedores: any[];
    cliente: any | null;
    total: number;
    subtotal?: number;
    desconto?: number;
    pdvName?: string;
    troco?: number;
    data?: string | Date | null;
    observacao?: string | null;
    cupom?: { codigo?: string | null; nome?: string | null } | null;
  };
}

export const Receipt: React.FC<ReceiptProps> = ({ open, onOpenChange, venda }) => {
  const { tenantId } = useTenant();
  const [loja, setLoja] = useState<any>(null);
  const [tenant, setTenant] = useState<any>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!tenantId || !open) return;
    supabase
      .from("lojas")
      .select("nome, endereco, telefone_contato")
      .eq("tenant_id", tenantId)
      .eq("is_principal", true)
      .maybeSingle()
      .then(({ data }) => setLoja(data));
    supabase
      .from("tenants")
      .select("store_name, address, whatsapp_phone, document")
      .eq("id", tenantId)
      .maybeSingle()
      .then(({ data }) => setTenant(data));
  }, [tenantId, open]);

  const subtotal =
    venda.subtotal ?? venda.cart.reduce((acc, i) => acc + i.preco_unitario * i.quantidade, 0);
  const desconto = venda.desconto ?? Math.max(0, subtotal - venda.total);

  const nomeLoja = (loja?.nome ?? tenant?.store_name ?? "Minha Loja").toUpperCase();
  const endereco = formatEndereco(loja?.endereco ?? tenant?.address);
  const telefone = loja?.telefone_contato ?? tenant?.whatsapp_phone ?? "";
  const documento = tenant?.document ?? "";

  const dataFmt = (venda.data ? new Date(venda.data) : new Date()).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const vendedorNome =
    (venda.vendedores ?? [])
      .map((v: any) =>
        v?.nome
          ? v.percentual && v.percentual < 100
            ? `${v.nome} (${v.percentual}%)`
            : v.nome
          : "",
      )
      .filter(Boolean)
      .join(", ") || null;
  const clienteNome = venda.cliente?.nome ?? null;
  const numero = formatNumero(venda.numero);

  const pagamentos = venda.pagamentos?.length
    ? venda.pagamentos
    : [{ forma_pagamento: "dinheiro" }];

  const totalPago = pagamentos.reduce(
    (s: number, p: any) => s + Number(p.valor_cents ?? p.valor ?? p.amount ?? 0),
    0,
  );
  const clienteDoc = formatDoc(venda.cliente?.documento ?? venda.cliente?.cpf);
  const clienteTel = venda.cliente?.whatsapp ?? venda.cliente?.telefone ?? "";
  const detalhePagamento = (p: any) => {
    const partes: string[] = [];
    const parc = Number(p.parcelas || 1);
    const valor = Number(p.valor_cents ?? p.valor ?? p.amount ?? 0);
    if (p.forma_pagamento === "credito" && parc > 1)
      partes.push(`${parc}x de ${brl(Math.round(valor / parc))}`);
    else if (p.forma_pagamento === "credito") partes.push("à vista");
    if (p.maquininha_nome) partes.push(p.maquininha_nome);
    if (p.status === "pendente" || p.status === "pending") partes.push("aguardando confirmação");
    return partes.join(" · ");
  };

  const handleImprimir = () => window.print();

  const handlePdf = async () => {
    if (!cardRef.current) return;
    try {
      const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
        import("html2canvas"),
        import("jspdf"),
      ]);
      const canvas = await html2canvas(cardRef.current, { scale: 2, backgroundColor: "#ffffff" });
      const img = canvas.toDataURL("image/png");
      const pdf = new jsPDF({ unit: "mm", format: [80, (canvas.height / canvas.width) * 80] });
      pdf.addImage(img, "PNG", 0, 0, 80, (canvas.height / canvas.width) * 80);
      pdf.save(`comprovante-${numero}.pdf`);
    } catch (e) {
      console.error(e);
      toast.error("Erro ao gerar PDF");
    }
  };

  const handleWhats = () => {
    const tel = (venda.cliente?.whatsapp ?? venda.cliente?.telefone ?? "").replace(/\D/g, "");
    const linhas = [
      `*${nomeLoja}*`,
      `Nº da venda  ${numero}`,
      `Data  ${dataFmt}`,
      "",
      ...(clienteNome ? [`Cliente  ${clienteNome}`] : []),
      ...(vendedorNome ? [`Vendedora  ${vendedorNome}`] : []),
      "",
      ...venda.cart.map(
        (i: any) =>
          `${i.nome ?? i.produto?.nome ?? "Item"}${i.variante_nome && i.variante_nome !== "Padrão" ? ` (${i.variante_nome})` : ""}\n${i.quantidade} × ${brl(
            i.preco_unitario,
          )}  =  ${brl(i.preco_unitario * i.quantidade - descontoItem(i))}`,
      ),
      "",
      ...(desconto > 0 ? [`Subtotal  ${brl(subtotal)}`, `Desconto  − ${brl(desconto)}`] : []),
      `TOTAL  ${brl(venda.total)}`,
      "",
      ...pagamentos.map(
        (p: any) =>
          `${pagamentoLabel[p.forma_pagamento] ?? p.forma_pagamento}  ${brl(
            Number(p.valor_cents ?? p.valor ?? p.amount ?? 0),
          )}${detalhePagamento(p) ? ` (${detalhePagamento(p)})` : ""}`,
      ),
      "",
      "Obrigada pela preferência!",
    ].join("\n");
    const url = `https://wa.me/${tel ? "55" + tel : ""}?text=${encodeURIComponent(linhas)}`;
    window.open(url, "_blank");
  };

  const dash: React.CSSProperties = { borderTop: "1px dashed #bbb" };
  const row: React.CSSProperties = {
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[420px] p-0 bg-transparent border-none shadow-none">
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
          #comprovante-impressao, #comprovante-impressao * {
            font-family: 'Inter', sans-serif !important;
          }
          @media print {
            @page { size: 80mm auto; margin: 0; }
            html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
            body * { visibility: hidden !important; }
            nav, aside, header, footer, button, .sidebar, .navbar, .topbar { display: none !important; }
            #comprovante-impressao, #comprovante-impressao * { visibility: visible !important; }
            #comprovante-impressao {
              position: fixed !important;
              top: 0 !important;
              left: 0 !important;
              width: 80mm !important;
              max-width: 80mm !important;
              margin: 0 !important;
              padding: 4mm !important;
              background: #fff !important;
              color: #000 !important;
              box-shadow: none !important;
              border: none !important;
              border-radius: 0 !important;
              font-family: 'Inter', sans-serif !important;
            }
            #comprovante-impressao .item-row,
            #comprovante-impressao .rec-item,
            #comprovante-impressao .rec-row,
            #comprovante-impressao .rec-footer { page-break-inside: avoid; }
            .no-print { display: none !important; }
          }
        `}</style>

        <div className="max-w-[380px] mx-auto w-full">
          <div
            id="comprovante-impressao"
            ref={cardRef}
            style={{
              background: "#fff",
              color: "#000",
              padding: 20,
              fontSize: 13,
              lineHeight: 1.5,
              borderRadius: 8,
            }}
          >
            {/* HEADER */}
            <div style={{ textAlign: "center" }}>
              <div style={{ fontWeight: 700, fontSize: 14, textTransform: "uppercase" }}>
                {nomeLoja}
              </div>
              {endereco && (
                <div style={{ fontSize: 11, color: "#666", marginTop: 4 }}>{endereco}</div>
              )}
              {telefone && (
                <div style={{ fontSize: 11, color: "#666", marginTop: 2 }}>{telefone}</div>
              )}
              {documento && (
                <div style={{ fontSize: 11, color: "#666", marginTop: 2 }}>
                  CNPJ/CPF: {documento}
                </div>
              )}
            </div>

            <div style={{ ...dash, marginTop: 12, paddingTop: 12 }}>
              <div style={row}>
                <span style={{ color: "#666" }}>Nº da venda</span>
                <span style={{ color: "#000" }}>{numero}</span>
              </div>
              <div style={{ ...row, marginTop: 4 }}>
                <span style={{ color: "#666" }}>Data</span>
                <span style={{ color: "#000" }}>{dataFmt}</span>
              </div>
              {clienteNome && (
                <div style={{ ...row, marginTop: 4 }}>
                  <span style={{ color: "#666" }}>Cliente</span>
                  <span style={{ color: "#000", textAlign: "right" }}>{clienteNome}</span>
                </div>
              )}
              {clienteNome && clienteDoc && (
                <div style={{ ...row, marginTop: 4 }}>
                  <span style={{ color: "#666" }}>CPF/CNPJ</span>
                  <span style={{ color: "#000" }}>{clienteDoc}</span>
                </div>
              )}
              {clienteNome && clienteTel && (
                <div style={{ ...row, marginTop: 4 }}>
                  <span style={{ color: "#666" }}>Telefone</span>
                  <span style={{ color: "#000" }}>{clienteTel}</span>
                </div>
              )}
              {vendedorNome && (
                <div style={{ ...row, marginTop: 4 }}>
                  <span style={{ color: "#666" }}>Vendedora</span>
                  <span style={{ color: "#000", textAlign: "right" }}>{vendedorNome}</span>
                </div>
              )}
            </div>

            {/* ITENS */}
            <div style={{ ...dash, marginTop: 12, paddingTop: 12 }}>
              <div
                style={{
                  fontSize: 10,
                  color: "#888",
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                  marginBottom: 8,
                }}
              >
                Itens
              </div>
              {venda.cart.map((i: any, idx: number) => (
                <div key={idx} className="item-row" style={{ marginBottom: 8 }}>
                  <div style={{ fontWeight: 600, color: "#000" }}>
                    {i.nome ?? i.produto?.nome ?? "Item"}
                  </div>
                  {(i.sku || (i.variante_nome && i.variante_nome !== "Padrão")) && (
                    <div style={{ fontSize: 11, color: "#888" }}>
                      {[
                        i.sku ? `Cód. ${i.sku}` : "",
                        i.variante_nome !== "Padrão" ? i.variante_nome : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  )}
                  <div style={row}>
                    <span style={{ fontSize: 11, color: "#888" }}>
                      {i.quantidade} × {brl(i.preco_unitario)}
                    </span>
                    <span style={{ fontWeight: 600, color: "#000" }}>
                      {brl(i.preco_unitario * i.quantidade)}
                    </span>
                  </div>
                  {descontoItem(i) > 0 && (
                    <div style={{ ...row, fontSize: 11, color: "#888" }}>
                      <span>Desconto no item</span>
                      <span>− {brl(descontoItem(i))}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* TOTAIS */}
            <div style={{ ...dash, marginTop: 12, paddingTop: 12 }}>
              <div style={row}>
                <span style={{ color: "#666" }}>Qtd. de itens</span>
                <span style={{ color: "#000" }}>
                  {venda.cart.reduce((a: number, i: any) => a + Number(i.quantidade || 0), 0)}
                </span>
              </div>
              {venda.cupom?.codigo && (
                <div style={{ ...row, marginTop: 4 }}>
                  <span style={{ color: "#666" }}>Cupom</span>
                  <span style={{ color: "#000" }}>{venda.cupom.codigo}</span>
                </div>
              )}
              {desconto > 0 && (
                <>
                  <div style={{ ...row, marginTop: 4 }}>
                    <span style={{ color: "#666" }}>Subtotal</span>
                    <span style={{ color: "#000" }}>{brl(subtotal)}</span>
                  </div>
                  <div style={{ ...row, marginTop: 4 }}>
                    <span style={{ color: "#666" }}>Desconto</span>
                    <span style={{ color: "#000" }}>− {brl(desconto)}</span>
                  </div>
                </>
              )}
              <div style={{ ...row, marginTop: 8, alignItems: "baseline" }}>
                <span style={{ fontWeight: 700, fontSize: 14, color: "#000" }}>TOTAL</span>
                <span style={{ fontWeight: 700, fontSize: 20, color: "#000" }}>
                  {brl(venda.total)}
                </span>
              </div>
            </div>

            {/* PAGAMENTO */}
            <div style={{ ...dash, marginTop: 12, paddingTop: 12 }}>
              <div
                style={{
                  fontSize: 10,
                  color: "#888",
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                  marginBottom: 8,
                }}
              >
                {pagamentos.length > 1 ? "Pagamentos" : "Pagamento"}
              </div>
              {pagamentos.map((p: any, idx: number) => {
                const valorCents = Number(p.valor_cents ?? p.valor ?? p.amount ?? 0);
                return (
                  <div key={idx} style={{ marginBottom: idx < pagamentos.length - 1 ? 8 : 0 }}>
                    <div style={row}>
                      <span style={{ fontWeight: 600, color: "#000" }}>
                        {pagamentoLabel[p.forma_pagamento] ?? p.forma_pagamento ?? "Pagamento"}
                      </span>
                      {valorCents > 0 && (
                        <span style={{ fontWeight: 600, color: "#000" }}>{brl(valorCents)}</span>
                      )}
                    </div>
                    {detalhePagamento(p) && (
                      <div style={{ fontSize: 11, color: "#888" }}>{detalhePagamento(p)}</div>
                    )}
                  </div>
                );
              })}
              {pagamentos.length > 1 && (
                <div style={{ ...row, marginTop: 8, paddingTop: 8, borderTop: "1px dashed #ddd" }}>
                  <span style={{ fontWeight: 700, color: "#000" }}>Total pago</span>
                  <span style={{ fontWeight: 700, color: "#000" }}>
                    {brl(totalPago || venda.total)}
                  </span>
                </div>
              )}
              {(() => {
                const trocoTotal =
                  Number(venda.troco ?? 0) ||
                  pagamentos.reduce((s: number, p: any) => s + (Number(p.troco) || 0), 0);
                const recebidoDinheiro = pagamentos.reduce(
                  (s: number, p: any) =>
                    s +
                    (p.forma_pagamento === "dinheiro" && p.valor_recebido != null
                      ? Number(p.valor_recebido)
                      : 0),
                  0,
                );
                if (trocoTotal <= 0) return null;
                return (
                  <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px dashed #ddd" }}>
                    {recebidoDinheiro > 0 && (
                      <div style={row}>
                        <span style={{ color: "#666" }}>Recebido em dinheiro</span>
                        <span style={{ color: "#000" }}>{brl(recebidoDinheiro)}</span>
                      </div>
                    )}
                    <div style={{ ...row, marginTop: 4 }}>
                      <span style={{ fontWeight: 700, color: "#000" }}>Troco</span>
                      <span style={{ fontWeight: 700, color: "#000" }}>{brl(trocoTotal)}</span>
                    </div>
                  </div>
                );
              })()}
            </div>

            {venda.observacao && (
              <div style={{ ...dash, marginTop: 12, paddingTop: 12 }}>
                <div
                  style={{
                    fontSize: 10,
                    color: "#888",
                    textTransform: "uppercase",
                    marginBottom: 4,
                  }}
                >
                  Observação
                </div>
                <div style={{ fontSize: 12, color: "#000" }}>{venda.observacao}</div>
              </div>
            )}

            {/* FOOTER */}
            <div
              style={{
                ...dash,
                marginTop: 12,
                paddingTop: 12,
                textAlign: "center",
              }}
            >
              <div style={{ fontWeight: 600, color: "#000" }}>Obrigada pela preferência!</div>
              <div style={{ fontSize: 11, color: "#777", marginTop: 4 }}>
                Troca em até 30 dias com nota fiscal.
              </div>
              <div
                style={{
                  fontSize: 10,
                  color: "#bbb",
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                  marginTop: 12,
                }}
              >
                Gerado por Vendy360
              </div>
            </div>
          </div>

          {/* STATUS NFC-e (não imprime) */}
          {venda.id && (
            <div className="no-print mt-3 flex justify-center">
              <NfceBadge vendaId={venda.id} size="md" showWhenEmpty />
            </div>
          )}

          {/* ACTIONS */}
          <div className="no-print grid grid-cols-3 gap-2 mt-4">
            <Button variant="outline" onClick={handleImprimir}>
              Imprimir
            </Button>
            <Button variant="outline" onClick={handlePdf}>
              PDF
            </Button>
            <Button onClick={handleWhats}>WhatsApp</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
