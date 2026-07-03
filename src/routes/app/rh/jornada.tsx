/**
 * VENDY360-DOC — Jornada da Empresa
 * Arquivo: src/routes/app/rh/jornada.tsx
 *
 * Configuração da jornada padrão da empresa (base do cálculo de horas
 * extras e descontos de atraso na folha).
 */

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  IconCalendarTime,
  IconClock,
  IconDeviceFloppy,
  IconInfoCircle,
} from "@tabler/icons-react";

export const Route = createFileRoute("/app/rh/jornada")({
  component: JornadaConfigPage,
});

const PRIMARY = "#4F3EF5";
const SURFACE = "#EEEDFE";
const TEXT = "#3C3489";
const SUCCESS = "#0F6E56";

interface JornadaCfg {
  horario_entrada: string;
  horario_saida: string;
  minutos_almoco: number;
  tolerancia_minutos: number;
  percentual_hora_extra: number;
}

const DEFAULTS: JornadaCfg = {
  horario_entrada: "08:00",
  horario_saida: "18:00",
  minutos_almoco: 60,
  tolerancia_minutos: 10,
  percentual_hora_extra: 50,
};

function toHHMM(t: string) {
  // Normalize "08:00:00" -> "08:00"
  if (!t) return "";
  const [h, m] = t.split(":");
  return `${h.padStart(2, "0")}:${(m ?? "00").padStart(2, "0")}`;
}

function minutosEntre(entrada: string, saida: string) {
  if (!entrada || !saida) return 0;
  const [he, me] = entrada.split(":").map((n) => parseInt(n, 10));
  const [hs, ms] = saida.split(":").map((n) => parseInt(n, 10));
  if ([he, me, hs, ms].some((n) => Number.isNaN(n))) return 0;
  return Math.max(0, hs * 60 + ms - (he * 60 + me));
}

function JornadaConfigPage() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();
  const [form, setForm] = useState<JornadaCfg>(DEFAULTS);

  const { data, isLoading } = useQuery({
    queryKey: ["rh_jornada_config", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("rh_jornada_config" as any)
        .select("horario_entrada, horario_saida, minutos_almoco, tolerancia_minutos, percentual_hora_extra")
        .eq("tenant_id", tenantId!)
        .maybeSingle();
      if (error) throw error;
      return data as any as JornadaCfg | null;
    },
  });

  useEffect(() => {
    if (data) {
      setForm({
        horario_entrada: toHHMM(data.horario_entrada) || DEFAULTS.horario_entrada,
        horario_saida: toHHMM(data.horario_saida) || DEFAULTS.horario_saida,
        minutos_almoco: Number(data.minutos_almoco ?? DEFAULTS.minutos_almoco),
        tolerancia_minutos: Number(data.tolerancia_minutos ?? DEFAULTS.tolerancia_minutos),
        percentual_hora_extra: Number(data.percentual_hora_extra ?? DEFAULTS.percentual_hora_extra),
      });
    }
  }, [data]);

  const jornadaEsperadaMin = useMemo(() => {
    const bruto = minutosEntre(form.horario_entrada, form.horario_saida);
    return Math.max(0, bruto - (form.minutos_almoco || 0));
  }, [form.horario_entrada, form.horario_saida, form.minutos_almoco]);

  const jornadaEsperadaHoras = (jornadaEsperadaMin / 60).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const salvar = useMutation({
    mutationFn: async () => {
      if (!tenantId) throw new Error("Sem tenant");
      const payload = {
        tenant_id: tenantId,
        horario_entrada: form.horario_entrada,
        horario_saida: form.horario_saida,
        minutos_almoco: Math.max(0, Math.round(form.minutos_almoco || 0)),
        tolerancia_minutos: Math.max(0, Math.round(form.tolerancia_minutos || 0)),
        percentual_hora_extra: Math.max(0, Math.round(form.percentual_hora_extra || 0)),
        updated_at: new Date().toISOString(),
      };
      const { error } = await supabase
        .from("rh_jornada_config" as any)
        .upsert(payload, { onConflict: "tenant_id" });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Jornada da empresa atualizada");
      qc.invalidateQueries({ queryKey: ["rh_jornada_config", tenantId] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Erro ao salvar"),
  });

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6" style={{ color: TEXT }}>
      <div className="flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ background: SURFACE, color: PRIMARY }}
        >
          <IconCalendarTime size={22} stroke={1.75} />
        </div>
        <div>
          <h1 className="text-xl font-semibold" style={{ color: TEXT }}>
            Jornada da empresa
          </h1>
          <p className="text-xs" style={{ color: TEXT, opacity: 0.7 }}>
            Base do cálculo de horas extras e descontos de atraso na folha.
          </p>
        </div>
      </div>

      <Card className="border" style={{ borderColor: SURFACE }}>
        <CardHeader>
          <CardTitle className="text-base font-semibold" style={{ color: TEXT }}>
            Horários e regras
          </CardTitle>
          <CardDescription className="text-xs">
            Cada funcionário pode ter uma jornada diária própria na ficha dele, que
            sobrepõe esta configuração.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold" style={{ color: TEXT }}>
                Horário de entrada
              </Label>
              <Input
                type="time"
                value={form.horario_entrada}
                onChange={(e) => setForm((f) => ({ ...f, horario_entrada: e.target.value }))}
                className="text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold" style={{ color: TEXT }}>
                Horário de saída
              </Label>
              <Input
                type="time"
                value={form.horario_saida}
                onChange={(e) => setForm((f) => ({ ...f, horario_saida: e.target.value }))}
                className="text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold" style={{ color: TEXT }}>
                Duração do almoço (minutos)
              </Label>
              <Input
                type="number"
                min={0}
                step={5}
                value={form.minutos_almoco}
                onChange={(e) =>
                  setForm((f) => ({ ...f, minutos_almoco: parseInt(e.target.value || "0", 10) }))
                }
                className="text-xs"
              />
              <p className="text-[12px]" style={{ opacity: 0.6 }}>
                Ex.: 60 = 1h de almoço.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold" style={{ color: TEXT }}>
                Tolerância de atraso (minutos)
              </Label>
              <Input
                type="number"
                min={0}
                step={1}
                value={form.tolerancia_minutos}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    tolerancia_minutos: parseInt(e.target.value || "0", 10),
                  }))
                }
                className="text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold" style={{ color: TEXT }}>
                Percentual de hora extra (%)
              </Label>
              <Input
                type="number"
                min={0}
                step={1}
                value={form.percentual_hora_extra}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    percentual_hora_extra: parseInt(e.target.value || "0", 10),
                  }))
                }
                className="text-xs"
              />
              <p className="text-[12px]" style={{ opacity: 0.6 }}>
                Ex.: 50 = hora extra vale 1,5× o valor da hora normal.
              </p>
            </div>
          </div>

          <div
            className="rounded-xl p-4 flex items-center gap-3"
            style={{ background: SURFACE }}
          >
            <IconClock size={22} stroke={1.75} style={{ color: PRIMARY }} />
            <div className="flex-1">
              <p className="text-xs font-semibold" style={{ color: TEXT }}>
                Jornada diária esperada
              </p>
              <p className="text-xs" style={{ color: TEXT, opacity: 0.7 }}>
                (saída − entrada) − almoço
              </p>
            </div>
            <div className="text-lg font-semibold" style={{ color: SUCCESS }}>
              {jornadaEsperadaHoras} h
            </div>
          </div>

          <div className="flex items-start gap-2 text-xs" style={{ color: TEXT, opacity: 0.75 }}>
            <IconInfoCircle size={16} stroke={1.75} className="mt-[2px]" />
            <p>
              Esta jornada é a base do cálculo de horas extras e descontos de atraso
              na folha. Cada funcionário pode ter uma jornada diária própria na ficha
              dele, que sobrepõe esta.
            </p>
          </div>

          <div className="flex justify-end">
            <Button
              onClick={() => salvar.mutate()}
              disabled={salvar.isPending || isLoading || !tenantId}
              className="gap-2 font-semibold text-xs"
              style={{ background: PRIMARY, color: "white" }}
            >
              <IconDeviceFloppy size={16} stroke={1.75} />
              {salvar.isPending ? "Salvando..." : "Salvar jornada"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
