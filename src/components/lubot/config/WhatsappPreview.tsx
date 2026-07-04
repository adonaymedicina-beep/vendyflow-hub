/**
 * VENDY360-DOC — Prévia WhatsApp da Lu
 * Arquivo: src/components/lubot/config/WhatsappPreview.tsx
 *
 * Prévia estática ilustrativa (sem chamadas ao backend) de uma conversa
 * entre uma cliente recorrente e a Lu, refletindo em tempo real o nome
 * da assistente (nome_bot) e o nível de emojis (nivel_emoji).
 */

import { useMemo } from "react";
import { IconCheck } from "@tabler/icons-react";

export type NivelEmojiPreview = "nenhum" | "moderado" | "bastante";

export interface WhatsappPreviewProps {
  nomeBot: string;
  nivelEmoji: NivelEmojiPreview;
}

interface Bolha {
  from: "cliente" | "bot" | "sistema";
  text: string;
  hora?: string;
}

// Aplica emojis conforme o nivel_emoji.
// Cada slot é um array [nenhum, moderado, bastante].
function e(nivel: NivelEmojiPreview, slots: [string, string, string]) {
  const idx = nivel === "nenhum" ? 0 : nivel === "moderado" ? 1 : 2;
  return slots[idx];
}

export function WhatsappPreview({ nomeBot, nivelEmoji }: WhatsappPreviewProps) {
  const nome = nomeBot?.trim() || "Lu";
  const inicial = nome[0]?.toUpperCase() ?? "L";

  const bolhas = useMemo<Bolha[]>(() => {
    const roxo = e(nivelEmoji, ["", " 💜", " 💜✨"]);
    const sacola = e(nivelEmoji, ["", " 🛍️", " 🛍️✨"]);
    const festa = e(nivelEmoji, ["", " 🎉", " 🎉🥳"]);
    const cupom = e(nivelEmoji, ["", " 💸", " 💸💜"]);
    const abraco = e(nivelEmoji, ["", " 🤗", " 🤗💜"]);

    return [
      {
        from: "cliente",
        text: "oi! vcs têm aquele vestido preto que vi na loja?",
        hora: "10:12",
      },
      {
        from: "bot",
        text: `Oi, Ana! Que bom te ver de novo por aqui${roxo} Vi que você levou o vestido midi mês passado — quer algo parecido?`,
        hora: "10:12",
      },
      {
        from: "cliente",
        text: "quero sim, tam M",
        hora: "10:13",
      },
      {
        from: "bot",
        text: `Achei 3 modelos em M no estoque${sacola} Todos com pronta entrega.`,
        hora: "10:13",
      },
      {
        from: "bot",
        text: `Combina bastante com o scarpin nude que a gente também trabalha — quer que eu mande a foto?`,
        hora: "10:14",
      },
      {
        from: "cliente",
        text: "manda! e tem algum cupom?",
        hora: "10:14",
      },
      {
        from: "bot",
        text: `Tem sim${festa} Use OI10 e leva 10% de desconto na primeira peça${cupom}`,
        hora: "10:15",
      },
      {
        from: "cliente",
        text: "quero fechar o vestido + o scarpin",
        hora: "10:16",
      },
      {
        from: "bot",
        text: `Amei${abraco} Vou te passar pra Bia da equipe fechar seu pedidinho, tá bom?`,
        hora: "10:16",
      },
      {
        from: "sistema",
        text: "Transferido para atendente humano",
      },
    ];
  }, [nivelEmoji]);

  return (
    <div
      className="rounded-[14px] border overflow-hidden"
      style={{ borderColor: "#E7E5F5", background: "#E9E1D8" }}
    >
      {/* Cabeçalho verde */}
      <div
        className="flex items-center gap-3 px-4 py-3"
        style={{ background: "#075E54", color: "#fff" }}
      >
        <div
          className="w-9 h-9 rounded-full grid place-items-center text-[13px] font-semibold shrink-0"
          style={{ background: "rgba(255,255,255,0.2)" }}
        >
          {inicial}
        </div>
        <div className="min-w-0">
          <div className="text-[13px] font-semibold truncate">{nome}</div>
          <div className="text-[12px] opacity-80">online</div>
        </div>
      </div>

      {/* Corpo */}
      <div className="p-3 space-y-2 max-h-[70vh] overflow-y-auto">
        {bolhas.map((b, i) => {
          if (b.from === "sistema") {
            return (
              <div key={i} className="flex justify-center py-2">
                <div
                  className="px-3 py-1 rounded-full text-[12px] font-semibold"
                  style={{ background: "rgba(255,255,255,0.85)", color: "#3C3489" }}
                >
                  {b.text}
                </div>
              </div>
            );
          }
          const mine = b.from === "bot";
          return (
            <div key={i} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div
                className="max-w-[82%] px-3 py-2 text-[13px] whitespace-pre-wrap leading-snug"
                style={{
                  background: mine ? "#D9FDD3" : "#FFFFFF",
                  color: "#0B1F1A",
                  borderRadius: 12,
                  borderTopRightRadius: mine ? 4 : 12,
                  borderTopLeftRadius: mine ? 12 : 4,
                }}
              >
                <div>{b.text}</div>
                {b.hora && (
                  <div className="flex items-center justify-end gap-0.5 mt-0.5 text-[12px] opacity-60">
                    <span>{b.hora}</span>
                    {mine && <IconCheck size={12} stroke={2} />}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
