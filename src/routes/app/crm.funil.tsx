/**
 * VENDY360-DOC — CRM Funil (Kanban)
 * Arquivo: src/routes/app/crm.funil.tsx
 *
 * Kanban de clientes por comportamento — layout horizontal idêntico ao
 * mock de referência, com identidade visual Vendy360 (roxo #4F3EF5).
 */

import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { IconPlus, IconChevronDown } from "@tabler/icons-react";

export const Route = createFileRoute("/app/crm/funil")({ component: CrmFunilPage });

/* Tokens Vendy360 */
const T = {
  bg: "#FAFAFD",
  surface: "#FFFFFF",
  border: "#ECECF2",
  text: "#1F1F2E",
  textMuted: "#8A8AA0",
  textSoft: "#55556A",
  primary: "#4F3EF5",
};

type Cliente = { id: string; nome: string; valor: number };
type SegKey = "nova" | "primeira" | "recorrente" | "vip" | "i45" | "i60" | "i90";

type Seg = {
  key: SegKey;
  nome: string;
  badge: { bg: string; fg: string };
  avatarBg: string;
  avatarFg: string;
  count: number;
  clientes: Cliente[];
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
    badge: { bg: "#EEEDFE", fg: "#4F3EF5" },
    avatarBg: "#EEEDFE",
    avatarFg: "#4F3EF5",
    count: 288,
    clientes: [
      { id: "n1", nome: "Wannyele", valor: 0 },
      { id: "n2", nome: "MARA THAIS", valor: 0 },
      { id: "n3", nome: "JULIA TRABULSI", valor: 0 },
      { id: "n4", nome: "MONICA JAMILY", valor: 0 },
      { id: "n5", nome: "TAIS SOUSA LIMA", valor: 0 },
      { id: "n6", nome: "ALEXIA VERAS ABREU", valor: 0 },
      { id: "n7", nome: "KAUANE VITORIA SOUSA", valor: 0 },
    ],
  },
  {
    key: "primeira",
    nome: "1ª compra",
    badge: { bg: "#E1F5EE", fg: "#1D9E75" },
    avatarBg: "#E1F5EE",
    avatarFg: "#1D9E75",
    count: 52,
    clientes: [
      { id: "p1", nome: "Marcinara Lopes", valor: 162.6 },
      { id: "p2", nome: "Keliane", valor: 193.7 },
      { id: "p3", nome: "Myla Nathalia Felix Monteiro", valor: 99.9 },
      { id: "p4", nome: "Adriele", valor: 59.9 },
      { id: "p5", nome: "Jainara Santana Conceição", valor: 429.6 },
      { id: "p6", nome: "Edilenny Costa", valor: 64.9 },
      { id: "p7", nome: "Juliana Gomes", valor: 119.9 },
    ],
  },
  {
    key: "recorrente",
    nome: "Recorrente",
    badge: { bg: "#E6F1FB", fg: "#1E6CB8" },
    avatarBg: "#E6F1FB",
    avatarFg: "#1E6CB8",
    count: 2,
    clientes: [
      { id: "r1", nome: "Joao Mateus de Sousa", valor: 390 },
      { id: "r2", nome: "MARIA CLARA SALGADO", valor: 291.91 },
    ],
  },
  {
    key: "vip",
    nome: "VIP",
    badge: { bg: "#FAEEDA", fg: "#B07815" },
    avatarBg: "#FAEEDA",
    avatarFg: "#B07815",
    count: 0,
    clientes: [],
  },
  {
    key: "i45",
    nome: "Inativa (45d+)",
    badge: { bg: "#FAECE7", fg: "#D85A30" },
    avatarBg: "#FAECE7",
    avatarFg: "#D85A30",
    count: 0,
    clientes: [],
  },
  {
    key: "i60",
    nome: "Inativa (60d+)",
    badge: { bg: "#FBEAF0", fg: "#D4537E" },
    avatarBg: "#FBEAF0",
    avatarFg: "#D4537E",
    count: 0,
    clientes: [],
  },
  {
    key: "i90",
    nome: "Inativa (90d+)",
    badge: { bg: "#FCEBEB", fg: "#E24B4A" },
    avatarBg: "#FCEBEB",
    avatarFg: "#E24B4A",
    count: 0,
    clientes: [],
  },
];

function CrmFunilPage() {
  const [tipo, setTipo] = useState("automatico");

  return (
    <div
      style={{
        padding: "16px",
        background: T.bg,
        minHeight: "100vh",
        color: T.text,
        fontFamily:
          'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Barra superior */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          marginBottom: 16,
          flexWrap: "wrap",
        }}
      >
        <span style={{ fontSize: 13, color: T.primary, fontWeight: 500 }}>
          Funil:
        </span>
        <div style={{ position: "relative" }}>
          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            style={{
              appearance: "none",
              WebkitAppearance: "none",
              MozAppearance: "none",
              border: `1px solid ${T.border}`,
              borderRadius: 999,
              padding: "6px 28px 6px 14px",
              fontSize: 13,
              background: T.surface,
              color: T.text,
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
              right: 10,
              top: "50%",
              transform: "translateY(-50%)",
              pointerEvents: "none",
              color: T.textMuted,
            }}
          />
        </div>

        {/* SEM FUNÇÃO — objetivo: abrir modal para criar novo funil */}
        <button
          type="button"
          style={{
            background: T.surface,
            color: T.text,
            border: `1px solid ${T.border}`,
            borderRadius: 999,
            padding: "6px 14px",
            fontSize: 13,
            fontWeight: 500,
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            cursor: "pointer",
          }}
        >
          <IconPlus size={14} /> Novo funil
        </button>
      </div>

      {/* Board kanban — uma linha horizontal */}
      <div
        style={{
          display: "flex",
          gap: 12,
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
  return (
    <div
      style={{
        background: T.surface,
        borderRadius: 14,
        border: `1px solid ${T.border}`,
        width: 230,
        minWidth: 230,
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        boxShadow: "0 1px 2px rgba(20, 20, 40, 0.03)",
      }}
    >
      {/* Cabeçalho */}
      <div
        style={{
          padding: "12px 14px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <span
          style={{
            fontSize: 12,
            fontWeight: 600,
            padding: "3px 10px",
            borderRadius: 999,
            background: seg.badge.bg,
            color: seg.badge.fg,
          }}
        >
          {seg.nome}
        </span>
        <span style={{ fontSize: 13, fontWeight: 500, color: T.textSoft }}>
          {seg.count}
        </span>
      </div>

      {/* Lista */}
      <div
        style={{
          padding: "0 10px 12px",
          display: "flex",
          flexDirection: "column",
          gap: 8,
          maxHeight: 560,
          overflowY: "auto",
          flex: 1,
        }}
      >
        {seg.clientes.length === 0 ? (
          <div
            style={{
              padding: "32px 0",
              textAlign: "center",
              fontSize: 12,
              color: T.textMuted,
            }}
          >
            Vazio
          </div>
        ) : (
          seg.clientes.map((c) => <CardCliente key={c.id} c={c} seg={seg} />)
        )}
      </div>
    </div>
  );
}

function CardCliente({ c, seg }: { c: Cliente; seg: Seg }) {
  return (
    <div
      style={{
        background: T.surface,
        border: `1px solid ${T.border}`,
        borderRadius: 12,
        padding: "10px 12px",
        display: "flex",
        alignItems: "center",
        gap: 10,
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
          fontWeight: 600,
          flexShrink: 0,
        }}
      >
        {iniciais(c.nome)}
      </div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div
          style={{
            fontSize: 12.5,
            fontWeight: 600,
            color: T.text,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
          title={c.nome}
        >
          {c.nome}
        </div>
        <div style={{ fontSize: 11, color: T.textMuted, marginTop: 2 }}>
          {fmtBRL(c.valor)}
        </div>
      </div>
    </div>
  );
}
