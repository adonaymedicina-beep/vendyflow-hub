/**
 * Gera o código PIX "copia e cola" (BR Code estático, padrão EMV do Banco Central).
 * Valor em centavos. Funciona com qualquer chave PIX da loja, sem integração externa.
 */

function tlv(id: string, value: string): string {
  return id + String(value.length).padStart(2, "0") + value;
}

export function crc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++)
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

const semAcento = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 ]/g, "")
    .trim();

export interface PixInput {
  chave: string;
  nome: string;
  cidade: string;
  valorCentavos?: number;
  txid?: string;
}

export function gerarPixCopiaECola({ chave, nome, cidade, valorCentavos, txid }: PixInput): string {
  const conta = tlv("00", "br.gov.bcb.pix") + tlv("01", chave.trim());
  let p =
    tlv("00", "01") +
    tlv("26", conta) +
    tlv("52", "0000") +
    tlv("53", "986") +
    (valorCentavos && valorCentavos > 0 ? tlv("54", (valorCentavos / 100).toFixed(2)) : "") +
    tlv("58", "BR") +
    tlv("59", semAcento(nome).slice(0, 25) || "LOJA") +
    tlv("60", semAcento(cidade).slice(0, 15) || "BRASIL") +
    tlv(
      "62",
      tlv(
        "05",
        semAcento(txid ?? "")
          .replace(/ /g, "")
          .slice(0, 25) || "***",
      ),
    );
  p += "6304";
  return p + crc16(p);
}
