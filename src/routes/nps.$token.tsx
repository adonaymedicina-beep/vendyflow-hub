/**
 * VENDY360 — Pesquisa de satisfação pública (NPS) em 3 passos, feita para o celular da cliente:
 * 1) nota de 0 a 10  2) motivo (opcional)  3) agradecimento com crédito e "Sair da lista".
 * RPCs públicas: get_nps_info, responder_nps_v2, comentar_nps, sair_da_lista_nps.
 */

import { createFileRoute, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/nps/$token")({ component: NpsPage });

type Info = { loja: string; nome: string; respondido: boolean; credito_cents: number };
const rpc = (fn: string, args: Record<string, unknown>) => (supabase as any).rpc(fn, args);
const brl = (c: number) =>
  (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function NpsPage() {
  const { token } = useParams({ from: "/nps/$token" });
  const [info, setInfo] = useState<Info | null>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [passo, setPasso] = useState<1 | 2 | 3>(1);
  const [nota, setNota] = useState<number | null>(null);
  const [motivo, setMotivo] = useState("");
  const [busy, setBusy] = useState(false);
  const [credito, setCredito] = useState(0);
  const [saiu, setSaiu] = useState(false);

  useEffect(() => {
    (async () => {
      const { data, error } = await rpc("get_nps_info", { p_token: token });
      if (error || !data) setErro("Link inválido ou expirado.");
      else if ((data as Info).respondido)
        setErro("Esta pesquisa já foi respondida. Obrigada pelo seu tempo!");
      else setInfo(data as Info);
      setLoading(false);
    })();
  }, [token]);

  const continuar = async () => {
    if (nota === null) return;
    setBusy(true);
    const { data, error } = await rpc("responder_nps_v2", {
      p_token: token,
      p_nota: nota,
      p_comentario: "",
    });
    setBusy(false);
    if (error || !data?.ok) {
      setErro("Link inválido ou já respondido.");
      return;
    }
    setCredito(data.credito_cents ?? 0);
    setPasso(2);
  };

  const enviarMotivo = async (pular: boolean) => {
    if (!pular && motivo.trim()) {
      setBusy(true);
      await rpc("comentar_nps", { p_token: token, p_comentario: motivo.trim() });
      setBusy(false);
    }
    setPasso(3);
  };

  const sair = async () => {
    const { data } = await rpc("sair_da_lista_nps", { p_token: token });
    if (data) setSaiu(true);
  };

  const loja = info?.loja ?? "a loja";

  return (
    <div className="flex min-h-screen items-start justify-center bg-[#F6F7F9] px-4 py-8 font-sans text-[#101828]">
      <div className="w-full max-w-sm rounded-2xl border border-[#E4E7EC] bg-white p-6 shadow-sm">
        <div className="mb-5 text-center text-sm font-semibold tracking-wide text-[#1A56DB]">
          {info?.loja ?? "Pesquisa de satisfação"}
        </div>

        {loading && <p className="py-10 text-center text-sm text-[#667085]">Carregando…</p>}

        {!loading && erro && <p className="py-10 text-center text-[#475467]">{erro}</p>}

        {!loading && !erro && passo === 1 && (
          <div className="space-y-4">
            <h1 className="text-xl font-semibold">
              Como foi sua compra{info?.nome ? `, ${info.nome}` : ""}?
            </h1>
            <p className="text-sm text-[#475467]">
              De 0 a 10, quanto você indicaria a {loja} para uma amiga?
            </p>
            <div className="grid grid-cols-6 gap-2">
              {Array.from({ length: 11 }, (_, n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={`Nota ${n}`}
                  aria-pressed={nota === n}
                  onClick={() => setNota(n)}
                  className={
                    "aspect-square rounded-lg border text-base font-semibold " +
                    (nota === n
                      ? "border-[#101828] bg-[#101828] text-white"
                      : "border-[#E4E7EC] bg-white text-[#344054]")
                  }
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="flex justify-between text-xs text-[#667085]">
              <span>Nada provável</span>
              <span>Muito provável</span>
            </div>
            <button
              type="button"
              disabled={nota === null || busy}
              onClick={continuar}
              className="h-11 w-full rounded-lg bg-[#1A56DB] font-semibold text-white disabled:opacity-50"
            >
              {busy ? "Enviando…" : "Continuar"}
            </button>
          </div>
        )}

        {!loading && !erro && passo === 2 && (
          <div className="space-y-4">
            <h1 className="text-xl font-semibold">Obrigada! Quer contar o motivo?</h1>
            <textarea
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              maxLength={1000}
              rows={4}
              placeholder="Escreva aqui, se quiser…"
              className="w-full rounded-lg border border-[#E4E7EC] p-3 text-sm outline-none focus:ring-2 focus:ring-[#1A56DB]"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => enviarMotivo(false)}
              className="h-11 w-full rounded-lg bg-[#1A56DB] font-semibold text-white disabled:opacity-50"
            >
              Enviar
            </button>
            <button
              type="button"
              onClick={() => enviarMotivo(true)}
              className="w-full text-sm font-medium text-[#667085] hover:underline"
            >
              Pular
            </button>
          </div>
        )}

        {!loading && !erro && passo === 3 && (
          <div className="space-y-4 text-center">
            <h1 className="text-xl font-semibold">Muito obrigada!</h1>
            <p className="text-sm text-[#475467]">
              Sua opinião ajuda a {loja} a melhorar.
              {credito > 0 && (
                <>
                  {" "}
                  Como agradecimento, você ganhou <b>{brl(credito)} de crédito</b> para a próxima
                  compra.
                </>
              )}
            </p>
            <p className="text-xs text-[#667085]">
              {saiu ? (
                `Pronto, você não receberá mais mensagens da ${loja}.`
              ) : (
                <>
                  Não quer mais receber mensagens da {loja}?{" "}
                  <button
                    type="button"
                    onClick={sair}
                    className="font-semibold text-[#1A56DB] underline"
                  >
                    Sair da lista
                  </button>
                </>
              )}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
