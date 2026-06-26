/**
 * VENDY360-DOC — Pesquisa CSAT pública
 * Arquivo: src/routes/csat.$token.tsx
 *
 * Página que o cliente recebe por link para avaliar atendimento (1-5 estrelas) usando token único.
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
import { Star, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/csat/$token")({ component: CsatPage });

function CsatPage() {
  const { token } = useParams({ from: "/csat/$token" });
  const [info, setInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState("");
  const [enviado, setEnviado] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("csat_tokens")
        .select("id, tenant_id, loja_id, cliente_id, atendente_id, expira_em, respondido, contexto")
        .eq("token", token)
        .maybeSingle();
      if (!data) setErro("Link inválido ou expirado.");
      else if (data.respondido) setErro("Esta avaliação já foi respondida. Obrigado!");
      else if (new Date(data.expira_em) < new Date()) setErro("Link expirado.");
      else setInfo(data);
      setLoading(false);
    })();
  }, [token]);

  const enviar = async () => {
    if (nota === 0) return;
    const { error } = await supabase.from("csat_respostas").insert({
      tenant_id: info.tenant_id, token_id: info.id, loja_id: info.loja_id,
      cliente_id: info.cliente_id, atendente_id: info.atendente_id,
      nota, comentario: comentario || null,
    });
    if (error) { setErro(error.message); return; }
    setEnviado(true);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Carregando…</div>;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center p-4">
      <Card className="max-w-md w-full shadow-xl rounded-3xl border-none">
        <CardContent className="p-8">
          {erro && <div className="text-center py-8"><p className="text-slate-600">{erro}</p></div>}
          {!erro && enviado && (
            <div className="text-center py-8 space-y-3">
              <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto" />
              <h2 className="text-2xl font-black">Obrigado! 💚</h2>
              <p className="text-slate-500">Sua avaliação foi registrada.</p>
            </div>
          )}
          {!erro && !enviado && (
            <>
              <h1 className="text-2xl font-black text-center mb-2">Como foi seu atendimento?</h1>
              <p className="text-sm text-slate-500 text-center mb-6">{info?.contexto || "Sua opinião é muito importante para nós."}</p>
              <div className="flex justify-center gap-2 mb-6">
                {[1, 2, 3, 4, 5].map(n => (
                  <button key={n} onClick={() => setNota(n)} className="transition transform hover:scale-110">
                    <Star className={`w-12 h-12 ${nota >= n ? "fill-amber-400 text-amber-400" : "text-slate-200"}`} />
                  </button>
                ))}
              </div>
              <Textarea placeholder="Deixe um comentário (opcional)" value={comentario} onChange={e => setComentario(e.target.value)} className="mb-4" rows={3} />
              <Button className="w-full font-black" size="lg" disabled={nota === 0} onClick={enviar}>Enviar avaliação</Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
