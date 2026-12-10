"""打包线上版：只复制游戏运行要用的文件到一个文件夹，像素字体只留游戏里用到的字。

用法：python3 tools/build_site.py 输出文件夹
需要 fontTools（pip install fonttools）。不会带上 research/、docs/、README、旧的上海地图、测试页。
"""
import glob, os, shutil, subprocess, sys

OUT = sys.argv[1] if len(sys.argv) > 1 else 'site'
FONT = 'assets/fonts/fusion-pixel-12px-proportional-zh_hans.ttf'
SUB = 'assets/fonts/fusion-pixel-subset.ttf'

files = subprocess.run(['git', 'ls-files', '-z', 'index.html', 'lib', 'src', 'data', 'assets'],
                       capture_output=True, text=True, check=True).stdout.split('\0')
files = [f for f in files if f]
skip = lambda f: (f.startswith('assets/maps/shanghai/') or os.path.basename(f).lower().startswith('readme')
                  or 'collision_check' in f or f == FONT
                  or f.count('/') == 1 and f.startswith('assets/'))   # assets 根目录下只有美术规范图，游戏不用
if os.path.exists(OUT):
    for x in os.listdir(OUT):
        if x != '.git':
            p = os.path.join(OUT, x)
            shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
for f in files:
    if skip(f):
        continue
    os.makedirs(os.path.join(OUT, os.path.dirname(f)), exist_ok=True)
    shutil.copy2(f, os.path.join(OUT, f))

# 字体子集：游戏文字里出现过的字 + ASCII + 常用符号（玩家输入的生僻字会退回系统字体）
chars = set(map(chr, range(0x20, 0x7f))) | set('•…—–·“”‘’¥°×←↑→↓▾▸▶◀✓✗')
for f in glob.glob('src/*.js') + glob.glob('data/*.json') + ['index.html'] + glob.glob('assets/**/*.json', recursive=True):
    chars |= set(open(f, encoding='utf-8').read())
txt = os.path.join(OUT, '_chars.txt')
open(txt, 'w', encoding='utf-8').write(''.join(sorted(c for c in chars if ord(c) >= 0x20)))
subprocess.run(['pyftsubset', FONT, f'--text-file={txt}', f'--output-file={os.path.join(OUT, SUB)}', "--layout-features=*"], check=True)
os.remove(txt)
idx = os.path.join(OUT, 'index.html')
html = open(idx, encoding='utf-8').read().replace(FONT, SUB)
open(idx, 'w', encoding='utf-8').write(html)
grep_js = [os.path.join(OUT, 'src', x) for x in os.listdir(os.path.join(OUT, 'src'))]
for j in grep_js:
    s = open(j, encoding='utf-8').read()
    if FONT in s:
        open(j, 'w', encoding='utf-8').write(s.replace(FONT, SUB))
open(os.path.join(OUT, '.nojekyll'), 'w').close()
print('done:', OUT)
