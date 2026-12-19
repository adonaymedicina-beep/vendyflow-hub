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
  const [ref, setRef] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [minimo, setMinimo] = useState("2");
  const dias = useMemo(() => {
    const n = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate();
    return Array.from({ length: n }, (_, i) => new Date(ref.getFullYear(), ref.getMonth(), i + 1));
  }, [ref]);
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
    <div className="p-4 md:p-6 space-y-4 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-semibold">Escala de trabalho</h1>
        <p className="text-sm text-muted-foreground">
          Cadastre o funcionário no RH e a escala 5x2 sai sozinha: 5 dias de trabalho e 2 de folga
          por semana. Clique em um dia para trocar entre trabalho e folga.
        </p>
      </div>

      <Card>
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRef(new Date(ref.getFullYear(), ref.getMonth() - 1, 1))}
            >
              ‹
            </Button>
            <div className="font-semibold min-w-36 text-center capitalize">
              {ref.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRef(new Date(ref.getFullYear(), ref.getMonth() + 1, 1))}
            >
              ›
            </Button>
          </div>
          <div className="flex items-center gap-3 flex-wrap text-sm">
            <label className="flex items-center gap-2">
              Mínimo na loja por dia
              <Select value={minimo} onValueChange={setMinimo}>
                <SelectTrigger className="w-16">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1</SelectItem>
                  <SelectItem value="2">2</SelectItem>
                  <SelectItem value="3">3</SelectItem>
                </SelectContent>
              </Select>
            </label>
            <Button size="sm" variant="outline" onClick={gerar}>
              Refazer escala automática
            </Button>
          </div>
        </CardContent>
      </Card>

      {baixos.length > 0 && (
        <Card className="border-amber-500/60">
          <CardContent className="p-3 text-sm">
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
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table
              className="w-full text-xs border-separate border-spacing-0"
              style={{ minWidth: 900 }}
            >
              <thead>
                <tr>
                  <th className="sticky left-0 bg-background text-left p-2 min-w-40 border-b">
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
                    <td className="sticky left-0 bg-background p-2 border-b">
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
                        <td key={k} className="p-0 border-b">
                          <button
                            type="button"
                            disabled={!t || t === "ferias"}
                            onClick={() => t && trocar(f, k, t)}
                            aria-label={`${f.nome}, dia ${d.getDate()}: ${t ?? "sem escala"}`}
                            className={cn(
                              "relative h-9 w-full min-w-7 font-semibold",
                              t === "trabalho" &&
                                "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200",
                              t === "folga" &&
                                "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
                              t === "ferias" &&
                                "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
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
                  <td className="sticky left-0 bg-muted p-2 font-semibold">Pessoas na loja</td>
                  {dias.map((d, i) => (
                    <td
                      key={i}
                      className={cn(
                        "bg-muted text-center font-semibold h-8",
                        cobertura[i] < min && "text-amber-700 bg-amber-100 dark:bg-amber-950",
                      )}
                    >
                      {cobertura[i]}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {lista.length > 0 && (
        <Card>
          <CardContent className="p-4 space-y-1">
            <h2 className="font-semibold text-sm mb-2">Folgas fixas de cada funcionário</h2>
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
                          "bg-amber-100 border-amber-600 text-amber-800 font-bold dark:bg-amber-950 dark:text-amber-200",
                      )}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <Badge variant="outline">
                  {f.escala_tipo === "5x2" ? "Automático" : "Sem escala"}
                </Badge>
              </div>
            ))}
            <p className="text-xs text-muted-foreground pt-2">
              Ao escolher as folgas à mão, a escala dos próximos 60 dias é refeita para aquele
              funcionário.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
