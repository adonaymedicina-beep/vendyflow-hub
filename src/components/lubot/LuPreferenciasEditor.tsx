/**
 * VENDY360-DOC — Editor de preferências da Lu
 * Arquivo: src/components/lubot/LuPreferenciasEditor.tsx
 *
 * Componente reutilizado no Sheet dentro do chat e na página de configurações.
 */

import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Loader2, Sparkles, Info } from "lucide-react";
import { toast } from "sonner";
import { getPreferenciaLu, salvarPreferenciaLu } from "@/lib/lubot/preferencias.functions";

interface Props {
  escopo?: "pessoal" | "tenant";
  onSaved?: () => void;
}

export function LuPreferenciasEditor({ escopo = "pessoal", onSaved }: Props) {
  const get = useServerFn(getPreferenciaLu);
  const save = useServerFn(salvarPreferenciaLu);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["lu-pref"],
    queryFn: async () => (await get({} as any)) as any,
  });

  const [modo, setModo] = useState<"auto" | "manual">("auto");
  const [ativos, setAtivos] = useState<string[]>([]);
  const [ocultos, setOcultos] = useState<string[]>([]);

  useEffect(() => {
    if (!data) return;
    const src = escopo === "tenant" ? data.default_tenant : data.pessoal || data.default_tenant;
    setModo((src?.modo as any) || "auto");
    setAtivos(src?.widgets_ativos || []);
    setOcultos(src?.widgets_ocultos || []);
  }, [data, escopo]);

  const mut = useMutation({
    mutationFn: async () =>
      (await save({
        data: { escopo, modo, widgets_ativos: ativos, widgets_ocultos: ocultos },
      })) as any,
    onSuccess: (res: any) => {
      if (res?.error) return toast.error(res.error);
      toast.success("Preferências salvas");
      qc.invalidateQueries({ queryKey: ["lu-pref"] });
      qc.invalidateQueries({ queryKey: ["lu-insights"] });
      onSaved?.();
    },
  });

  if (isLoading)
    return (
      <div className="p-6 flex justify-center">
        <Loader2 className="animate-spin" />
      </div>
    );
  if ((data as any)?.error)
    return <p className="text-sm text-red-600 p-4">{(data as any).error}</p>;

  const catalogo = (data as any)?.catalogo || [];
  const isAdmin = (data as any)?.is_admin;

  return (
    <div className="space-y-5">
      {escopo === "tenant" && !isAdmin && (
        <div className="flex gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-sm">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          Só o dono/admin da loja pode alterar o padrão.
        </div>
      )}

      <div className="flex items-start justify-between gap-4 p-4 rounded-xl border bg-violet-50/50">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-4 h-4 text-violet-600" />
            <p className="font-bold text-slate-900">Deixar a Lu decidir sozinha</p>
          </div>
          <p className="text-xs text-slate-600">
            A Lu observa suas perguntas e prioriza os insights mais úteis pra você. Recomendado.
          </p>
        </div>
        <Switch checked={modo === "auto"} onCheckedChange={(v) => setModo(v ? "auto" : "manual")} />
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-bold text-slate-900">
            {modo === "manual" ? "Selecione os widgets" : "Widgets disponíveis"}
          </p>
          <Badge variant="outline" className="text-xs">
            {modo === "auto" ? "Automático" : `${ativos.length} de ${catalogo.length}`}
          </Badge>
        </div>

        <div className="space-y-2">
          {catalogo.map((w: any) => {
            const isAtivo = ativos.includes(w.slug);
            const isOculto = ocultos.includes(w.slug);
            return (
              <label
                key={w.slug}
                className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition ${
                  isAtivo && modo === "manual"
                    ? "border-violet-300 bg-violet-50/50"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                {modo === "manual" ? (
                  <Checkbox
                    checked={isAtivo}
                    onCheckedChange={(c) => {
                      if (c) setAtivos([...ativos, w.slug]);
                      else setAtivos(ativos.filter((s) => s !== w.slug));
                    }}
                    className="mt-0.5"
                  />
                ) : (
                  <div
                    className={`mt-1 w-2 h-2 rounded-full ${isOculto ? "bg-slate-300" : "bg-emerald-500"}`}
                  />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-sm text-slate-900">{w.label}</p>
                    <Badge variant="secondary" className="text-[10px] py-0 px-1.5">
                      {w.categoria}
                    </Badge>
                    {isOculto && (
                      <Badge variant="destructive" className="text-[10px] py-0 px-1.5">
                        oculto
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{w.descricao}</p>
                </div>
                {isOculto && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={(e) => {
                      e.preventDefault();
                      setOcultos(ocultos.filter((s) => s !== w.slug));
                    }}
                    className="text-xs h-7"
                  >
                    Reexibir
                  </Button>
                )}
              </label>
            );
          })}
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2 border-t">
        <Button
          onClick={() => mut.mutate()}
          disabled={mut.isPending || (escopo === "tenant" && !isAdmin)}
        >
          {mut.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
          Salvar preferências
        </Button>
      </div>
    </div>
  );
}
