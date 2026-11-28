// Padroniza imagens de produto sem fundo para a vitrine.
// Uso: node scripts/processar-imagens.mjs <pasta-com-pngs>
// - recorta a área transparente em volta do produto
// - encaixa o produto numa caixa de 860x860, centralizado numa tela 1000x1000 transparente
// - salva em public/produtos/<mesmo-nome>.webp
import { readdirSync } from "node:fs";
import { basename, extname, join } from "node:path";
import sharp from "sharp";

const pasta = process.argv[2];
if (!pasta) {
  console.error("Uso: node scripts/processar-imagens.mjs <pasta>");
  process.exit(1);
}
const saida = new URL("../public/produtos/", import.meta.url).pathname;

for (const arq of readdirSync(pasta).filter((f) => /\.(png|webp)$/i.test(f))) {
  const recortado = await sharp(join(pasta, arq)).ensureAlpha().trim({ threshold: 1 }).toBuffer();
  const produto = await sharp(recortado).resize(860, 860, { fit: "inside" }).toBuffer();
  const nome = basename(arq, extname(arq)) + ".webp";
  await sharp({ create: { width: 1000, height: 1000, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: produto, gravity: "center" }])
    .webp({ quality: 88 })
    .toFile(join(saida, nome));
  console.log("✓", nome);
}
