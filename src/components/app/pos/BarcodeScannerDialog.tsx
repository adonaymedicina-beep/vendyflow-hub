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
import { Loader2, Camera, X, ImagePlus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useBuscaCodigo } from "@/hooks/use-busca-codigo";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  produtos: any[];
  onMatch: (produto: any, variante?: any | null) => void;
}

export async function dicasDeLeitura() {
  const { DecodeHintType, BarcodeFormat } = await import("@zxing/library");
  const dicas = new Map<any, any>();
  dicas.set(DecodeHintType.POSSIBLE_FORMATS, [
    BarcodeFormat.EAN_13,
    BarcodeFormat.EAN_8,
    BarcodeFormat.UPC_A,
    BarcodeFormat.UPC_E,
    BarcodeFormat.CODE_128,
    BarcodeFormat.QR_CODE,
  ]);
  dicas.set(DecodeHintType.TRY_HARDER, true);
  return dicas;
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
  const [manual, setManual] = useState("");
  const [lendoFoto, setLendoFoto] = useState(false);
  const fotoInput = useRef<HTMLInputElement>(null);
  // Refs: o efeito da câmera não deve reiniciar a cada renderização do PDV.
  const produtosRef = useRef(produtos);
  const onMatchRef = useRef(onMatch);
  const onOpenRef = useRef(onOpenChange);
  produtosRef.current = produtos;
  onMatchRef.current = onMatch;
  onOpenRef.current = onOpenChange;

  /** Procura o código no catálogo. Devolve true se achou e já entregou ao PDV. */
  const tratarCodigo = async (code: string): Promise<boolean> => {
    try {
      const achou = await buscarRef.current(produtosRef.current, code);
      if (achou) {
        controlsRef.current?.stop();
        controlsRef.current = null;
        onMatchRef.current(achou.produto, achou.variante);
        onOpenRef.current(false);
        return true;
      }
      toast.error(`Código ${code} não encontrado no catálogo`, { id: `scan-${code}` });
    } catch {
      toast.error("Não foi possível consultar o código agora");
    }
    return false;
  };

  /** Foto do código (câmera do iPhone foca melhor que o vídeo ao vivo). */
  const lerFoto = async (arquivo: File) => {
    setLendoFoto(true);
    const url = URL.createObjectURL(arquivo);
    try {
      const { BrowserMultiFormatReader } = await import("@zxing/browser");
      const reader = new BrowserMultiFormatReader(await dicasDeLeitura());
      const r = await reader.decodeFromImageUrl(url);
      const code = r.getText().trim();
      if (code) await tratarCodigo(code);
    } catch {
      toast.error("Não consegui ler o código na foto. Chegue mais perto e tente de novo.");
    } finally {
      URL.revokeObjectURL(url);
      setLendoFoto(false);
      if (fotoInput.current) fotoInput.current.value = "";
    }
  };

  useEffect(() => {
    if (!open) return;
    setManual("");
    let cancelled = false;
    setStatus("starting");
    setErrMsg(null);

    (async () => {
      try {
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        // só os formatos de etiqueta + "esforço máximo" + leitura a cada 120 ms
        const reader = new BrowserMultiFormatReader(await dicasDeLeitura(), {
          delayBetweenScanAttempts: 120,
          delayBetweenScanSuccess: 400,
        });

        if (!navigator.mediaDevices?.getUserMedia)
          throw new Error("Este navegador não permite usar a câmera (precisa de conexão segura)");
        if (cancelled || !videoRef.current) return;

        // facingMode (em vez de listar câmeras): no iPhone a lista vem vazia antes da permissão.
        const controls = await reader.decodeFromConstraints(
          {
            video: {
              facingMode: { ideal: "environment" },
              // imagem grande: o código da etiqueta é pequeno no quadro
              width: { ideal: 1920 },
              height: { ideal: 1080 },
            },
            audio: false,
          },
          videoRef.current,
          (result) => {
            if (!result) return;
            const code = result.getText().trim();
            if (!code || lendoRef.current) return;
            lendoRef.current = true;
            void tratarCodigo(code).finally(() => {
              lendoRef.current = false;
            });
          },
        );
        controlsRef.current = controls;
        if (cancelled) controls.stop();
        else {
          setStatus("scanning");
          // foco contínuo, quando o aparelho deixa (o iPhone ignora)
          try {
            const track = (videoRef.current?.srcObject as MediaStream | null)?.getVideoTracks()[0];
            await track?.applyConstraints({ advanced: [{ focusMode: "continuous" } as any] });
          } catch {
            /* sem controle de foco */
          }
        }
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

        <div className="relative rounded-xl overflow-hidden bg-black aspect-[4/3]">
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

        <p className="text-xs text-slate-500">
          Dica: deixe o código inteiro no quadro, com boa luz, a uns 15 cm, e segure firme. Se não
          ler, tire uma foto do código ou digite o número.
        </p>

        <div className="flex gap-2">
          <Input
            value={manual}
            onChange={(e) => setManual(e.target.value.replace(/\s/g, ""))}
            inputMode="numeric"
            placeholder="Digite o código"
            data-testid="scanner-manual"
            onKeyDown={(e) => {
              if (e.key === "Enter" && manual) void tratarCodigo(manual);
            }}
          />
          <Button
            type="button"
            disabled={!manual}
            onClick={() => void tratarCodigo(manual)}
            data-testid="scanner-manual-ok"
          >
            Buscar
          </Button>
        </div>

        <input
          ref={fotoInput}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          data-testid="scanner-foto"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void lerFoto(f);
          }}
        />

        <div className="flex justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={lendoFoto}
            onClick={() => fotoInput.current?.click()}
          >
            {lendoFoto ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <ImagePlus className="w-4 h-4 mr-2" />
            )}
            Tirar foto do código
          </Button>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
