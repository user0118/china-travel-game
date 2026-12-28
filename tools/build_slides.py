"""把答辩 PPT（先导出成 PDF）转成介绍网页「答辩 PPT」那一页用的图。
用法（在仓库根目录）：
  python3 tools/build_slides.py 答辩.pdf --film 2                  最终版
  python3 tools/build_slides.py 答辩.pdf --film 2 --draft 2026-12-24   不是最终版，页面上会写明日期
--film 是放宣传片的那一页（PDF 里视频是空的，网页会在这一页直接放宣传片）。
跑完再跑一次 python3 tools/build_site.py。需要 poppler 和 pip install pillow。
"""
import argparse, json, subprocess, tempfile
from pathlib import Path
from PIL import Image

a = argparse.ArgumentParser(); a.add_argument('pdf'); a.add_argument('--film', type=int, default=0); a.add_argument('--draft', default='')
o = a.parse_args(); out = Path(__file__).resolve().parent.parent / 'site'; (out / 'slides').mkdir(exist_ok=True)
for f in (out / 'slides').glob('*.webp'): f.unlink()
with tempfile.TemporaryDirectory() as d:
    subprocess.run(['pdftoppm', '-scale-to-x', '1440', '-scale-to-y', '-1', '-png', o.pdf, d + '/p'], check=True)
    pages = sorted(Path(d).glob('p-*.png'))
    for i, p in enumerate(pages, 1):
        im = Image.open(p).convert('RGB'); im.save(out / 'slides' / f'{i:02d}.webp', quality=82, method=6)
        im.resize((240, round(240 * im.height / im.width))).save(out / 'slides' / f't{i:02d}.webp', quality=70)
(out / 'slides.js').write_text('// 由 tools/build_slides.py 生成，不要手改\nwindow.SLIDES = ' + json.dumps({'n': len(pages), 'film': o.film, 'draft': o.draft}) + ';\n', encoding='utf8')
print(len(pages), '页', sum(f.stat().st_size for f in (out / 'slides').glob('*')) // 1024, 'KB')
