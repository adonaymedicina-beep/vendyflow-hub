/**
 * VENDY360 — Recuperação de senha (envia o link por e-mail)
 */
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/esqueci-senha")({ component: EsqueciSenha });

function EsqueciSenha() {
  const [email, setEmail] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setCarregando(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    });
    setCarregando(false);
    if (error) return setErro("Não foi possível enviar agora. Tente novamente em instantes.");
    setEnviado(true);
  }

  return (
    <div className="flex min-h-screen items-start justify-center bg-[#F6F7F9] p-6 pt-[12vh]">
      <form
        onSubmit={enviar}
        className="w-full max-w-[460px] space-y-3 rounded-xl border border-[#E4E7EC] bg-white p-7 font-['Inter',sans-serif]"
      >
        <h1 className="text-[22px] font-semibold leading-7 text-[#101828]">Esqueceu a senha?</h1>
        {enviado ? (
          <p className="text-sm text-[#475467]">
            Se o e-mail estiver cadastrado, você vai receber um link para criar uma nova senha.
            Confira também o spam.
          </p>
        ) : (
          <>
            <p className="text-sm text-[#475467]">
              Digite seu e-mail e enviamos um link para criar outra.
            </p>
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-[#344054]">E-mail</label>
              <Input
                type="email"
                required
                placeholder="voce@suaLoja.com.br"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 rounded-lg border-[#D0D5DD]"
              />
            </div>
            {erro && <p className="text-sm text-destructive">{erro}</p>}
            <Button type="submit" className="h-10 w-full rounded-lg" disabled={carregando}>
              {carregando ? "Enviando…" : "Enviar link"}
            </Button>
          </>
        )}
        <Link to="/login" className="block pt-1 text-center text-sm text-[#1A56DB] hover:underline">
          Voltar para o login
        </Link>
      </form>
    </div>
  );
}
