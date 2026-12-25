// 检查用的快捷入口（12/22 vv）：连按三下 ~ 键（Tab 上面那个），或网址加 ?check，打开「检查菜单」，直接跳到想看的地方。
//   手机没有键盘：点画面左边的「章节」按钮（touch.js，12/25 vv）
//   检查模式里的存档、试玩记录、小游戏记录都只放在内存里，关掉就没了；玩家真正的存档不动。声音和语言设置照常存。
//   这个文件要在 main.js 里第一个 import（别的文件读存档之前就要换好）
const Q = new URLSearchParams(location.search);
export const CHECK = Q.get('check') || '';   // reunion8 / reunion3 / reunion1 / reunion0 / report / buddies / data / card / zone / photo / fair / guandan
const CODES = ['jp', 'us', 'gb', 'de', 'in', 'mx', 'id', 'br'];
const some = { reunion3: ['gb', 'de', 'in'], reunion1: ['jp'], reunion0: [], zone: [] }[CHECK] || CODES;

const seedFlags = () => Object.fromEntries([...some.map(c => ['g20-' + c, true]), ...(CHECK === 'zone' ? [] : [['bj-ticket', true], ['paid-phone', true], ['sh-refund', true], ['enter:ep-yingge', true]])]);

if (CHECK) {
  const mem = new Map(), P = Storage.prototype, get = P.getItem, set = P.setItem, del = P.removeItem;
  const mine = k => /^nianhao_/.test(k) && !/^nianhao_settings/.test(k);
  P.getItem = function (k) { return this === window.localStorage && mine(k) ? (mem.has(k) ? mem.get(k) : null) : get.call(this, k); };
  P.setItem = function (k, v) { if (this === window.localStorage && mine(k)) mem.set(k, String(v)); else set.call(this, k, v); };
  P.removeItem = function (k) { if (this === window.localStorage && mine(k)) mem.delete(k); else del.call(this, k); };
  localStorage.setItem('nianhao_save_v1', JSON.stringify({ zone: 'ep-yingge', state: { flags: seedFlags() },
    profile: { name: 'Alex', zodiac: null, look: { hair: 'short', hairColor: 'darkbrown', skin: 'medium', coat: 'coral' } } }));
}

// 进检查场景前，把旅程补成「差不多都玩过」的样子
export function seedState(S, W) {
  if (!CHECK || S.seeded) return;
  S.seeded = true;
  Object.assign(S.flags, seedFlags());
  if (CHECK === 'zone') return;
  // 主线题都答过，每四题错一题
  Object.keys(W.quizzes).filter(id => W.quizzes[id].answer != null && !/^g20-|bonus/.test(id)).forEach((id, i) => { S.guesses[id] = i % 4 === 3 ? !W.quizzes[id].answer : W.quizzes[id].answer; });
  S.badges = ['shanghai', 'beijing', 'chengdu', 'chaoshan'];
}

// 地图准备好以后直接演那一段；返回 true 表示接手了
let started = false;
export function runCheck(z) {
  if (!CHECK || started) return false;
  started = true;
  const go = { report: () => z.showEnding(), buddies: () => z.showG20Buddies(), data: () => z.showDataStory(0), card: () => z.showShareCard() }[CHECK];
  if (!go && !/^reunion/.test(CHECK)) return false;
  const d = z.W.dialogues['ep-yingge'], at = d.findIndex(s => (go ? s.ending : s.reunion));
  z.time.delayedCall(350, () => { z.W.dialogues['_check'] = d.slice(at); if (!go) return z.play('_check'); z.busy = true; go(); });
  return true;
}

// ---------- 菜单 ----------
const EN = {"结尾": "Ending", "庙会（旅伴全部解锁）": "Fair (all buddies unlocked)", "从某个场景开始玩": "Start from a place", "团聚（8 位都帮过）": "Reunion (8 buddies)", "团聚（3 位）": "Reunion (3)", "团聚（1 位）": "Reunion (1)", "一位都没帮过": "Reunion (nobody)", "核查报告": "Fact-check report", "我的 G20 旅伴": "My G20 buddies", "数据故事": "Data story", "旅行者卡片": "Traveler card", "四宫格照相亭": "Photo booth", "庙会大厅": "Fair", "掼蛋": "Guandan", "边检": "Border check", "上海机场": "Shanghai airport", "豫园": "Yuyuan Garden", "退税点": "Tax refund", "北京庙会门口": "Beijing fair gate", "年货街": "Fair street", "丰台站": "Fengtai station", "武侯祠庙会": "Wuhou Shrine fair", "熊猫灯会": "Panda lanterns", "川菜馆": "Sichuan restaurant", "潮汕老街": "Chaoshan old street", "民宿": "Guesthouse", "年夜饭": "New Year's Eve dinner", "初一街头": "New Year morning", "英歌舞": "Yingge dance"};   // 英文界面时的名字
const tr = t => (window.__NH_ZH ? t : EN[t] || t);
const ITEMS = [
  ['结尾', [['团聚（8 位都帮过）', 'check=reunion8&zone=ep-yingge'], ['团聚（3 位）', 'check=reunion3&zone=ep-yingge'], ['团聚（1 位）', 'check=reunion1&zone=ep-yingge'], ['一位都没帮过', 'check=reunion0&zone=ep-yingge'],
    ['核查报告', 'check=report&zone=ep-yingge'], ['我的 G20 旅伴', 'check=buddies&zone=ep-yingge'], ['数据故事', 'check=data&zone=ep-yingge'], ['旅行者卡片', 'check=card&zone=ep-yingge']]],
  ['庙会（旅伴全部解锁）', [['四宫格照相亭', 'check=photo&game=photo'], ['庙会大厅', 'check=fair&fair'], ['掼蛋', 'check=guandan&game=guandan']]],
  ['从某个场景开始玩', [['边检', 'sh-border'], ['上海机场', 'sh-airport'], ['豫园', 'sh-yuyuan'], ['退税点', 'sh-taxrefund'], ['北京庙会门口', 'bj-gate'], ['年货街', 'bj-street'], ['丰台站', 'bj-fengtai'],
    ['武侯祠庙会', 'cd-fair'], ['熊猫灯会', 'cd-lantern'], ['川菜馆', 'cd-restaurant'], ['潮汕老街', 'cs-street'], ['民宿', 'cs-guesthouse'], ['年夜饭', 'cs-dinner'], ['初一街头', 'ep-morning'], ['英歌舞', 'ep-yingge']].map(([n, z]) => [n, 'check=zone&zone=' + z])]
];
let box = null;
function closeMenu() {
  if (!box) return;
  box.remove(); box = null;
  setTimeout(() => { const g = window.__game; if (g && !box) g.input.enabled = true; }, 120);   // 等这一下点击过去，免得按到底下的按钮
}
export function openMenu() {
  if (box || document.querySelector('.nhb')) return;
  if (window.__game) window.__game.input.enabled = false;
  box = document.createElement('div');
  box.id = 'nh-check';
  box.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(40,20,14,.78);display:flex;align-items:center;justify-content:center;font-family:FusionPixel,"Microsoft YaHei","PingFang SC",sans-serif;color:#4A2414';
  const p = document.createElement('div');
  p.style.cssText = 'background:#FCEBC8;border:4px solid #7A3A1C;border-radius:10px;padding:18px 22px;width:min(760px,94vw);max-height:92vh;overflow:auto;box-sizing:border-box';
  const add = (tag, text, css, to = p) => { const e = document.createElement(tag); e.textContent = text; e.style.cssText = css; to.append(e); return e; };
  const button = 'font:inherit;font-size:15px;display:inline-block;margin:0 8px 8px 0;padding:7px 12px;background:#F4C04E;border:0;border-bottom:3px solid #B9791E;border-radius:6px;color:#4A2414;text-decoration:none;cursor:pointer';
  add('div', window.__NH_ZH ? '选章节' : 'Chapters', 'font-size:22px;font-weight:bold');
  add('div', window.__NH_ZH ? '点一个就跳过去。这里玩的不会存进你的存档。' : 'Tap one to jump there. This does not change your saved game.', 'font-size:14px;margin:2px 0 10px');
  ITEMS.forEach(([title, list]) => {
    add('div', tr(title), 'font-size:15px;font-weight:bold;margin:8px 0 6px');
    const row = add('div', '', '');
    list.forEach(([n, q]) => { add('a', tr(n), button, row).href = location.pathname + '?' + q; });
  });
  const foot = add('div', '', 'margin-top:12px;border-top:2px solid #D9B98A;padding-top:12px');
  add('button', window.__NH_ZH ? '关掉菜单' : 'Close', button + ';background:#fff6e2', foot).onclick = closeMenu;
  if (location.search) add('a', window.__NH_ZH ? '回正常游戏' : 'Back to the game', button + ';background:#fff6e2', foot).href = location.pathname;
  box.append(p);
  document.body.append(box);
}
let hits = [];
window.addEventListener('keydown', e => {
  if (box) { e.stopPropagation(); if (e.key === 'Escape') closeMenu(); return; }
  if (e.code !== 'Backquote' || e.repeat || /^(INPUT|TEXTAREA)$/.test((e.target || {}).tagName || '')) return;
  hits = [...hits.filter(t => Date.now() - t < 1200), Date.now()];
  if (hits.length >= 3) { hits = []; openMenu(); }
}, true);
if (Q.has('check') && !CHECK) window.addEventListener('load', openMenu);
