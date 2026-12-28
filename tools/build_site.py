"""把游戏里的核查题、服务卡、旅伴台词导出给介绍网页，并裁一份只含用到的字的像素字体。
用法（在仓库根目录）：python3 tools/build_site.py
游戏里的题目改了以后重新跑一次，网页就会跟着更新。字体需要 pip install fonttools brotli。
"""
import json, re, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / 'site'
load = lambda f: json.load(open(ROOT / 'data' / f, encoding='utf8'))
pick = lambda v: {'zh': v['zh'], 'en': v['en']} if v else None

claims, cards = [], []
for f, city in [('prologue.json', 'before'), ('shanghai.json', 'shanghai'), ('beijing.json', 'beijing'), ('chengdu.json', 'chengdu'), ('chaoshan.json', 'chaoshan'), ('g20.json', 'friends')]:
    d = load(f)
    for k, q in d.get('quizzes', {}).items():
        claims.append({'id': k, 'city': city, 'q': pick(q['question']), 'a': q['answer'], 'folk': q.get('verdict') == 'folk',
                       'why': pick(q['explanation']), 'tip': pick(q.get('tip')), 'src': q['source']['name'], 'url': q['source'].get('url'),
                       'date': (re.search(r'\d{4}-\d\d-\d\d', q['source'].get('checked', '')) or [None])[0]})
    for k, c in d.get('cards', {}).items():
        s = c['source'] if isinstance(c['source'], dict) else {'name': c['source']}
        cards.append({'id': k, 'city': city, 'title': pick(c['title']), 'steps': [pick(x) for x in c.get('steps', [])],
                      'tips': [pick(x) for x in c.get('tips', [])], 'src': s['name'], 'url': s.get('url')})

g = load('g20.json'); r = g['reunion']


def line(c, part, i):
    """旅伴在路上说的话：自我介绍、请玩家查的事、临走时说的那句（后来变成圆桌上的提案）"""
    return pick([x for x in g['dialogues'][f'g20-{c}{part}'] if x.get('speaker') == f'g20-{c}'][i]['text'])


friends = [{'code': c, 'name': pick(next(n for n in g['npcs'] if n['id'] == 'g20-' + c)['name']), 'hi': r['greet'][c],
            'topic': pick(r['ideas'][c]['topic']), 'plan': pick(r['ideas'][c]['plan']), 'idea': pick(r['ideas'][c]['name']), 'title': pick(r['ideas'][c]['title']),
            'intro': line(c, '', 0), 'ask': line(c, '-ask', 0), 'hint': line(c, '-ask', -1)} for c in ['jp', 'us', 'gb', 'de', 'in', 'mx', 'id', 'br']]
(SITE / 'data.js').write_text('// 由 tools/build_site.py 生成，不要手改\nwindow.DATA = ' + json.dumps({'claims': claims, 'cards': cards, 'friends': friends}, ensure_ascii=False, indent=1) + ';\n', encoding='utf8')
print(len(claims), '条说法', len(cards), '张卡', len(friends), '位旅伴')

chars = set(''.join((SITE / f).read_text(encoding='utf8') for f in ['index.html', 'app.js', 'content.js', 'data.js', 'slides.js'])) | set(map(chr, range(32, 127)))
(SITE / '.chars').write_text(''.join(sorted(c for c in chars if c >= ' ')), encoding='utf8')
subprocess.run(['pyftsubset', str(ROOT / 'assets/fonts/fusion-pixel-12px-proportional-zh_hans.ttf'), f'--text-file={SITE / ".chars"}',
                f'--output-file={SITE / "pixel.woff2"}', '--flavor=woff2', '--layout-features=*'], check=True)
(SITE / '.chars').unlink()
print('字体', (SITE / 'pixel.woff2').stat().st_size // 1024, 'KB')
