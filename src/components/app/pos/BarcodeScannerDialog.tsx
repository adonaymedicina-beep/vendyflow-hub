/**
 * VENDY360 — PDV — Leitor de código de barras
 * Usa @zxing/browser para abrir a câmera (traseira quando disponível) e
 * decodificar EAN/UPC/Code-128. Ao ler, procura no catálogo em memória por
 * `codigo_barras`, `ean` ou `sku` e devolve o produto ao chamador.
 */

import { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, Camera, X } from "lucide-react";
import { toast } from "sonner";
import { useBuscaCodigo } from "@/hooks/use-busca-codigo";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  produtos: any[];
  onMatch: (produto: any, variante?: any | null) => void;
}

export function BarcodeScannerDialog({ open, onOpenChange, produtos, onMatch }: Props) {
  const buscar = useBuscaCodigo();
  const buscarRef = useRef(buscar);
  buscarRef.current = buscar;
  const lendoRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<{ stop: () => void } | null>(null);
  const [status, setStatus] = useState<"idle" | "starting" | "scanning" | "error">("idle");
  const [errMsg, setErrMsg] = useState<string | null>(null);
  // Refs: o efeito da câmera não deve reiniciar a cada renderização do PDV.
  const produtosRef = useRef(produtos);
  const onMatchRef = useRef(onMatch);
  const onOpenRef = useRef(onOpenChange);
  produtosRef.current = produtos;
  onMatchRef.current = onMatch;
  onOpenRef.current = onOpenChange;

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setStatus("starting");
    setErrMsg(null);

    (async () => {
      try {
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        const reader = new BrowserMultiFormatReader();

        if (!navigator.mediaDevices?.getUserMedia)
          throw new Error("Este navegador não permite usar a câmera (precisa de conexão segura)");
        if (cancelled || !videoRef.current) return;

        // facingMode (em vez de listar câmeras): no iPhone a lista vem vazia antes da permissão.
        const controls = await reader.decodeFromConstraints(
          { video: { facingMode: { ideal: "environment" } }, audio: false },
          videoRef.current,
          (result) => {
            if (!result) return;
            const code = result.getText().trim();
            if (!code) return;
            if (lendoRef.current) return;
            lendoRef.current = true;
            buscarRef
              .current(produtosRef.current, code)
              .then((achou) => {
                if (achou) {
                  controls.stop();
                  controlsRef.current = null;
                  onMatchRef.current(achou.produto, achou.variante);
                  onOpenRef.current(false);
                } else {
                  // Feedback discreto — segue lendo
                  toast.error(`Código ${code} não encontrado no catálogo`, { id: `scan-${code}` });
                }
              })
              .catch(() => toast.error("Não foi possível consultar o código agora"))
              .finally(() => {
                lendoRef.current = false;
              });
          },
        );
        controlsRef.current = controls;
        if (cancelled) controls.stop();
        else setStatus("scanning");
      } catch (err: any) {
        console.error("[scanner]", err);
        const msg =
          err?.name === "NotAllowedError"
            ? "Permissão de câmera negada. No iPhone: Ajustes › Safari › Câmera (ou Ajustes › Vendy360) e escolha Permitir."
            : err?.name === "NotFoundError"
              ? "Nenhuma câmera encontrada neste aparelho"
              : err?.message || "Falha ao iniciar a câmera";
        setErrMsg(msg);
        setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
      controlsRef.current?.stop();
      controlsRef.current = null;
    };
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-blue-600" /> Leitor de código de barras
          </DialogTitle>
          <DialogDescription>
            Aponte a câmera para o código do produto. Aceita EAN-13, EAN-8, UPC, Code 128 e QR.
          </DialogDescription>
        </DialogHeader>

        <div className="relative rounded-xl overflow-hidden bg-black aspect-video">
          <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
          {status === "starting" && (
            <div className="absolute inset-0 flex items-center justify-center text-white/80 text-sm gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Iniciando câmera...
            </div>
          )}
          {status === "error" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white text-sm p-4 text-center bg-black/70">
              <X className="w-8 h-8 text-red-400 mb-2" />
              {errMsg}
            </div>
          )}
          {status === "scanning" && (
            <div className="absolute inset-x-8 top-1/2 -translate-y-1/2 h-0.5 bg-red-500/80 shadow-[0_0_12px_rgba(239,68,68,0.8)] pointer-events-none" />
          )}
        </div>

        <div className="flex justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
