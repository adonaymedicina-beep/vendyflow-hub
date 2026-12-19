/**
 * PIX no PDV: mostra QR Code e "copia e cola" com o valor da venda,
 * usando a chave PIX configurada em Configurações.
 */
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useTenant } from "@/hooks/use-tenant";
import { gerarPixCopiaECola } from "@/lib/pix";

export function PixPanel({ valorCentavos }: { valorCentavos: number }) {
  const { tenant } = useTenant();
  const pix =
    (
      tenant as {
        settings?: { pix?: { chave?: string; nome?: string; cidade?: string } };
        store_name?: string;
      } | null
    )?.settings?.pix ?? {};
  const loja = (tenant as { store_name?: string } | null)?.store_name ?? "Loja";
  const [qr, setQr] = useState("");
  const codigo = pix.chave
    ? gerarPixCopiaECola({
        chave: pix.chave,
        nome: pix.nome || loja,
        cidade: pix.cidade || "Brasil",
        valorCentavos,
        txid: "PDV",
      })
    : "";

  useEffect(() => {
    if (!codigo) return setQr("");
    QRCode.toDataURL(codigo, { margin: 1, width: 220 })
      .then(setQr)
      .catch(() => setQr(""));
  }, [codigo]);

  if (!pix.chave) {
    return (
      <p className="text-sm text-muted-foreground">
        Cadastre a chave PIX da loja em Configurações para gerar o QR Code aqui.
      </p>
    );
  }
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border p-4">
      {qr && <img src={qr} alt="QR Code PIX" width={220} height={220} />}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() =>
          navigator.clipboard.writeText(codigo).then(() => toast.success("Código PIX copiado"))
        }
      >
        Copiar PIX copia e cola
      </Button>
      <p className="text-xs text-muted-foreground text-center">
        Confira o recebimento no app do banco antes de finalizar a venda.
      </p>
    </div>
  );
}
