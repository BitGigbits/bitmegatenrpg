"""Recorta o fundo de imagens de demônio com IA (rembg), sem mandar nada para a internet.

Uso (no PowerShell, dentro da pasta MegaTen):
    tools\recortar.cmd imagem.png                    -> cria imagem_recortada.png ao lado
    tools\recortar.cmd pasta_com_imagens             -> recorta todas (png, jpg, webp) para pasta_com_imagens\recortadas
    tools\recortar.cmd imagem.png -m isnet-anime     -> escolhe o modelo

Modelos:
    birefnet-general  (padrão) o mais preciso, bom em bordas finas (lança, capa, garras, cabelo)
    isnet-anime       feito para desenho e ilustração
Cada modelo é baixado uma vez na primeira vez que for usado e fica guardado em ~/.u2net.

Depois é só subir a imagem recortada na ficha do demônio (FOTO (ARQUIVO)).
"""
import argparse
import sys
from pathlib import Path

from PIL import Image
from rembg import new_session, remove

EXTS = {'.png', '.jpg', '.jpeg', '.webp', '.bmp'}


def recortar(src: Path, dst: Path, session, alpha_matting: bool) -> None:
    img = Image.open(src).convert('RGBA')
    out = remove(img, session=session, alpha_matting=alpha_matting,
                 alpha_matting_foreground_threshold=240, alpha_matting_background_threshold=15, alpha_matting_erode_size=8)
    bbox = out.getbbox()  # corta a sobra transparente em volta
    if bbox:
        out = out.crop(bbox)
    dst.parent.mkdir(parents=True, exist_ok=True)
    out.save(dst)
    print(f'ok  {src.name} -> {dst}')


def main() -> int:
    ap = argparse.ArgumentParser(description='Recorta o fundo de imagens com rembg.')
    ap.add_argument('entrada', help='arquivo de imagem ou pasta')
    ap.add_argument('-m', '--modelo', default='birefnet-general', help='birefnet-general (padrão) ou isnet-anime')
    ap.add_argument('-o', '--saida', help='arquivo ou pasta de saída')
    ap.add_argument('--matting', action='store_true', help='suaviza a borda (mais lento)')
    a = ap.parse_args()
    src = Path(a.entrada)
    if not src.exists():
        print(f'não achei: {src}')
        return 1
    session = new_session(a.modelo)
    if src.is_dir():
        files = [f for f in sorted(src.iterdir()) if f.suffix.lower() in EXTS]
        out_dir = Path(a.saida) if a.saida else src / 'recortadas'
        for f in files:
            recortar(f, out_dir / (f.stem + '.png'), session, a.matting)
    else:
        dst = Path(a.saida) if a.saida else src.with_name(src.stem + '_recortada.png')
        recortar(src, dst, session, a.matting)
    return 0


if __name__ == '__main__':
    sys.exit(main())
