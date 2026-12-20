/**
 * VENDY360-DOC — Controle de Ponto
 * Arquivo: src/routes/app/rh/ponto.tsx
 *
 * Bipagem manual de entrada/saída por funcionário e cálculo de horas do dia.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Supabase).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { PageHeader, StatStrip, V2Card, Pill, GridTable } from "@/components/layout/v2";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Clock, Fingerprint, Search } from "lucide-react";
import { IconDeviceDesktop } from "@tabler/icons-react";
import { toast } from "sonner";
import { toDateISO } from "@/lib/format";

export const Route = createFileRoute("/app/rh/ponto")({ component: PontoPage });

function fmtTime(t?: string | null) {
  if (!t) return "—";
  return t.substring(0, 5);
}

function totalHoras(r: any): string {
  const slots = [
    ["entrada1", "saida1"],
    ["entrada2", "saida2"],
    ["entrada3", "saida3"],
  ];
  let mins = 0;
  for (const [e, s] of slots) {
    if (r[e] && r[s]) {
      const [eh, em] = r[e].split(":").map(Number);
      const [sh, sm] = r[s].split(":").map(Number);
      mins += sh * 60 + sm - (eh * 60 + em);
    }
  }
  if (mins <= 0) return "—";
  return `${Math.floor(mins / 60)}h${String(mins % 60).padStart(2, "0")}`;
}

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
    entrada2: "Entrada",
    saida2: "Saída",
    entrada3: "Entrada",
    saida3: "Saída",
  };
  return map[slot] || slot;
}

function PontoPage() {
  const { tenantId } = useTenant();
  const [funcs, setFuncs] = useState<any[]>([]);
  const [registros, setRegistros] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [data, setData] = useState(toDateISO());
  const [loading, setLoading] = useState<string | null>(null);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [terminalCpf, setTerminalCpf] = useState("");
  const [terminalSenha, setTerminalSenha] = useState("");
  const [terminalLoading, setTerminalLoading] = useState(false);
  const [terminalErro, setTerminalErro] = useState<string | null>(null);
  const [terminalSucesso, setTerminalSucesso] = useState<{
    nome: string;
    slot: string;
    hora: string;
  } | null>(null);
  const [agora, setAgora] = useState(new Date());
  const terminalCpfRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    if (!tenantId) return;
    const [{ data: fs }, { data: rs }] = await Promise.all([
      supabase
        .from("funcionarios")
        .select("id,nome,cargo,foto_url")
        .eq("tenant_id", tenantId)
        .eq("status", "ativo")
        .order("nome"),
      supabase.from("registros_ponto").select("*").eq("tenant_id", tenantId).eq("data", data),
    ]);
    setFuncs(fs || []);
    setRegistros(rs || []);
  };

  useEffect(() => {
    load();
  }, [tenantId, data]);

  useEffect(() => {
    const timer = setInterval(() => setAgora(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!terminalOpen) return;
    const timer = setTimeout(() => terminalCpfRef.current?.focus(), 80);
    return () => clearTimeout(timer);
  }, [terminalOpen]);

  useEffect(() => {
    if (!terminalSucesso) return;
    const timer = setTimeout(() => setTerminalSucesso(null), 4000);
    return () => clearTimeout(timer);
  }, [terminalSucesso]);

  const bater = async (funcionario_id: string) => {
    if (!tenantId) return;
    setLoading(funcionario_id);
    const { data: loja } = await supabase
      .from("lojas")
      .select("id")
      .eq("tenant_id", tenantId)
      .eq("is_principal", true)
      .maybeSingle();
    const { data, error } = await supabase.rpc("bater_ponto" as any, {
      _tenant_id: tenantId,
      _funcionario_id: funcionario_id,
      _loja_id: loja?.id ?? null,
    });
    setLoading(null);
    if (error) {
      toast.error(error.message);
      return;
    }
    if ((data as any)?.erro) {
      toast.error((data as any).erro);
      return;
    }
    if (!data) {
      toast.error("Não foi possível confirmar o registro do ponto. Tente novamente.");
      return;
    }
    toast.success(`Ponto: ${(data as any).slot} às ${String((data as any).hora).substring(0, 5)}`);
    load();
  };

  const baterTerminal = async () => {
    if (terminalLoading) return;
    if (!tenantId) {
      setTerminalErro("Sessão não carregada. Recarregue a página e tente novamente.");
      return;
    }
    if (!terminalCpf || !terminalSenha) {
      setTerminalErro("Informe CPF e senha");
      return;
    }
    setTerminalErro(null);
    setTerminalLoading(true);
    try {
      const { data: loja } = await supabase
        .from("lojas")
        .select("id")
        .eq("tenant_id", tenantId)
        .eq("is_principal", true)
        .maybeSingle();
      const { data, error } = await supabase.rpc("bater_ponto_terminal" as any, {
        _tenant_id: tenantId,
        _cpf: terminalCpf,
        _senha: terminalSenha,
        _loja_id: loja?.id ?? null,
      });
      if (error) {
        setTerminalErro(error.message || "Erro ao registrar ponto");
        return;
      }
      const res = data as any;
      if (res?.ok) {
        setTerminalSucesso({
          nome: res.nome,
          slot: res.slot,
          hora: String(res.hora).substring(0, 5),
        });
        setTerminalCpf("");
        setTerminalSenha("");
        load();
        setTimeout(() => terminalCpfRef.current?.focus(), 80);
      } else {
        setTerminalErro(res?.erro || "Não foi possível registrar o ponto");
        setTerminalSenha("");
      }
    } catch (e: any) {
      setTerminalErro(e?.message || "Falha inesperada");
    } finally {
      setTerminalLoading(false);
    }
  };

  const filtered = funcs.filter(
    (f) => !search || f.nome.toLowerCase().includes(search.toLowerCase()),
  );
  const regByFunc: Record<string, any> = {};
  registros.forEach((r) => {
    regByFunc[r.funcionario_id] = r;
  });

  const presentes = registros.filter((r) => r.entrada1 && !r.saida2 && !r.saida1).length;
  const finalizados = registros.filter((r) => r.saida2 || r.saida3).length;
  const horaAtual = agora.toLocaleTimeString("pt-BR", { hour12: false });
  const dataExtenso = agora.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Ponto"
        actions={
          <>
            <Input
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              className="h-10 w-40 rounded-lg"
            />
            <Button
              type="button"
              className="h-10 gap-2 rounded-lg text-white"
              style={{ background: "#1A56DB" }}
              onPointerDown={() => setTerminalOpen(true)}
              onClick={() => setTerminalOpen(true)}
            >
              <IconDeviceDesktop className="h-4 w-4" /> Abrir terminal
            </Button>
          </>
        }
      />

      <StatStrip
        items={[
          ["Funcionários ativos", String(funcs.length)],
          ["Presentes agora", String(presentes)],
          ["Jornada concluída", String(finalizados)],
        ]}
      />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
        <V2Card
          title="Ponto de hoje"
          right={new Date(data + "T00:00:00").toLocaleDateString("pt-BR", {
            weekday: "long",
            day: "2-digit",
            month: "2-digit",
          })}
        >
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#98A2B3]" />
            <Input
              placeholder="Buscar funcionário..."
              className="h-10 rounded-lg pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <GridTable
            cols={[
              ["Pessoa", "1.2fr"],
              ["Entrada", "70px"],
              ["Almoço", "70px"],
              ["Volta", "70px"],
              ["Saída", "70px"],
              ["Situação", "110px"],
              ["", "110px"],
            ]}
            empty="Nenhum funcionário"
            rows={filtered.map((f) => {
              const r = regByFunc[f.id] || {};
              const completo = !!r.saida2 || !!r.saida3;
              const ativo = !!r.entrada1 && !completo;
              return {
                key: f.id,
                cells: [
                  <span key="n" className="font-semibold">
                    {f.nome}
                  </span>,
                  fmtTime(r.entrada1),
                  fmtTime(r.saida1),
                  fmtTime(r.entrada2),
                  fmtTime(r.saida2),
                  completo ? (
                    <Pill key="s" tone="blue">
                      Concluído {totalHoras(r)}
                    </Pill>
                  ) : ativo ? (
                    <Pill key="s" tone="green">
                      Trabalhando
                    </Pill>
                  ) : (
                    <Pill key="s" tone="gray">
                      Sem registro
                    </Pill>
                  ),
                  <Button
                    key="b"
                    size="sm"
                    variant="outline"
                    className="h-8 rounded-lg"
                    disabled={loading === f.id || data !== toDateISO()}
                    onClick={() => bater(f.id)}
                  >
                    <Fingerprint className="mr-1 h-3 w-3" /> Bater ponto
                  </Button>,
                ],
              };
            })}
          />
        </V2Card>

        <V2Card title="Terminal de ponto">
          <div className="py-2 text-center">
            <div className="text-[44px] font-semibold leading-tight tracking-tight tabular-nums">
              {horaAtual.substring(0, 5)}
            </div>
            <div className="mb-4 mt-0.5 text-sm capitalize text-[#475467]">{dataExtenso}</div>
            <Button
              className="h-10 w-full gap-2 rounded-lg text-white"
              style={{ background: "#1A56DB" }}
              onClick={() => setTerminalOpen(true)}
            >
              <Clock className="h-4 w-4" /> Abrir terminal por CPF
            </Button>
            <p className="mt-3 text-[13px] text-[#667085]">
              Cada pessoa bate o ponto com CPF e senha, sem precisar de login no sistema.
            </p>
          </div>
        </V2Card>
      </div>

      <Dialog open={terminalOpen} onOpenChange={setTerminalOpen}>
        <DialogContent className="max-w-md bg-[#292927] text-white border-[#454542] p-0 overflow-hidden">
          <div className="p-8 space-y-6">
            <DialogHeader className="items-center text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-blue-900 flex items-center justify-center text-blue-200">
                <Clock className="w-7 h-7" />
              </div>
              <DialogTitle className="text-2xl font-semibold text-white">
                Registro de ponto
              </DialogTitle>
              <p className="text-sm font-semibold text-neutral-400 capitalize">{dataExtenso}</p>
              <p className="text-4xl font-semibold tabular-nums text-white">{horaAtual}</p>
            </DialogHeader>

            <div className="border-t border-[#454542] pt-5 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="terminal-cpf" className="text-xs font-semibold text-neutral-200">
                  CPF
                </Label>
                <Input
                  id="terminal-cpf"
                  ref={terminalCpfRef}
                  inputMode="numeric"
                  placeholder="000.000.000-00"
                  value={terminalCpf}
                  onChange={(e) => setTerminalCpf(maskCpf(e.target.value))}
                  className="bg-[#2f2f2d] border-[#4a4a47] text-white placeholder:text-neutral-500"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="terminal-senha" className="text-xs font-semibold text-neutral-200">
                  Senha do ponto
                </Label>
                <Input
                  id="terminal-senha"
                  type="password"
                  placeholder="••••"
                  value={terminalSenha}
                  onChange={(e) => setTerminalSenha(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && baterTerminal()}
                  className="bg-[#2f2f2d] border-[#4a4a47] text-white placeholder:text-neutral-500"
                />
              </div>

              <Button
                onClick={baterTerminal}
                disabled={terminalLoading}
                className="w-full h-14 text-base font-semibold bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Fingerprint className="w-5 h-5 mr-2" />
                {terminalLoading ? "Registrando..." : "Bater ponto"}
              </Button>

              {terminalSucesso && (
                <div className="rounded-lg bg-green-950 text-green-400 p-4 text-sm font-semibold">
                  {traduzirSlot(terminalSucesso.slot)} registrada às {terminalSucesso.hora}
                  <br />
                  <span className="text-green-500">{terminalSucesso.nome}</span>
                </div>
              )}

              {terminalErro && (
                <div className="rounded-lg bg-red-950 text-red-300 p-4 text-sm font-semibold">
                  {terminalErro}
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
