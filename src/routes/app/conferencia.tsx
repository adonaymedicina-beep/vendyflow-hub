/**
 * VENDY360-DOC — Conferência de Estoque
 * Arquivo: src/routes/app/conferencia.tsx
 *
 * Contagem cíclica e ajuste de estoque por divergência.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Supabase).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { Scan, CheckCircle2, AlertTriangle, Camera, RotateCcw, X, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { BrowserMultiFormatReader } from "@zxing/browser";

export const Route = createFileRoute("/app/conferencia")({
  component: Conferencia,
});

type ItemConf = {
  produto_id: string;
  variante_id: string;
  nome: string;
  ean: string;
  saldo_atual: number;
  conferido: number;
};

function Conferencia() {
  const { tenantId } = useTenant();
  const [step, setStep] = useState<"init" | "scanning">("init");
  const [items, setItems] = useState<Record<string, ItemConf>>({});
  const [eanManual, setEanManual] = useState("");
  const [scannerActive, setScannerActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const readerRef = useRef<BrowserMultiFormatReader | null>(null);
  const controlsRef = useRef<any>(null);
  const lastScanRef = useRef<{ code: string; t: number }>({ code: "", t: 0 });

  // Start/stop scanner
  useEffect(() => {
    if (!scannerActive || step !== "scanning") return;
    const reader = new BrowserMultiFormatReader();
    readerRef.current = reader;

    reader
      .decodeFromVideoDevice(undefined, videoRef.current!, (result) => {
        if (!result) return;
        const code = result.getText();
        const now = Date.now();
        if (code === lastScanRef.current.code && now - lastScanRef.current.t < 1500) return;
        lastScanRef.current = { code, t: now };
        registerEan(code);
      })
      .then((c) => {
        controlsRef.current = c;
      })
      .catch((e) => {
        toast.error("Câmera indisponível: " + (e?.message || e));
        setScannerActive(false);
      });

    return () => {
      try {
        controlsRef.current?.stop?.();
      } catch {
        // scanner já parado — ignora
      }
      controlsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scannerActive, step]);

  const registerEan = async (ean: string) => {
    if (!tenantId) return;
    const code = ean.trim();
    if (!code) return;

    type Var = { id: string; estoque: number | null; ativo: boolean };
    let produto: { id: string; nome: string; ean: string | null } | null = null;
    let variante: Var | undefined;

    // 1) código da variação (tamanho/cor) = a peça exata
    const { data: vRow } = await supabase
      .from("produto_variantes")
      .select("id, estoque, ativo, produtos(id, nome, ean)")
      .eq("tenant_id", tenantId)
      .eq("ean", code)
      .eq("ativo", true)
      .maybeSingle();
    if (vRow && (vRow as any).produtos) {
      produto = (vRow as any).produtos;
      variante = vRow as unknown as Var;
    } else {
      // 2) código do produto
      const { data: prod, error } = await supabase
        .from("produtos")
        .select("id, nome, ean, produto_variantes(id, estoque, ativo)")
        .eq("tenant_id", tenantId)
        .eq("ean", code)
        .maybeSingle();
      if (error || !prod) {
        toast.error(`Produto não encontrado: ${code}`);
        return;
      }
      produto = prod;
      const ativas = ((prod.produto_variantes ?? []) as Var[]).filter((v) => v.ativo);
      if (ativas.length > 1) {
        toast.error(
          `${prod.nome} tem ${ativas.length} variações: leia a etiqueta do tamanho/cor (cada uma tem seu código).`,
        );
        return;
      }
      variante = ativas[0];
    }
    if (!produto || !variante) {
      toast.error(`Sem variante ativa para: ${produto?.nome ?? code}`);
      return;
    }
    const prodOk = produto;
    const varOk = variante;

    setItems((prev) => {
      const cur = prev[varOk.id];
      if (cur) {
        return { ...prev, [varOk.id]: { ...cur, conferido: cur.conferido + 1 } };
      }
      return {
        ...prev,
        [varOk.id]: {
          produto_id: prodOk.id,
          variante_id: varOk.id,
          nome: prodOk.nome,
          ean: prodOk.ean || code,
          saldo_atual: varOk.estoque ?? 0,
          conferido: 1,
        },
      };
    });
    toast.success(`Bipado: ${prodOk.nome}`);
  };

  const handleStart = () => {
    setStep("scanning");
    setScannerActive(true);
    setItems({});
  };

  const handleFinish = async () => {
    if (!tenantId) return;
    setScannerActive(false);
    const lista = Object.values(items);
    if (lista.length === 0) {
      toast.info("Nenhum item conferido");
      setStep("init");
      return;
    }
    // Ajusta o estoque via RPC (delta por variante, com FOR UPDATE)
    let ajustadas = 0;
    let deltaTotal = 0;
    const falhas: string[] = [];
    for (const it of lista) {
      const { error } = await supabase.rpc("ajustar_estoque_conferencia", {
        _variante_id: it.variante_id,
        _conferido: it.conferido,
        _motivo: `Conferência: ${it.nome} (EAN ${it.ean})`,
      });
      if (error) {
        falhas.push(`${it.nome}: ${error.message}`);
      } else {
        ajustadas += 1;
        deltaTotal += it.conferido - it.saldo_atual;
      }
    }
    if (falhas.length === 0) {
      toast.success(
        `Estoque ajustado em ${ajustadas} variante(s) (delta líquido ${deltaTotal >= 0 ? "+" : ""}${deltaTotal})`,
      );
    } else if (ajustadas > 0) {
      toast.warning(
        `Ajustadas ${ajustadas}, falhas ${falhas.length}: ${falhas.slice(0, 2).join("; ")}`,
      );
    } else {
      toast.error(`Falha ao ajustar estoque: ${falhas.slice(0, 2).join("; ")}`);
    }
    setStep("init");
  };

  const lista = Object.values(items);

  if (step === "init") {
    return (
      <div className="h-[calc(100vh-160px)] flex items-center justify-center animate-in fade-in zoom-in duration-500">
        <Card className="w-full max-w-md border-none shadow-2xl bg-white rounded-[32px] p-8 text-center">
          <div className="w-20 h-20 bg-emerald-50 rounded-3xl flex items-center justify-center mx-auto mb-8 text-emerald-600">
            <Scan className="w-10 h-10" />
          </div>
          <h2 className="text-3xl font-black text-slate-900 mb-2">Conferência</h2>
          <p className="text-slate-500 font-bold mb-8 italic">
            Bipe produtos com a câmera para registrar ajustes de estoque.
          </p>
          <Button
            onClick={handleStart}
            className="w-full h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-lg shadow-lg shadow-blue-100"
          >
            Iniciar Auditoria
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => {
              setScannerActive(false);
              setStep("init");
            }}
            className="h-12 w-12 rounded-xl text-slate-400"
          >
            <RotateCcw className="w-6 h-6" />
          </Button>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Sessão Ativa</h1>
            <p className="text-slate-500 font-bold text-sm">
              {lista.length} produto(s) conferido(s)
            </p>
          </div>
        </div>
        <Button
          onClick={handleFinish}
          className="h-12 px-6 rounded-xl font-black bg-blue-600 text-white shadow-lg shadow-blue-100"
        >
          Finalizar e Ajustar Estoque
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <Card className="border-none shadow-sm bg-slate-900 rounded-[32px] overflow-hidden aspect-video relative">
            <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="w-64 h-64 border-2 border-blue-500 rounded-3xl relative">
                <div className="absolute top-1/2 left-0 w-full h-0.5 bg-blue-500 animate-pulse" />
              </div>
            </div>
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
              <div className="flex items-center gap-2 bg-black/40 backdrop-blur px-3 py-2 rounded-xl">
                <Camera className="w-4 h-4 text-blue-400" />
                <span className="text-[10px] font-black uppercase tracking-widest text-white">
                  {scannerActive ? "Lendo códigos..." : "Câmera pausada"}
                </span>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setScannerActive((v) => !v)}
                className="font-black text-xs uppercase rounded-xl"
              >
                {scannerActive ? "Pausar" : "Retomar"}
              </Button>
            </div>
          </Card>

          <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
            <CardHeader className="p-6 border-b border-slate-50 flex flex-row items-center justify-between gap-4">
              <CardTitle className="text-lg font-black">Itens Conferidos</CardTitle>
              <div className="flex items-center gap-2">
                <Input
                  placeholder="Digitar EAN manual..."
                  value={eanManual}
                  onChange={(e) => setEanManual(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      registerEan(eanManual);
                      setEanManual("");
                    }
                  }}
                  className="w-48 h-10 bg-slate-50 border-none font-bold text-xs"
                />
                <Button
                  variant="outline"
                  onClick={() => {
                    registerEan(eanManual);
                    setEanManual("");
                  }}
                  className="h-10 px-4 rounded-xl font-bold border-slate-100"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[300px]">
                {lista.length === 0 ? (
                  <div className="p-12 text-center text-slate-400 font-bold uppercase text-xs">
                    Aponte a câmera para um código de barras
                  </div>
                ) : (
                  <div className="divide-y divide-slate-50">
                    {lista.map((it) => {
                      const ok = it.conferido === it.saldo_atual;
                      return (
                        <div
                          key={it.produto_id}
                          className="p-6 flex items-center justify-between hover:bg-slate-50"
                        >
                          <div className="flex items-center gap-4">
                            <div
                              className={cn(
                                "w-10 h-10 rounded-xl flex items-center justify-center",
                                ok ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600",
                              )}
                            >
                              {ok ? (
                                <CheckCircle2 className="w-5 h-5" />
                              ) : (
                                <AlertTriangle className="w-5 h-5" />
                              )}
                            </div>
                            <div>
                              <h4 className="font-black text-slate-900">{it.nome}</h4>
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                EAN {it.ean}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-black px-3 py-1 rounded-lg bg-slate-100">
                              {it.conferido}
                            </span>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => setItems(({ [it.produto_id]: _, ...rest }) => rest)}
                              className="h-8 w-8 text-slate-300 hover:text-red-500"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-8">
          <Card className="border-none shadow-sm bg-white rounded-[32px] p-6">
            <h3 className="text-lg font-black mb-6">Resumo</h3>
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-black uppercase tracking-widest">
                  <span className="text-slate-400">Itens distintos</span>
                  <span className="text-blue-600">{lista.length}</span>
                </div>
                <Progress value={Math.min(100, lista.length * 10)} className="h-2 bg-slate-100" />
              </div>
              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 block mb-1">
                  Total bipado
                </span>
                <div className="text-2xl font-black text-emerald-600">
                  {lista.reduce((a, b) => a + b.conferido, 0)}
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
