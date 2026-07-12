import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  IconArrowLeft,
  IconClock,
  IconFingerprint,
  IconKey,
  IconCheck,
  IconAlertCircle,
} from "@tabler/icons-react";

export const Route = createFileRoute("/app/rh/ponto/terminal")({ component: TerminalPonto });

const PRIMARY = "#4F3EF5";
const BG_SEC = "#EEEDFE";
const TEXT = "#3C3489";
const SUCCESS = "#0F6E56";

function maskCpf(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  return d
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

function traduzirSlot(slot: string): string {
  const map: Record<string, string> = {
    entrada1: "Entrada",
    saida1: "Saída",
    entrada2: "Entrada (retorno)",
    saida2: "Saída",
    entrada3: "Entrada (retorno)",
    saida3: "Saída",
  };
  return map[slot] || slot;
}

function TerminalPonto() {
  const { tenantId } = useTenant();
  const [lojaId, setLojaId] = useState<string | null>(null);
  const [agora, setAgora] = useState(new Date());
  const [cpf, setCpf] = useState("");
  const [senha, setSenha] = useState("");
  const [loading, setLoading] = useState(false);
  const [sucesso, setSucesso] = useState<{ nome: string; slot: string; hora: string } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [trocarOpen, setTrocarOpen] = useState(false);
  const cpfRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setInterval(() => setAgora(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!tenantId) return;
    supabase
      .from("lojas")
      .select("id")
      .eq("tenant_id", tenantId)
      .eq("is_principal", true)
      .maybeSingle()
      .then(({ data }) => setLojaId(data?.id ?? null));
  }, [tenantId]);

  useEffect(() => {
    if (!sucesso) return;
    const t = setTimeout(() => setSucesso(null), 4000);
    return () => clearTimeout(t);
  }, [sucesso]);

  const bater = async () => {
    if (loading) return;
    if (!tenantId) {
      setErro("Sessão não carregada. Recarregue a página e tente novamente.");
      return;
    }
    if (!cpf || !senha) {
      setErro("Informe CPF e senha");
      return;
    }
    setErro(null);
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc("bater_ponto_terminal" as any, {
        _tenant_id: tenantId,
        _cpf: cpf,
        _senha: senha,
        _loja_id: lojaId,
      });
      if (error) {
        console.error("[terminal] rpc error", error);
        setErro(error.message || "Erro ao registrar ponto");
        return;
      }
      const res = data as any;
      if (res?.ok) {
        setSucesso({ nome: res.nome, slot: res.slot, hora: String(res.hora).substring(0, 5) });
        setCpf("");
        setSenha("");
        setTimeout(() => cpfRef.current?.focus(), 50);
      } else {
        setErro(res?.erro || "Não foi possível registrar o ponto");
        setSenha("");
      }
    } catch (e: any) {
      console.error("[terminal] exception", e);
      setErro(e?.message || "Falha inesperada");
    } finally {
      setLoading(false);
    }
  };

  const dataExtenso = agora.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  const hora = agora.toLocaleTimeString("pt-BR", { hour12: false });

  return (
    <div
      className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-6"
      style={{ background: BG_SEC }}
    >
      <div className="w-full max-w-md">
        <div className="flex items-center justify-between mb-4">
          <Button variant="ghost" size="sm" style={{ color: TEXT }} asChild>
            <Link to="/app/rh/ponto">
              <IconArrowLeft className="w-4 h-4 mr-2" /> Voltar
            </Link>
          </Button>
          <span className="text-xs font-semibold" style={{ color: TEXT }}>
            Terminal de ponto
          </span>
        </div>

        <Card className="border-0">
          <CardContent className="p-8 space-y-6">
            <div className="text-center space-y-1">
              <div className="flex items-center justify-center gap-2" style={{ color: PRIMARY }}>
                <IconClock className="w-6 h-6" />
                <span className="text-4xl font-semibold tabular-nums tracking-tight">{hora}</span>
              </div>
              <p className="text-sm font-semibold capitalize" style={{ color: TEXT }}>
                {dataExtenso}
              </p>
            </div>

            {sucesso ? (
              <div
                className="rounded-lg p-6 text-center space-y-2"
                style={{ background: "#E6F5EF", color: SUCCESS }}
              >
                <IconCheck className="w-10 h-10 mx-auto" />
                <p className="text-lg font-semibold">Ponto registrado</p>
                <p className="text-sm font-semibold">{sucesso.nome}</p>
                <p className="text-xs font-semibold">
                  {traduzirSlot(sucesso.slot)} às {sucesso.hora}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="cpf" className="text-xs font-semibold" style={{ color: TEXT }}>
                    CPF
                  </Label>
                  <Input
                    id="cpf"
                    ref={cpfRef}
                    inputMode="numeric"
                    autoFocus
                    placeholder="000.000.000-00"
                    value={cpf}
                    onChange={(e) => setCpf(maskCpf(e.target.value))}
                    className="text-base"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="senha" className="text-xs font-semibold" style={{ color: TEXT }}>
                    Senha
                  </Label>
                  <Input
                    id="senha"
                    type="password"
                    placeholder="••••"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && bater()}
                    className="text-base"
                  />
                </div>

                {erro && (
                  <div
                    className="rounded-md p-3 flex items-start gap-2 text-xs font-semibold"
                    style={{ background: "#FEECEC", color: "#B42318" }}
                  >
                    <IconAlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>{erro}</span>
                  </div>
                )}

                <Button
                  onClick={bater}
                  disabled={loading}
                  className="w-full font-semibold"
                  style={{ background: PRIMARY, color: "#fff" }}
                >
                  <IconFingerprint className="w-4 h-4 mr-2" />
                  {loading ? "Registrando..." : "Bater ponto"}
                </Button>

                <p className="text-xs text-center" style={{ color: TEXT, opacity: 0.7 }}>
                  A senha inicial é o seu CPF. Você pode trocá-la em "Trocar minha senha".
                </p>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setTrocarOpen(true)}
                    className="text-xs font-semibold underline"
                    style={{ color: PRIMARY }}
                  >
                    Trocar minha senha
                  </button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <TrocarSenhaDialog open={trocarOpen} onOpenChange={setTrocarOpen} tenantId={tenantId} />
    </div>
  );
}

function TrocarSenhaDialog({
  open,
  onOpenChange,
  tenantId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  tenantId: string | null | undefined;
}) {
  const [cpf, setCpf] = useState("");
  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);

  useEffect(() => {
    if (!open) {
      setCpf("");
      setAtual("");
      setNova("");
      setMsg(null);
      setLoading(false);
    }
  }, [open]);

  const enviar = async () => {
    if (!tenantId || loading) return;
    setLoading(true);
    setMsg(null);
    const { data, error } = await supabase.rpc("trocar_senha_ponto" as any, {
      _tenant_id: tenantId,
      _cpf: cpf,
      _senha_atual: atual,
      _nova_senha: nova,
    });
    setLoading(false);
    if (error) {
      setMsg({ ok: false, texto: error.message });
      return;
    }
    const res = data as any;
    if (res?.ok) {
      setMsg({ ok: true, texto: "Senha atualizada com sucesso" });
      setTimeout(() => onOpenChange(false), 1500);
    } else {
      setMsg({ ok: false, texto: res?.erro || "Não foi possível trocar a senha" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-semibold" style={{ color: TEXT }}>
            <IconKey className="w-5 h-5" /> Trocar senha do ponto
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <Label className="text-xs font-semibold" style={{ color: TEXT }}>
              CPF
            </Label>
            <Input
              inputMode="numeric"
              placeholder="000.000.000-00"
              value={cpf}
              onChange={(e) => setCpf(maskCpf(e.target.value))}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold" style={{ color: TEXT }}>
              Senha atual
            </Label>
            <Input type="password" value={atual} onChange={(e) => setAtual(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold" style={{ color: TEXT }}>
              Nova senha (mín. 4 caracteres)
            </Label>
            <Input type="password" value={nova} onChange={(e) => setNova(e.target.value)} />
          </div>
          {msg && (
            <div
              className="rounded-md p-2 text-xs font-semibold"
              style={{
                background: msg.ok ? "#E6F5EF" : "#FEECEC",
                color: msg.ok ? SUCCESS : "#B42318",
              }}
            >
              {msg.texto}
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={enviar}
            disabled={loading || !cpf || !atual || nova.length < 4}
            style={{ background: PRIMARY, color: "#fff" }}
            className="font-semibold"
          >
            {loading ? "Salvando..." : "Trocar senha"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
