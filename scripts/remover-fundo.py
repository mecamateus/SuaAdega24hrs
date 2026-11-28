"""Remove o fundo de imagens de produto (fundo branco ou qualquer outro) com IA.

Uso:
    pip install "rembg[cpu]"
    python scripts/remover-fundo.py <pasta-entrada> <pasta-saida>

Depois rode: npm run imagens -- <pasta-saida>
Remove também prefixos numéricos do nome ("28-vodka-smirnoff-998ml.png" -> "vodka-smirnoff-998ml.png").
"""
import os
import re
import sys

from PIL import Image
from rembg import new_session, remove

entrada, saida = sys.argv[1], sys.argv[2]
os.makedirs(saida, exist_ok=True)
sessao = new_session("isnet-general-use")  # lida bem com vidro transparente

for arq in sorted(os.listdir(entrada)):
    if not arq.lower().endswith((".png", ".jpg", ".jpeg", ".webp")):
        continue
    img = Image.open(os.path.join(entrada, arq)).convert("RGB")
    recorte = remove(img, session=sessao, post_process_mask=True)
    nome = re.sub(r"^\d+-", "", os.path.splitext(arq)[0]) + ".png"
    recorte.save(os.path.join(saida, nome))
    print("✓", nome)
