/**
 * VENDY360 — Escala de trabalho (5x2 automática)
 * O funcionário cadastrado no RH já entra na escala: 5 dias de trabalho e 2 de folga por semana.
 * As folgas são distribuídas sozinhas; aqui o gestor só acompanha e ajusta dias pontuais.
 */
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader, V2Card } from "@/components/layout/v2";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/rh/escala")({ component: EscalaPage });

const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
type Func = {
  id: string;
  nome: string;
  cargo: string | null;
  escala_tipo: string;
  escala_folgas: number[] | null;
};
type Dia = {
  funcionario_id: string;
  data: string;
  tipo: "trabalho" | "folga" | "ferias";
  manual: boolean;
};

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function EscalaPage() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();
  const [visao, setVisao] = useState<"semana" | "mes">("semana");
  const [ref, setRef] = useState(() => new Date());
  const [minimo, setMinimo] = useState("2");
  const dias = useMemo(() => {
    if (visao === "semana") {
      const ini = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - ref.getDay());
      return Array.from(
        { length: 7 },
        (_, i) => new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + i),
      );
    }
    const n = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate();
    return Array.from({ length: n }, (_, i) => new Date(ref.getFullYear(), ref.getMonth(), i + 1));
  }, [ref, visao]);
  const mover = (dir: number) =>
    setRef(
      visao === "semana"
        ? new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() + 7 * dir)
        : new Date(ref.getFullYear(), ref.getMonth() + dir, 1),
    );
  const tituloPeriodo =
    visao === "semana"
      ? `${dias[0].toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })} – ${dias[6].toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}`
      : ref.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  const de = iso(dias[0]);
  const ate = iso(dias[dias.length - 1]);

  const funcs = useQuery({
    queryKey: ["escala-funcs", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("funcionarios")
        .select("id, nome, cargo, escala_tipo, escala_folgas")
        .eq("tenant_id", tenantId!)
        .in("status", ["ativo", "ferias", "afastado"])
        .order("nome");
      if (error) throw error;
      return (data ?? []) as Func[];
    },
  });
  const escala = useQuery({
    queryKey: ["escala-dias", tenantId, de, ate],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("escala_dias")
        .select("funcionario_id, data, tipo, manual")
        .eq("tenant_id", tenantId!)
        .gte("data", de)
        .lte("data", ate)
        .limit(5000);
      if (error) throw error;
      return (data ?? []) as Dia[];
    },
  });

  const mapa = useMemo(() => {
    const m = new Map<string, Dia>();
    (escala.data ?? []).forEach((d) => m.set(`${d.funcionario_id}|${d.data}`, d));
    return m;
  }, [escala.data]);

  const recarregar = () => {
    qc.invalidateQueries({ queryKey: ["escala-dias"] });
    qc.invalidateQueries({ queryKey: ["escala-funcs"] });
  };

  async function trocar(f: Func, data: string, atual: Dia["tipo"]) {
    if (!tenantId || atual === "ferias") return;
    const { error } = await supabase.rpc("trocar_dia_escala", {
      _tenant: tenantId,
      _func: f.id,
      _data: data,
      _tipo: atual === "trabalho" ? "folga" : "trabalho",
    });
    if (error) return toast.error("Não foi possível trocar o dia");
    recarregar();
  }
  async function gerar() {
    if (!tenantId) return;
    const hoje = iso(new Date());
    const fim = iso(new Date(Date.now() + 60 * 86400000));
    const { error } = await supabase.rpc("gerar_escala_5x2", {
      _tenant: tenantId,
      _de: hoje,
      _ate: fim,
      _refazer: true,
    });
    if (error) return toast.error("Não foi possível refazer a escala");
    toast.success("Escala refeita para os próximos 60 dias. Dias ajustados à mão foram mantidos.");
    recarregar();
  }
  async function alternar(f: Func, ligado: boolean) {
    if (!tenantId) return;
    const { error } = await supabase.rpc("set_escala_funcionario", {
      _tenant: tenantId,
      _func: f.id,
      _tipo: ligado ? "5x2" : "livre",
    });
    if (error) return toast.error("Não foi possível alterar");
    recarregar();
  }
  async function folgaFixa(f: Func, i: number) {
    if (!tenantId) return;
    const atual = new Set(f.escala_folgas ?? []);
    if (atual.has(i)) atual.delete(i);
    else {
      if (atual.size >= 2) atual.delete([...atual][0]);
      atual.add(i);
    }
    if (atual.size !== 2) {
      toast.message("Escolha 2 dias de folga");
      return;
    }
    const { error } = await supabase.rpc("set_escala_funcionario", {
      _tenant: tenantId,
      _func: f.id,
      _tipo: "5x2",
      _folgas: [...atual].sort(),
    });
    if (error) return toast.error("Não foi possível salvar as folgas");
    recarregar();
  }

  const lista = funcs.data ?? [];
  const min = Number(minimo);
  const cobertura = dias.map((d) => {
    const k = iso(d);
    return lista.reduce((n, f) => {
      if (f.escala_tipo !== "5x2") return n + 1;
      const c = mapa.get(`${f.id}|${k}`);
      return n + (c?.tipo === "trabalho" || !c ? 1 : 0);
    }, 0);
  });
  const baixos = dias.filter((_, i) => lista.length > 0 && cobertura[i] < min);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Escala"
        sub="Gerada automaticamente em 5x2. Clique em um dia para trocar entre trabalho e folga."
        actions={
          <Button variant="outline" className="h-10 rounded-lg" onClick={gerar}>
            Refazer escala automática
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" className="h-10 rounded-lg" onClick={() => mover(-1)}>
            ‹
          </Button>
          <div
            className={cn("min-w-36 text-center font-semibold", visao === "mes" && "capitalize")}
          >
            {tituloPeriodo}
          </div>
          <Button variant="outline" className="h-10 rounded-lg" onClick={() => mover(1)}>
            ›
          </Button>
        </div>
        <div className="flex gap-1.5">
          {(["semana", "mes"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setVisao(v)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-sm font-medium",
                visao === v
                  ? "border-[#101828] bg-[#101828] text-white"
                  : "border-[#D0D5DD] bg-white text-[#344054]",
              )}
            >
              {v === "semana" ? "Semana" : "Mês"}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-[#475467]">
          Mínimo na loja por dia
          <Select value={minimo} onValueChange={setMinimo}>
            <SelectTrigger className="h-10 w-16">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1</SelectItem>
              <SelectItem value="2">2</SelectItem>
              <SelectItem value="3">3</SelectItem>
            </SelectContent>
          </Select>
        </label>
      </div>

      {baixos.length > 0 && (
        <Card className="rounded-xl border-amber-200 bg-amber-50 shadow-none">
          <CardContent className="p-3 text-sm text-amber-800">
            Menos de {min} pessoa(s) na loja nos dias:{" "}
            {baixos
              .slice(0, 10)
              .map((d) => d.getDate())
              .join(", ")}
            {baixos.length > 10 ? "…" : ""}.
          </CardContent>
        </Card>
      )}

      {lista.length === 0 && !funcs.isLoading && (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            Nenhum funcionário ativo ainda. Cadastre em RH › Funcionários e a escala aparece aqui
            automaticamente.
          </CardContent>
        </Card>
      )}

      {lista.length > 0 && (
        <V2Card
          title={visao === "semana" ? "Escala da semana" : "Escala do mês"}
          right="T = trabalha · F = folga · Fé = férias"
        >
          <div className="-mx-1 overflow-x-auto">
            <table
              className="w-full text-xs border-separate border-spacing-0"
              style={{ minWidth: visao === "semana" ? 520 : 900 }}
            >
              <thead>
                <tr>
                  <th className="sticky left-0 bg-white text-left p-2 min-w-40 border-b">
                    Funcionário
                  </th>
                  {dias.map((d) => (
                    <th
                      key={d.getDate()}
                      className={cn(
                        "p-1 border-b font-medium text-muted-foreground",
                        (d.getDay() === 0 || d.getDay() === 6) && "text-amber-600",
                      )}
                    >
                      {d.getDate()}
                      <div className="font-normal text-[10px]">{DIAS[d.getDay()]}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lista.map((f) => (
                  <tr key={f.id}>
                    <td className="sticky left-0 bg-white p-2 border-b">
                      <div className="font-medium text-sm">{f.nome}</div>
                      <div className="text-muted-foreground">
                        {f.cargo ?? "—"} · {f.escala_tipo === "5x2" ? "5x2" : "Horário livre"}
                      </div>
                    </td>
                    {dias.map((d) => {
                      const k = iso(d);
                      const c = mapa.get(`${f.id}|${k}`);
                      const t = f.escala_tipo !== "5x2" || !c ? null : c.tipo;
                      return (
                        <td key={k} className="border-b p-0.5">
                          <button
                            type="button"
                            disabled={!t || t === "ferias"}
                            onClick={() => t && trocar(f, k, t)}
                            aria-label={`${f.nome}, dia ${d.getDate()}: ${t ?? "sem escala"}`}
                            className={cn(
                              "relative h-9 w-full min-w-7 rounded-md font-semibold",
                              t === "trabalho" && "bg-[#EEF3FF] text-[#1A44B4]",
                              t === "folga" && "bg-[#F2F4F7] text-[#667085]",
                              t === "ferias" && "bg-emerald-50 text-emerald-700",
                              !t && "text-muted-foreground",
                            )}
                          >
                            {t === "trabalho"
                              ? "T"
                              : t === "folga"
                                ? "F"
                                : t === "ferias"
                                  ? "Fé"
                                  : "·"}
                            {c?.manual && (
                              <span className="absolute top-0.5 right-0.5 size-1.5 rounded-full bg-blue-600" />
                            )}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr>
                  <td className="sticky left-0 bg-[#F9FAFB] p-2 font-semibold">Pessoas na loja</td>
                  {dias.map((d, i) => (
                    <td
                      key={i}
                      className={cn(
                        "bg-[#F9FAFB] text-center font-semibold h-8",
                        cobertura[i] < min && "bg-amber-50 text-amber-700",
                      )}
                    >
                      {cobertura[i]}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </V2Card>
      )}

      {lista.length > 0 && (
        <V2Card title="Folgas fixas de cada pessoa">
          <div className="space-y-1">
            {lista.map((f) => (
              <div
                key={f.id}
                className="flex flex-wrap items-center justify-between gap-3 py-2 border-b last:border-0"
              >
                <div className="min-w-44 text-sm">
                  <b>{f.nome}</b>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    checked={f.escala_tipo === "5x2"}
                    onCheckedChange={(v) => alternar(f, v)}
                    aria-label={`Escala 5x2 para ${f.nome}`}
                  />
                  Escala 5x2
                </label>
                <div className="flex gap-1" role="group" aria-label={`Dias de folga de ${f.nome}`}>
                  {DIAS.map((n, i) => (
                    <button
                      key={n}
                      type="button"
                      disabled={f.escala_tipo !== "5x2"}
                      onClick={() => folgaFixa(f, i)}
                      className={cn(
                        "size-9 rounded-md border text-xs disabled:opacity-40",
                        f.escala_folgas?.includes(i) &&
                          "border-[#1A56DB] bg-[#EEF3FF] font-bold text-[#1A44B4]",
                      )}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <Badge variant="outline" className="rounded-full">
                  {f.escala_tipo === "5x2" ? "Automático" : "Sem escala"}
                </Badge>
              </div>
            ))}
            <p className="text-xs text-muted-foreground pt-2">
              Ao escolher as folgas à mão, a escala dos próximos 60 dias é refeita para aquele
              funcionário.
            </p>
          </div>
        </V2Card>
      )}
    </div>
  );
}
