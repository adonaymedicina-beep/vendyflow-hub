/**
 * VENDY360-DOC — CRM Funil (Kanban)
 * Arquivo: src/routes/crm-funil.tsx
 *
 * Rota /crm-funil — kanban de clientes por segmento de comportamento.
 * UI-only: dados mockados e botões sem lógica.
 */

import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  IconPlus,
  IconChevronDown,
  IconSend,
  IconGift,
  IconStar,
  IconSettings,
  IconBell,
  IconMessage,
  IconTrash,
  IconCrown,
  IconClockPause,
  IconUserOff,
} from "@tabler/icons-react";

export const Route = createFileRoute("/app/crm/funil")({ component: CrmFunilPage });

/* ---------- design tokens (inline, sem alterar styles.css) ---------- */
const T = {
  surface1: "#F7F7FB",
  surface2: "#FFFFFF",
  border: "#E6E6EE",
  borderStrong: "#C9C9D4",
  textPrimary: "#1F1F2E",
  textSecondary: "#55556A",
  textMuted: "#8A8AA0",
  accent: "#4F3EF5",
  success: "#1D9E75",
  warning: "#D85A30",
  radius: "8px",
};

type Cliente = { id: string; nome: string; valor: number; compras?: number };
type SegKey =
  | "nova"
  | "primeira"
  | "recorrente"
  | "vip"
  | "i45"
  | "i60"
  | "i90";

type Seg = {
  key: SegKey;
  nome: string;
  badge: { bg: string; fg: string };
  accent: string; // border-left + avatar tint
  avatarBg: string;
  avatarFg: string;
  count: number;
  clientes: Cliente[];
  extra?: number;
  empty?: { icon: React.ComponentType<{ size?: number; color?: string }>; text: string };
  acao: { icon: React.ComponentType<{ size?: number }>; text: string };
};

const fmtBRL = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const iniciais = (nome: string) =>
  nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

const SEGMENTOS: Seg[] = [
  {
    key: "nova",
    nome: "Nova",
    badge: { bg: "#EEEDFE", fg: "#3C3489" },
    accent: "#7F77DD",
    avatarBg: "#EEEDFE",
    avatarFg: "#3C3489",
    count: 288,
    extra: 282,
    acao: { icon: IconSend, text: "Enviar mensagem" },
    clientes: [
      { id: "n1", nome: "Wannyele", valor: 0 },
      { id: "n2", nome: "Mara Thais", valor: 0 },
      { id: "n3", nome: "Julia Trabulsi", valor: 0 },
      { id: "n4", nome: "Monica Jamily", valor: 0 },
      { id: "n5", nome: "Tais Sousa Lima", valor: 0 },
      { id: "n6", nome: "Alexia Veras Abreu", valor: 0 },
    ],
  },
  {
    key: "primeira",
    nome: "1ª compra",
    badge: { bg: "#E1F5EE", fg: "#085041" },
    accent: "#1D9E75",
    avatarBg: "#E1F5EE",
    avatarFg: "#085041",
    count: 52,
    extra: 46,
    acao: { icon: IconGift, text: "Oferta de fidelização" },
    clientes: [
      { id: "p1", nome: "Marcinara Lopes", valor: 162.6 },
      { id: "p2", nome: "Keliane", valor: 193.7 },
      { id: "p3", nome: "Myla Nathalia Felix Montelo", valor: 99.9 },
      { id: "p4", nome: "Adriele", valor: 59.9 },
      { id: "p5", nome: "Jainara Santana Conceição", valor: 429.6 },
      { id: "p6", nome: "Edilenny Costa", valor: 64.9 },
    ],
  },
  {
    key: "recorrente",
    nome: "Recorrente",
    badge: { bg: "#E6F1FB", fg: "#0C447C" },
    accent: "#378ADD",
    avatarBg: "#E6F1FB",
    avatarFg: "#0C447C",
    count: 2,
    acao: { icon: IconStar, text: "Promover a VIP" },
    clientes: [
      { id: "r1", nome: "Joao Mateus de Sousa", valor: 390.0, compras: 3 },
      { id: "r2", nome: "Maria Clara Salgado", valor: 291.91, compras: 2 },
    ],
  },
  {
    key: "vip",
    nome: "VIP",
    badge: { bg: "#FAEEDA", fg: "#633806" },
    accent: "#BA7517",
    avatarBg: "#FAEEDA",
    avatarFg: "#633806",
    count: 0,
    acao: { icon: IconSettings, text: "Critérios VIP" },
    clientes: [],
    empty: { icon: IconCrown, text: "Nenhuma VIP ainda" },
  },
  {
    key: "i45",
    nome: "Inativa 45d+",
    badge: { bg: "#FAECE7", fg: "#712B13" },
    accent: "#D85A30",
    avatarBg: "#FAECE7",
    avatarFg: "#712B13",
    count: 0,
    acao: { icon: IconBell, text: "Criar alerta" },
    clientes: [],
    empty: { icon: IconClockPause, text: "Nenhuma cliente" },
  },
  {
    key: "i60",
    nome: "Inativa 60d+",
    badge: { bg: "#FBEAF0", fg: "#72243E" },
    accent: "#D4537E",
    avatarBg: "#FBEAF0",
    avatarFg: "#72243E",
    count: 0,
    acao: { icon: IconMessage, text: "Campanha Win-back" },
    clientes: [],
    empty: { icon: IconClockPause, text: "Nenhuma cliente" },
  },
  {
    key: "i90",
    nome: "Inativa 90d+",
    badge: { bg: "#FCEBEB", fg: "#791F1F" },
    accent: "#E24B4A",
    avatarBg: "#FCEBEB",
    avatarFg: "#791F1F",
    count: 0,
    acao: { icon: IconTrash, text: "Arquivar inativas" },
    clientes: [],
    empty: { icon: IconUserOff, text: "Nenhuma cliente" },
  },
];

const METRICAS: { label: string; valor: string; color: string }[] = [
  { label: "Total de clientes", valor: "342", color: T.textPrimary },
  { label: "Receita total", valor: "R$ 48.290", color: T.accent },
  { label: "VIPs ativos", valor: "0", color: T.success },
  { label: "Em risco (45d+)", valor: "0", color: T.warning },
  { label: "Taxa de retenção", valor: "0,6%", color: T.textPrimary },
];

function CrmFunilPage() {
  const [tipo, setTipo] = useState("automatico");

  return (
    <div
      style={{
        padding: "1rem",
        background: "#FAFAFD",
        minHeight: "100vh",
        color: T.textPrimary,
        fontFamily:
          'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Barra superior */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "1.25rem",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 13, color: T.textMuted }}>Funil</span>
          <div style={{ position: "relative" }}>
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
              style={{
                appearance: "none",
                WebkitAppearance: "none",
                MozAppearance: "none",
                border: `0.5px solid ${T.border}`,
                borderRadius: T.radius,
                padding: "6px 28px 6px 10px",
                fontSize: 13,
                background: T.surface1,
                color: T.textPrimary,
                cursor: "pointer",
              }}
            >
              <option value="automatico">Automático (por comportamento)</option>
              <option value="manual">Manual</option>
              <option value="valor">Por valor de compra</option>
            </select>
            <IconChevronDown
              size={14}
              style={{
                position: "absolute",
                right: 8,
                top: "50%",
                transform: "translateY(-50%)",
                pointerEvents: "none",
                color: T.textMuted,
              }}
            />
          </div>
        </div>

        {/* SEM FUNÇÃO — objetivo: abrir modal para criar novo funil */}
        <button
          type="button"
          style={{
            background: T.accent,
            color: "#fff",
            borderRadius: T.radius,
            padding: "7px 14px",
            fontSize: 13,
            fontWeight: 500,
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            border: "none",
            cursor: "pointer",
          }}
        >
          <IconPlus size={14} /> Novo funil
        </button>
      </div>

      {/* Faixa de métricas */}
      <div
        style={{
          display: "flex",
          gap: 10,
          marginBottom: "1.25rem",
          flexWrap: "wrap",
        }}
      >
        {METRICAS.map((m) => (
          <div
            key={m.label}
            style={{
              background: T.surface1,
              borderRadius: T.radius,
              padding: "10px 14px",
              minWidth: 110,
              flex: 1,
              border: `0.5px solid ${T.border}`,
            }}
          >
            <div
              style={{
                fontSize: 11,
                color: T.textMuted,
                marginBottom: 3,
              }}
            >
              {m.label}
            </div>
            <div style={{ fontSize: 18, fontWeight: 500, color: m.color }}>
              {m.valor}
            </div>
          </div>
        ))}
      </div>

      {/* Board kanban */}
      <div
        style={{
          display: "flex",
          gap: 10,
          overflowX: "auto",
          paddingBottom: 12,
        }}
      >
        {SEGMENTOS.map((seg) => (
          <Coluna key={seg.key} seg={seg} />
        ))}
      </div>
    </div>
  );
}

function Coluna({ seg }: { seg: Seg }) {
  const AcaoIcon = seg.acao.icon;
  return (
    <div
      style={{
        background: T.surface1,
        borderRadius: 12,
        minWidth: 200,
        maxWidth: 220,
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        border: `0.5px solid ${T.border}`,
      }}
    >
      {/* Cabeçalho */}
      <div
        style={{
          padding: "12px 14px 10px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: `0.5px solid ${T.border}`,
        }}
      >
        <span
          style={{
            fontSize: 12,
            fontWeight: 500,
            padding: "3px 10px",
            borderRadius: 20,
            background: seg.badge.bg,
            color: seg.badge.fg,
          }}
        >
          {seg.nome}
        </span>
        <span
          style={{
            fontSize: 13,
            fontWeight: 500,
            color: T.textSecondary,
          }}
        >
          {seg.count}
        </span>
      </div>

      {/* Lista de cards */}
      <div
        style={{
          padding: 10,
          display: "flex",
          flexDirection: "column",
          gap: 7,
          overflowY: "auto",
          maxHeight: 420,
          flex: 1,
        }}
      >
        {seg.clientes.length === 0 ? (
          <EstadoVazio seg={seg} />
        ) : (
          <>
            {seg.clientes.map((c) => (
              <CardCliente key={c.id} c={c} seg={seg} />
            ))}
            {seg.extra ? (
              <div
                style={{
                  textAlign: "center",
                  fontSize: 11,
                  color: T.textMuted,
                  padding: "6px 0",
                }}
              >
                + {seg.extra} clientes
              </div>
            ) : null}
          </>
        )}
      </div>

      {/* Rodapé */}
      <div
        style={{
          padding: "8px 10px",
          borderTop: `0.5px solid ${T.border}`,
        }}
      >
        {/* SEM FUNÇÃO — objetivo: executar ação contextual do segmento */}
        <button
          type="button"
          className="vendy-coluna-acao"
          style={{
            width: "100%",
            background: "transparent",
            border: `0.5px dashed ${T.borderStrong}`,
            borderRadius: T.radius,
            padding: 6,
            fontSize: 12,
            color: T.textMuted,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 5,
            cursor: "pointer",
            transition: "background .15s, color .15s",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = T.surface1;
            e.currentTarget.style.color = T.textSecondary;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
            e.currentTarget.style.color = T.textMuted;
          }}
        >
          <AcaoIcon size={14} /> {seg.acao.text}
        </button>
      </div>
    </div>
  );
}

function EstadoVazio({ seg }: { seg: Seg }) {
  const Icon = seg.empty?.icon;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px 12px",
        gap: 6,
        color: T.textMuted,
        fontSize: 12,
        flex: 1,
      }}
    >
      {Icon ? <Icon size={22} color={T.borderStrong} /> : null}
      <span>{seg.empty?.text ?? "Sem clientes"}</span>
    </div>
  );
}

function CardCliente({ c, seg }: { c: Cliente; seg: Seg }) {
  const valorZero = c.valor === 0;
  return (
    <div
      style={{
        background: T.surface2,
        border: `0.5px solid ${T.border}`,
        borderLeft: `3px solid ${seg.accent}`,
        borderRadius: "0 10px 10px 0",
        padding: "10px 12px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginBottom: 5,
        }}
      >
        <div
          style={{
            width: 30,
            height: 30,
            borderRadius: "50%",
            background: seg.avatarBg,
            color: seg.avatarFg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 11,
            fontWeight: 500,
            flexShrink: 0,
          }}
        >
          {iniciais(c.nome)}
        </div>
        <div
          style={{
            fontSize: 12,
            fontWeight: 500,
            color: T.textPrimary,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            flex: 1,
            minWidth: 0,
          }}
          title={c.nome}
        >
          {c.nome}
        </div>
      </div>

      <div
        style={{
          fontSize: 12,
          color: valorZero ? T.textMuted : T.textSecondary,
        }}
      >
        {fmtBRL(c.valor)}
      </div>

      {seg.key === "recorrente" && c.compras != null ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            marginTop: 4,
          }}
        >
          <span
            style={{
              width: 5,
              height: 5,
              borderRadius: "50%",
              background: T.borderStrong,
              display: "inline-block",
            }}
          />
          <span style={{ fontSize: 10, color: T.textMuted }}>
            {c.compras} compras
          </span>
        </div>
      ) : null}
    </div>
  );
}
