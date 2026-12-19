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
    <div className="min-h-screen flex items-center justify-center p-4 bg-muted/30">
      <form
        onSubmit={salvar}
        className="w-full max-w-sm space-y-4 bg-background border rounded-lg p-6"
      >
        <h1 className="text-xl font-semibold">Nova senha</h1>
        {!pronto ? (
          <p className="text-sm text-muted-foreground">
            Validando o link… se nada acontecer, peça um novo link na tela de login.
          </p>
        ) : (
          <>
            <Input
              type="password"
              required
              placeholder="Nova senha"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
            <Input
              type="password"
              required
              placeholder="Repita a senha"
              value={confirma}
              onChange={(e) => setConfirma(e.target.value)}
            />
            {erro && <p className="text-sm text-destructive">{erro}</p>}
            <Button type="submit" className="w-full" disabled={salvando}>
              {salvando ? "Salvando…" : "Salvar senha"}
            </Button>
          </>
        )}
      </form>
    </div>
  );
}
