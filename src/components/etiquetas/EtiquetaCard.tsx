/**
 * Etiqueta impressa. Desenho padrão das lojas Vendy360:
 * logo · frase · linha · nome · variação · pontilhado · código de barras · código · preço.
 * Tudo em milímetros, escalado pelo tamanho escolhido (40×60, 60×40, 50×30, 100×50, 33×22).
 */
import { useEffect, useRef, useState } from "react";
import JsBarcode from "jsbarcode";
import { escalaEtiqueta, perfilEtiqueta, precoSemSimbolo } from "@/lib/etiqueta-layout";

export type DadosEtiqueta = {
  nome: string;
  rotulo: string | null;
  codigo: string | null;
  /** em centavos */
  preco: number | null;
};

type Props = {
  dados: DadosEtiqueta;
  wMm: number;
  hMm: number;
  logoUrl: string | null;
  storeName?: string | null;
  frase: string;
  showPreco: boolean;
  /** mostra logo + frase da loja */
  showMarca: boolean;
  furinho: boolean;
  /** contorno tracejado (guia de corte em folha); rolo não usa */
  borda: boolean;
};

const PT = 0.3528; // 1 pt em mm
const COR = "#000";

/** EAN-13 quando o código tem 13 dígitos válidos; senão CODE128. Vetor, sem borrar ao imprimir. */
export function BarcodeSvg({ value, wMm, hMm }: { value: string; wMm: number; hMm: number }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !value) return;
    const base = {
      height: 50,
      width: 2,
      displayValue: false,
      margin: 0,
      background: "#ffffff",
      lineColor: "#000000",
    };
    try {
      JsBarcode(el, value, { ...base, format: /^\d{13}$/.test(value) ? "EAN13" : "CODE128" });
    } catch {
      try {
        JsBarcode(el, value, { ...base, format: "CODE128" });
      } catch {
        return; // valor que nenhum formato aceita
      }
    }
    // as barras esticam até o tamanho pedido em mm
    el.setAttribute("preserveAspectRatio", "none");
    el.setAttribute("shape-rendering", "crispEdges");
    el.removeAttribute("width");
    el.removeAttribute("height");
  }, [value]);
  return (
    <svg ref={ref} data-testid="etq-barcode" style={{ width: `${wMm}mm`, height: `${hMm}mm` }} />
  );
}

function Furinho({ s }: { s: number }) {
  // meia-lua de contorno: guia para furar e pendurar a etiqueta
  return (
    <div
      data-testid="etq-furinho"
      style={{
        position: "absolute",
        top: `${2.4 * s}mm`,
        left: "50%",
        transform: "translateX(-50%)",
        width: `${4 * s}mm`,
        height: `${2 * s}mm`,
        border: `${0.35 * s}mm solid ${COR}`,
        borderTop: "none",
        borderRadius: `0 0 ${2 * s}mm ${2 * s}mm`,
      }}
    />
  );
}

function Marca({
  s,
  logoUrl,
  storeName,
  frase,
  logoW,
  logoH,
  fraseOk,
}: {
  s: number;
  logoUrl: string | null;
  storeName?: string | null;
  frase: string;
  logoW: number;
  logoH: number;
  fraseOk: boolean;
}) {
  const [falhou, setFalhou] = useState(false);
  useEffect(() => setFalhou(false), [logoUrl]);
  return (
    <>
      <div
        style={{
          width: `${logoW * s}mm`,
          height: `${logoH * s}mm`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        {logoUrl && !falhou ? (
          <img
            src={logoUrl}
            alt={storeName || "Logo"}
            onError={() => setFalhou(true)}
            style={{ width: "100%", height: "100%", objectFit: "contain" }}
          />
        ) : (
          // loja sem logo: o nome ocupa o mesmo lugar
          <span
            style={{
              fontSize: `${13 * s}pt`,
              fontWeight: 800,
              lineHeight: 1,
              textAlign: "center",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              overflow: "hidden",
              maxHeight: "100%",
            }}
          >
            {storeName || ""}
          </span>
        )}
      </div>
      {frase && fraseOk && (
        <div
          data-testid="etq-frase"
          style={{
            fontSize: `${4.8 * s}pt`,
            lineHeight: 1.2,
            textAlign: "center",
            marginTop: `${0.8 * s}mm`,
            letterSpacing: "0.3px",
            whiteSpace: "pre-line",
          }}
        >
          {frase}
        </div>
      )}
    </>
  );
}

function CaixaPreco({
  s,
  preco,
  grande = 13,
}: {
  s: number;
  preco: number | null;
  grande?: number;
}) {
  return (
    <div
      data-testid="etq-preco"
      style={{
        marginTop: "auto",
        marginBottom: `${0.5 * s}mm`,
        border: `${0.4 * s}mm solid ${COR}`,
        borderRadius: `${2.5 * s}mm`,
        padding: `${1 * s}mm ${3 * s}mm`,
        display: "flex",
        alignItems: "baseline",
        gap: `${1 * s}mm`,
        lineHeight: 1.1,
      }}
    >
      <span style={{ fontSize: `${7 * s}pt`, fontWeight: 600 }}>R$</span>
      <span style={{ fontSize: `${grande * s}pt`, fontWeight: 800, letterSpacing: "-0.3px" }}>
        {precoSemSimbolo(preco)}
      </span>
    </div>
  );
}

function CodigoEscrito({
  s,
  codigo,
  modo,
}: {
  s: number;
  codigo: string;
  modo: "normal" | "estreito" | "mini";
}) {
  const tracoMm = modo === "normal" ? 4 : modo === "estreito" ? 1.5 : 0;
  const traco = {
    width: `${tracoMm * s}mm`,
    borderTop: `${0.25 * s}mm solid ${COR}`,
    display: "inline-block",
  } as const;
  return (
    <div
      style={{
        fontSize: `${(modo === "normal" ? 6 : modo === "estreito" ? 5.2 : 4.6) * s}pt`,
        fontFamily: "'Courier New', monospace",
        letterSpacing: modo === "normal" ? "1.4px" : "0.4px",
        marginTop: `${0.4 * s}mm`,
        display: "flex",
        alignItems: "center",
        gap: `${(modo === "normal" ? 1.5 : 1) * s}mm`,
        lineHeight: 1.1,
        whiteSpace: "nowrap",
      }}
    >
      {tracoMm > 0 && <span style={traco} />}
      <span>{codigo}</span>
      {tracoMm > 0 && <span style={traco} />}
    </div>
  );
}

export function EtiquetaCard({
  dados,
  wMm,
  hMm,
  logoUrl,
  storeName,
  frase,
  showPreco,
  showMarca,
  furinho,
  borda,
}: Props) {
  const perfil = perfilEtiqueta(wMm, hMm);
  const s = escalaEtiqueta(wMm, hMm);
  const comFurinho = furinho && perfil !== "mini";

  const caixa: React.CSSProperties = {
    position: "relative",
    width: `${wMm}mm`,
    height: `${hMm}mm`,
    boxSizing: "border-box",
    overflow: "hidden",
    background: "#fff",
    color: "#111",
    fontFamily: "'Helvetica Neue', Arial, sans-serif",
    border: borda ? `0.5mm dashed ${COR}` : "none",
    breakInside: "avoid",
    pageBreakInside: "avoid",
    flexShrink: 0,
  };

  const nome = (
    <div
      data-testid="etq-nome"
      style={{
        fontSize: `${(perfil === "mini" ? 5 : 7.5) * s}pt`,
        fontWeight: 700,
        textAlign: "center",
        lineHeight: 1.1,
        textTransform: "uppercase",
        letterSpacing: "0.2px",
        overflow: "hidden",
        display: "-webkit-box",
        WebkitLineClamp: perfil === "vertical" ? 2 : 3,
        WebkitBoxOrient: "vertical",
        overflowWrap: "anywhere",
      }}
    >
      {dados.nome}
    </div>
  );

  const variacao = (
    <div
      data-testid="etq-variacao"
      style={{
        fontSize: `${(perfil === "mini" ? 4 : 6) * s}pt`,
        textAlign: "center",
        color: "#333",
        lineHeight: 1.1,
        marginTop: `${0.6 * s}mm`,
        minHeight: `${(perfil === "mini" ? 0 : 3) * s}mm`,
      }}
    >
      {dados.rotulo || "\u00A0"}
    </div>
  );

  const linha = (estilo: "solida" | "pontilhada", larg: number) => (
    <div
      style={{
        width: `${larg * s}mm`,
        borderTop: estilo === "solida" ? `${0.25 * s}mm solid ${COR}` : `${0.5 * s}mm dotted #555`,
        margin: `${1.2 * s}mm 0 ${(estilo === "solida" ? 1.2 : 1) * s}mm`,
        flexShrink: 0,
      }}
    />
  );

  const codigoSecao = dados.codigo ? (
    <>
      <BarcodeSvg
        value={dados.codigo}
        wMm={(perfil === "vertical" ? 36 : perfil === "horizontal" ? 26 : 28) * s}
        hMm={(perfil === "vertical" ? 11 : perfil === "horizontal" ? 9 : 7) * s}
      />
      <CodigoEscrito
        s={s}
        codigo={dados.codigo}
        modo={perfil === "vertical" ? "normal" : perfil === "horizontal" ? "estreito" : "mini"}
      />
    </>
  ) : (
    <div style={{ fontSize: `${6 * s}pt`, color: "#555" }}>sem código</div>
  );

  if (perfil === "vertical") {
    return (
      <div style={caixa} data-testid="etq-card">
        {comFurinho && <Furinho s={s} />}
        <div
          style={{
            height: "100%",
            padding: `${2 * s}mm`,
            paddingTop: `${(comFurinho ? 5.2 : 3) * s}mm`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            boxSizing: "border-box",
          }}
        >
          {showMarca && (
            <>
              <Marca
                s={s}
                logoUrl={logoUrl}
                storeName={storeName}
                frase={frase}
                logoW={30}
                logoH={comFurinho ? 10 : 11}
                fraseOk
              />
              {linha("solida", 34)}
            </>
          )}
          {nome}
          {variacao}
          {linha("pontilhada", 34)}
          {codigoSecao}
          {showPreco && <CaixaPreco s={s} preco={dados.preco} />}
        </div>
      </div>
    );
  }

  if (perfil === "horizontal") {
    return (
      <div style={caixa} data-testid="etq-card">
        {comFurinho && <Furinho s={s} />}
        <div
          style={{
            height: "100%",
            padding: `${2 * s}mm`,
            paddingTop: `${(comFurinho ? 5 : 2) * s}mm`,
            display: "flex",
            alignItems: "stretch",
            gap: `${2 * s}mm`,
            boxSizing: "border-box",
          }}
        >
          <div
            style={{
              flex: 1,
              minWidth: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {showMarca && (
              <>
                <Marca
                  s={s}
                  logoUrl={logoUrl}
                  storeName={storeName}
                  frase={frase}
                  logoW={24}
                  logoH={8}
                  // frase de 4,8 pt some em escala pequena: não daria para ler
                  fraseOk={4.8 * s >= 3.8}
                />
                {linha("solida", 24)}
              </>
            )}
            {nome}
            {variacao}
          </div>
          <div
            style={{
              flex: 1,
              minWidth: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              borderLeft: `${0.5 * s}mm dotted #555`,
              paddingLeft: `${2 * s}mm`,
              justifyContent: "center",
            }}
          >
            {codigoSecao}
            {showPreco && (
              <div style={{ marginTop: `${2 * s}mm` }}>
                <CaixaPreco s={s} preco={dados.preco} grande={12} />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (perfil === "adesiva") {
    // 31×17: só nome, código de barras e preço (folha adesiva, sem contorno)
    return (
      <div style={caixa} data-testid="etq-card">
        <div
          style={{
            height: "100%",
            padding: `${0.7 * s}mm ${1 * s}mm`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            boxSizing: "border-box",
          }}
        >
          <div
            data-testid="etq-nome"
            style={{
              fontSize: `${5.2 * s}pt`,
              fontWeight: 700,
              textAlign: "center",
              lineHeight: 1.05,
              textTransform: "uppercase",
              overflow: "hidden",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflowWrap: "anywhere",
              maxWidth: "100%",
            }}
          >
            {dados.nome}
          </div>
          {dados.codigo ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <BarcodeSvg value={dados.codigo} wMm={26 * s} hMm={5.4 * s} />
              <div
                style={{
                  fontSize: `${4.4 * s}pt`,
                  fontFamily: "'Courier New', monospace",
                  letterSpacing: "0.5px",
                  lineHeight: 1.1,
                  marginTop: `${0.2 * s}mm`,
                }}
              >
                {dados.codigo}
              </div>
            </div>
          ) : (
            <div style={{ fontSize: `${5 * s}pt`, color: "#555" }}>sem código</div>
          )}
          {showPreco && (
            <div
              data-testid="etq-preco"
              style={{ fontSize: `${9 * s}pt`, fontWeight: 800, lineHeight: 1 }}
            >
              R$ {precoSemSimbolo(dados.preco)}
            </div>
          )}
        </div>
      </div>
    );
  }

  // mini (33×22): só o essencial
  return (
    <div style={caixa} data-testid="etq-card">
      <div
        style={{
          height: "100%",
          padding: `${1 * s}mm`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          boxSizing: "border-box",
        }}
      >
        {nome}
        {dados.rotulo && variacao}
        {codigoSecao}
        {showPreco && (
          <div style={{ fontSize: `${9 * s}pt`, fontWeight: 800, lineHeight: 1 }}>
            R$ {precoSemSimbolo(dados.preco)}
          </div>
        )}
      </div>
    </div>
  );
}
