/**
 * VENDY360-DOC — Pesquisa NPS pública
 * Arquivo: src/routes/nps.$token.tsx
 *
 * Página recebida pelo cliente após compra para nota NPS (0-10) + comentário, com detecção de sentimento.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2, Heart } from "lucide-react";

export const Route = createFileRoute("/nps/$token")({ component: NpsPage });

const labelFor = (n: number) => (n <= 6 ? "Detrator" : n <= 8 ? "Neutro" : "Promotor");

const colorFor = (n: number, selected: number) => {
  const active = selected === n;
  if (n <= 6)
    return active
      ? "bg-rose-500 text-white border-rose-500"
      : "bg-white text-rose-500 border-rose-200 hover:border-rose-400";
  if (n <= 8)
    return active
      ? "bg-amber-400 text-white border-amber-400"
      : "bg-white text-amber-500 border-amber-200 hover:border-amber-400";
  return active
    ? "bg-emerald-500 text-white border-emerald-500"
    : "bg-white text-emerald-600 border-emerald-200 hover:border-emerald-400";
};

function NpsPage() {
  const { token } = useParams({ from: "/nps/$token" });
  const [info, setInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [nota, setNota] = useState<number | null>(null);
  const [comentario, setComentario] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    (async () => {
      const { data, error } = await (supabase as any).rpc("get_nps_by_token", { p_token: token });
      const row = Array.isArray(data) ? data[0] : data;
      if (error || !row) setErro("Link inválido ou expirado.");
      else if (row.respondido_em)
        setErro("Esta pesquisa já foi respondida. Obrigado pelo seu tempo! 💚");
      else setInfo(row);
      setLoading(false);
    })();
  }, [token]);

  const enviar = async () => {
    if (nota === null) return;
    setEnviando(true);
    const { data, error } = await (supabase as any).rpc("responder_nps", {
      p_token: token,
      p_nota: nota,
      p_comentario: comentario || "",
    });
    setEnviando(false);
    if (error) {
      setErro(error.message);
      return;
    }
    if (data === false) {
      setErro("Link inválido ou já respondido.");
      return;
    }
    setEnviado(true);
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Carregando…
      </div>
    );

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-emerald-50 flex items-center justify-center p-4">
      <Card className="max-w-xl w-full shadow-2xl rounded-3xl border-none">
        <CardContent className="p-8 sm:p-10">
          {erro && (
            <div className="text-center py-8 space-y-2">
              <Heart className="w-12 h-12 text-rose-400 mx-auto" />
              <p className="text-slate-600">{erro}</p>
            </div>
          )}

          {!erro && enviado && (
            <div className="text-center py-8 space-y-3">
              <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto" />
              <h2 className="text-2xl font-black text-slate-900">Obrigado! 💚</h2>
              <p className="text-slate-500">
                Sua avaliação foi registrada. Sua opinião nos ajuda a melhorar cada vez mais.
              </p>
            </div>
          )}

          {!erro && !enviado && (
            <>
              <div className="text-center mb-6">
                <div className="inline-flex w-12 h-12 rounded-2xl bg-blue-100 items-center justify-center mb-3">
                  <Heart className="w-6 h-6 text-blue-600" />
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
                  Em uma escala de 0 a 10,
                </h1>
                <p className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
                  o quanto você recomendaria a nossa loja?
                </p>
                <p className="text-sm text-slate-500 mt-3">
                  Sua resposta é anônima e leva menos de 1 minuto.
                </p>
              </div>

              <div className="grid grid-cols-11 gap-1.5 mb-2">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                  <button
                    key={n}
                    onClick={() => setNota(n)}
                    className={`aspect-square rounded-xl border-2 font-black text-sm sm:text-base transition transform hover:scale-105 ${colorFor(n, nota ?? -1)}`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <div className="flex justify-between text-[10px] sm:text-xs text-slate-400 font-bold mb-6 px-1">
                <span>Não recomendaria</span>
                <span>Recomendaria muito</span>
              </div>

              {nota !== null && (
                <div className="mb-4 text-center">
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-xs font-black ${
                      nota <= 6
                        ? "bg-rose-100 text-rose-700"
                        : nota <= 8
                          ? "bg-amber-100 text-amber-700"
                          : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {labelFor(nota)}
                  </span>
                </div>
              )}

              <Textarea
                placeholder={
                  nota !== null && nota <= 6
                    ? "O que podemos melhorar? (sua opinião é muito importante)"
                    : "Deixe um comentário (opcional)"
                }
                value={comentario}
                onChange={(e) => setComentario(e.target.value)}
                className="mb-4 rounded-xl"
                rows={3}
              />

              <Button
                className="w-full font-black h-12 rounded-xl"
                size="lg"
                disabled={nota === null || enviando}
                onClick={enviar}
              >
                {enviando ? "Enviando…" : "Enviar avaliação"}
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
