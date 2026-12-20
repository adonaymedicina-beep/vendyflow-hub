/**
 * VENDY360 — Definir nova senha (aberta pelo link do e-mail de recuperação)
 */
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/redefinir-senha")({ component: RedefinirSenha });

function RedefinirSenha() {
  const navigate = useNavigate();
  const [pronto, setPronto] = useState(false);
  const [senha, setSenha] = useState("");
  const [confirma, setConfirma] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((evento) => {
      if (evento === "PASSWORD_RECOVERY" || evento === "SIGNED_IN") setPronto(true);
    });
    supabase.auth.getSession().then(({ data: s }) => {
      if (s.session) setPronto(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    if (senha.length < 8) return setErro("A senha precisa ter pelo menos 8 caracteres.");
    if (senha !== confirma) return setErro("As senhas não conferem.");
    setSalvando(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    setSalvando(false);
    if (error) return setErro("Não foi possível salvar. Peça um novo link e tente de novo.");
    navigate({ to: "/app" as never });
  }

  return (
    <div className="flex min-h-screen items-start justify-center bg-[#F6F7F9] p-6 pt-[12vh]">
      <form
        onSubmit={salvar}
        className="w-full max-w-[460px] space-y-3 rounded-xl border border-[#E4E7EC] bg-white p-7 font-['Inter',sans-serif]"
      >
        <h1 className="text-[22px] font-semibold leading-7 text-[#101828]">
          Escolha uma nova senha
        </h1>
        {!pronto ? (
          <p className="text-sm text-[#475467]">
            Validando o link… se nada acontecer, peça um novo link na tela de login.
          </p>
        ) : (
          <>
            <p className="text-sm text-[#475467]">O link vale por 1 hora.</p>
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-[#344054]">Nova senha</label>
              <Input
                type="password"
                required
                placeholder="Mínimo de 8 caracteres"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                className="h-11 rounded-lg border-[#D0D5DD]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-[#344054]">Repita a senha</label>
              <Input
                type="password"
                required
                placeholder="Repita a senha"
                value={confirma}
                onChange={(e) => setConfirma(e.target.value)}
                className="h-11 rounded-lg border-[#D0D5DD]"
              />
            </div>
            {erro && <p className="text-sm text-destructive">{erro}</p>}
            <Button type="submit" className="h-10 w-full rounded-lg" disabled={salvando}>
              {salvando ? "Salvando…" : "Salvar senha"}
            </Button>
          </>
        )}
      </form>
    </div>
  );
}
