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
    <div className="min-h-screen flex items-center justify-center p-4 bg-muted/30">
      <form
        onSubmit={enviar}
        className="w-full max-w-sm space-y-4 bg-background border rounded-lg p-6"
      >
        <h1 className="text-xl font-semibold">Recuperar senha</h1>
        {enviado ? (
          <p className="text-sm text-muted-foreground">
            Se o e-mail estiver cadastrado, você vai receber um link para criar uma nova senha.
            Confira também o spam.
          </p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              Informe seu e-mail e enviaremos um link para criar uma nova senha.
            </p>
            <Input
              type="email"
              required
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {erro && <p className="text-sm text-destructive">{erro}</p>}
            <Button type="submit" className="w-full" disabled={carregando}>
              {carregando ? "Enviando…" : "Enviar link"}
            </Button>
          </>
        )}
        <Link to="/login" className="block text-center text-sm text-primary hover:underline">
          Voltar ao login
        </Link>
      </form>
    </div>
  );
}
