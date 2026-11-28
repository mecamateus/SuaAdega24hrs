// "Pix copia e cola" (BR Code estático, padrão EMV do Banco Central) a partir da chave Pix da filial.
// Em produção o gateway devolve um Pix dinâmico (com confirmação automática); este é o fallback
// e o que a demonstração mostra.

const campo = (id: string, valor: string) => id + String(valor.length).padStart(2, "0") + valor;

function crc16(payload: string) {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

const limpar = (s: string, max: number) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9 ]/g, "").toUpperCase().slice(0, max).trim();

export function pixCopiaECola({ chave, valor, nome, cidade, txid }: { chave: string; valor: number; nome: string; cidade: string; txid: string }) {
  const conta = campo("00", "br.gov.bcb.pix") + campo("01", chave);
  const semCrc =
    campo("00", "01") +
    campo("26", conta) +
    campo("52", "0000") +
    campo("53", "986") +
    campo("54", valor.toFixed(2)) +
    campo("58", "BR") +
    campo("59", limpar(nome, 25) || "ADEGA") +
    campo("60", limpar(cidade, 15) || "BRASIL") +
    campo("62", campo("05", txid.replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***")) +
    "6304";
  return semCrc + crc16(semCrc);
}
