// 《年好！》  B 的新界面（beijing_v2，12-09）
//
// 所有底图都在 assets/beijing_v2.2/，文字的位置、字号、颜色都写在 beijing_v2.2_layout.json 的 ui / dialog / bonk 里。
// 这里按 B 的 README 叠：场景压暗 → 咩咩身体 → 底图 → 咩咩小手 → 印章 → 文字。
// 按钮画在底图里，点击范围在下面的 BTN 表（从底图上量出来的按钮实际边界）。
//
// 对话步骤里可以用的新写法（写在城市文件的 dialogues 里）：
//   { "screen": "news_flash" }                         直接弹一张界面，按钮或空格继续；可加 "screenText": {"原文字": "新文字"}
//   { "subtitle": {…}, "screen": "chapter_title" }      章节字幕用 B 的全屏图
//   { "notice": {…}, "screen": "notice_temple_fair" }   告示卡
//   { "lucky": "fu" } / { "lucky": { "base": "fu", … } } 吉祥话卡：先问 Why?，再揭晓
//   { "station": true }                                 进站：选证件 → 核验通过
//   { "phone": "signup", "fail": {台词} }               12306 护照注册（第一次名字填错 → 手机顶头）
//   { "phone": "pay", "item": {…}, "amount": 30, "hint": {…} }   扫码付款
// 题目卡、揭晓卡由 quizzes 里的 "card" 决定：{ "claim": "claim_temple_fair", "reveal": "reveal_false" }
// 服务卡：ui 里有 service_<卡片 id> 就用 B 的图。
import { toZh } from './zh_ui.js';
import { tipTitle, claimTitle } from './journal.js';
import { sfx, voFor, voiceVolume, setVoiceVolume, lineSound } from './audio.js';
import { playerPortraitFile } from './create.js';
import { logEvent } from './playlog.js';

const P = 'u2:';   // 纹理名前缀

// 按钮点击范围 [x, y, w, h]（底图上量的）
const BTN = {
  claim: { True: [182, 239, 120, 26], False: [338, 238, 120, 27] },
  service: { save: [391, 317, 106, 16] },
  station_select: { Show: [270, 281, 100, 18], Passport: [198, 146, 74, 92], Phone: [283, 146, 74, 92], 'Bank card': [367, 146, 74, 92] },
  station_done: { Completed: [282, 299, 90, 14] },
  lucky_question: { 'Why?': [354, 203, 140, 26] },
  lucky_fu_reveal: { 'Got it': [370, 237, 108, 16] },
  lucky_fish_reveal: { 'Got it': [370, 243, 108, 16] },
  phrase_xiexie: { Play: [196, 275, 114, 24], 'Got it': [347, 275, 133, 24] },
  reveal_but: { Continue: [337, 293, 108, 16] },
  reveal_false: { Continue: [337, 241, 108, 16] },
  reveal_true: { Continue: [337, 241, 108, 16] },
  news_flash: { 'Got it': [402, 259, 84, 16] },
  badge_collected: { 'Got it': [256, 275, 128, 20] },
  signup: { Verify: [37, 304, 254, 18] },
  signup_ok: { Continue: [47, 286, 234, 22] },
  pay_pay: { Pay: [57, 304, 214, 18] },
  pay_confirm: { 'Confirm payment': [57, 280, 214, 20] },
  pay_paid: { Done: [69, 286, 190, 22] },
  // 上海包（12-10）
  border_check_before: { 'Hand over passport': [494, 313, 120, 16] },
  border_check_stamped: { Continue: [494, 313, 120, 16] },
  wallet_a: { 'Add card': [143, 231, 135, 23], Next: [361, 253, 139, 24] },
  wallet_b: { Verify: [144, 239, 130, 26], OK: [367, 258, 130, 18] },
  news_flash_sh: { 'Got it': [402, 259, 84, 16] },
  tax_shopping: { 'Get tax refund': [253, 288, 137, 18] },
  tax_refund: { Cash: [327, 187, 55, 27], Card: [395, 187, 54, 27], Confirm: [251, 285, 144, 20] },
  service_sh_c1: { save: [391, 317, 106, 16] }
};
// 注册页的姓名栏：[x, y, w, h, 字的 y]
const FIELDS = {
  signup_form: { nationality: [37, 140, 254, 18, 149], surname: [37, 172, 254, 18, 181], given: [37, 204, 254, 18, 213], dob: [37, 268, 254, 18, 277] },
  signup_fail: { nationality: [37, 167, 254, 16, 175], surname: [37, 196, 254, 16, 203], given: [37, 225, 254, 16, 232], dob: [37, 283, 254, 16, 291] }
};
// 揭晓卡上画死的 ✓ / ✗：范围 (84, 192, 22, 16)，TRUE 卡是 ✓、FALSE 卡是 ✗；「有坑」卡的 ✓ 在 y 往上 52 px
const ICON = { x: 84, y: 192, w: 22, h: 16 };
// 咩咩表情：B 的大头像只有 6 种
const MIMI_FACE = { smile: 'smile', curious: 'smile', happy: 'smile', wink: 'wink', deadpan: 'deadpan', surprised: 'surprised', worried: 'worried', bonk: 'bonk' };
// 两部手机并排的界面（钱包）：每部手机的范围
const PHONES = [[101, 40, 212, 280], [327, 40, 212, 280]];
const CITY_LABEL = { shanghai: 'Shanghai', beijing: 'Beijing', chengdu: 'Chengdu', xian: 'Chengdu', chaoshan: 'Chaoshan' };

const en = v => (v == null ? '' : typeof v === 'string' ? v : (v.en ?? v.zh ?? ''));
const zh = v => (v && typeof v === 'object' ? (v.zh ?? '') : '');
const col = c => parseInt(String(c).replace('#', '0x'));
// 对话框：16 px、一页 2 行（B 的设计）。放不下就翻页，但按句子断，不把一句话切在两页中间
const LINE_SIZE = 16, LINE_STEP = 20, LINES = 2;

// ---------- 中文排版（12/17 vv：不要莫名其妙地换行，没位置了才换） ----------
// 标点不放行首：下一行以这些开头时，把上一行最后一个字挪下来
const NO_HEAD = /^[，。！？、；：」』）》〉】…!?,.;:)]/;
export function fixPunct(lines) {
  const out = lines.slice();
  for (let i = 1; i < out.length; i++) {
    if (NO_HEAD.test(out[i]) && out[i - 1].length > 1) {
      out[i] = out[i - 1].slice(-1) + out[i];
      out[i - 1] = out[i - 1].slice(0, -1);
    }
  }
  return out;
}
// 字宽（像素字体：中文一个字 = 字号，英文、数字半个）
const charW = (c, size) => (/[\u2E80-\uFFEF]/.test(c) ? size : size / 2);
const textW = (str, size) => [...str].reduce((a, c) => a + charW(c, size), 0);
// 按宽度断行（中文逐字，英文按空格），再套标点规则
export function wrapZh(str, width, size) {
  const lines = [];
  String(str).split('\n').forEach(par => {
    let cur = '', w = 0;
    const tokens = par.match(/[A-Za-z0-9'’\-]+\s*|\s+|./gu) || [];
    tokens.forEach(tk => {
      const tw = textW(tk, size);
      if (w + tw > width && cur) { lines.push(cur.trimEnd()); cur = ''; w = 0; if (/^\s+$/.test(tk)) return; }
      cur += tk; w += tw;
    });
    lines.push(cur.trimEnd());
  });
  return fixPunct(lines);
}
// B 的版式把英文先拆成好几行（一行一个 text），中文逐行翻译以后也跟着断，明明一行写得下。
// 中文模式下：同一段（x、字号、颜色、对齐一样，上下挨着）合起来按原来最宽那行重新排；行数变少时在原来那块里上下居中。
// 返回 Map：段首序号 → 新的几行 { lines, ys }；段里其他序号 → 'skip'
function zhParagraphs(list, hasOver) {
  const plan = new Map();
  if (!window.__NH_ZH) return plan;
  const same = (a, b) => a.x === b.x && a.size === b.size && a.color === b.color && (a.anchor || '') === (b.anchor || '') && !!a.bold === !!b.bold && !a.rotate && !b.rotate;
  let i = 0;
  while (i < list.length) {
    let j = i;
    while (j + 1 < list.length && same(list[j], list[j + 1]) && list[j + 1].y - list[j].y > 0 && list[j + 1].y - list[j].y <= list[j].size * 1.9) j++;
    const grp = list.slice(i, j + 1);
    const ok = grp.length > 1 && grp.every((t, k) => !hasOver(t, i + k) && typeof t.text === 'string' && toZh(t.text) !== t.text);
    if (ok) {
      const size = grp[0].size;
      const pieces = grp.map(t => toZh(t.text).trim());
      const whole = toZh(grp.map(t => t.text.trim()).join(' '));   // 整句有翻译就用整句
      const zh = whole !== grp.map(t => t.text.trim()).join(' ') ? whole
        : pieces.reduce((a, b) => (a && /[A-Za-z0-9]$/.test(a) && /^[A-Za-z0-9]/.test(b) ? a + ' ' + b : a + b), '');
      const enW = Math.max(...grp.map(t => textW(t.text, size)));   // 原来最宽那行
      let lines;
      if (textW(zh, size) <= enW + size) lines = [zh];   // 一行放得下（最多比英文最宽那行多一个字）就放一行
      else {
        // 先看最宽 enW + 一个字要几行，再把每行排得差不多长（不会最后一行只剩一两个字，也不会顶到旁边的图）
        const n = wrapZh(zh, enW + size, size).length;
        let w = Math.ceil(textW(zh, size) / n);
        lines = wrapZh(zh, w, size);
        while (lines.length > n && w < enW + size) { w += size / 2; lines = wrapZh(zh, w, size); }
        // 要两行时：优先在标点后面断，两行尽量一样长
        if (lines.length === 2) {
          let best = null;
          [...zh].forEach((c, k) => {
            if (!/[，。：；、！？]/.test(c) || k === zh.length - 1) return;
            const a = zh.slice(0, k + 1), b = zh.slice(k + 1);
            if (textW(a, size) > enW + size || textW(b, size) > enW + size) return;
            const d = Math.abs(textW(a, size) - textW(b, size));
            if (!best || d < best.d) best = { d, a, b };
          });
          if (best) lines = [best.a, best.b];
          // 没有标点可断：照英文原来怎么分行就怎么分（每行各自的翻译），每行放得下就用
          else if (pieces.length === 2 && pieces.every(pc => textW(pc, size) <= enW + 2 * size)) lines = pieces;
        }
      }
      const step = (grp[grp.length - 1].y - grp[0].y) / (grp.length - 1);
      const mid = (grp[0].y + grp[grp.length - 1].y) / 2;
      plan.set(i, { lines, ys: lines.map((_, k) => mid + (k - (lines.length - 1) / 2) * step) });
      for (let k = i + 1; k <= j; k++) plan.set(k, 'skip');
    }
    i = j + 1;
  }
  return plan;
}

// 把一句台词分成几页：先按句子，句子太长再按逗号，还不行才按行硬切
function paginate(text, measure, per, cjk) {
  const join = (a, b) => (a ? a + (cjk ? '' : ' ') + b : b);
  const split = (str, re) => str.split(re).map(x => x.trim()).filter(Boolean);
  const sentRe = cjk ? /(?<=[。！？…])/ : /(?<=[.!?…])\s+/;
  const clauseRe = cjk ? /(?<=[，；：、])/ : /(?<=[,;:])\s+/;
  const pages = [];
  const pack = (pieces, fallback) => {
    let cur = '';
    pieces.forEach(pc => {
      const cand = join(cur, pc);
      if (measure(cand).length <= per) { cur = cand; return; }
      if (cur) pages.push(cur);
      cur = '';
      if (measure(pc).length <= per) cur = pc;
      else fallback(pc);
    });
    if (cur) pages.push(cur);
  };
  const hard = pc => {
    const ls = measure(pc);
    for (let i = 0; i < ls.length; i += per) pages.push(ls.slice(i, i + per).join(cjk ? '' : ' '));
  };
  pack(split(text, sentRe), sent => pack(split(sent, clauseRe), hard));
  return pages.length ? pages : [''];
}

// ---------- 读素材（BootScene 调用） ----------
export function loadUi2(scene, json, dir) {
  const files = new Set();
  const walk = v => {
    if (typeof v === 'string') { if (/\.png$/.test(v) && !/[{\s]/.test(v)) files.add(v); }
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(json.ui || Object.fromEntries(Object.entries(json).filter(([, v]) => v && v.layer))); walk(json.dialog); walk(json.bonk); walk(json.portraits);
  // 12/13：ui 外面的卡片底图、每题的揭晓卡底图
  Object.entries(json).forEach(([k, v]) => { if (k !== 'ui' && v && Array.isArray(v.texts) && typeof v.layer === 'string') files.add(v.layer); });
  Object.values(json.cards || {}).forEach(c => { if (c.reveal && typeof c.reveal.layer === 'string') files.add(c.reveal.layer); });
  if (json.data_story && json.data_story.pages) { Object.values(json.data_story.pages).forEach(pg => files.add(pg.layer)); files.add('mimi/mimi_point.png'); }
  if (json.dialog && typeof json.dialog === 'object') {   // 徽章、咩咩探头只在北京包里
    ['shanghai', 'beijing', 'chengdu', 'chaoshan'].forEach(c => { files.add(`badges/badge_${c}.png`); files.add(`badges/badge_${c}_locked.png`); });
    ['L', 'R'].forEach(s => ['wink', 'deadpan', 'curious'].forEach(f => ['body', 'hooves'].forEach(p => files.add(`mimi_peek/mimi_peek${s}_${f}_${p}.png`))));
  }
  files.forEach(f => { if (!scene.textures.exists(P + dir + f)) scene.load.image(P + dir + f, dir + f); });
}

// 把几个包的 ui 合在一起：每个界面记住自己的文件夹（_dir）。同名的界面（比如上海和北京都有 pay_pay），
// 后来的包用「包名/界面名」存，例如 shanghai_v1/pay_pay
export function mergeUi2(world, json, dir) {
  const pack = dir.replace(/\/$/, '').split('/').pop();
  const alias = pack.replace(/\.\d+$/, '');   // shanghai_v1.2 也能用 shanghai_v1/界面名 找到
  world.ui2 = world.ui2 || {};
  // 单独一张卡的文件（比如 service_sh_c1_layout.json）没有 ui 这一层：顶层带 layer 的就当作界面
  const ui = json.ui || Object.fromEntries(Object.entries(json).filter(([, v]) => v && v.layer));
  Object.entries(ui).forEach(([k, v]) => {
    const spec = { ...v, _dir: dir };
    world.ui2[pack + '/' + k] = spec;
    if (alias !== pack) world.ui2[alias + '/' + k] = spec;
    if (!world.ui2[k]) world.ui2[k] = spec;
    // 成都、潮汕的界面写着 same_layout_as（照北京哪一张的版式）：按钮的点击范围也照那一张
    const base = /ui\.(\w+)/.exec(v.same_layout_as || '');
    if (base && BTN[base[1]] && !BTN[k]) {
      BTN[k] = base[1] === 'phrase_xiexie' ? { 'Got it': BTN.phrase_xiexie['Got it'] } : BTN[base[1]];
    }
  });
  // 成都包的服务卡叫 ui.service（B 12/16：cd-c1 就用这张）
  if (/^chengdu/.test(pack) && ui.service && !world.ui2.service_cd_c1) world.ui2.service_cd_c1 = world.ui2[pack + '/service'];
  // 对话框、顶头特效、徽章、咩咩探头这些公用零件以第一个有它们的包（北京）为准
  if (json.dialog && typeof json.dialog === 'object' && !world.dialog2) { world.dialog2 = json.dialog; world.ui2base = dir; }
  // 12/13 的包：ui 外面还有几张卡（service_sh_c1、phrase_nihao、service_cs_c1…），字在 texts 里，
  // 没写 layer 的照 same_layout_as 那张（北京包）的底图和咩咩
  Object.entries(json).forEach(([k, v]) => {
    if (k === 'ui' || !v || typeof v !== 'object' || !Array.isArray(v.texts)) return;
    // 没写 same_layout_as 的服务卡（比如 service_sh_c2）照北京 service_bj_c1 的版式
    const b = (/ui\.(\w+)/.exec(v.same_layout_as || '') || [])[1] || (/^service_/.test(k) && world.ui2.service_bj_c1 ? 'service_bj_c1' : undefined);
    const base = b && world.ui2[b];
    const spec = { ...(base || {}), ...v, text: v.texts, _dir: v.layer ? dir : (base ? base._dir : dir) };
    spec.mimi = base && base.mimi && typeof base.mimi === 'object' ? base.mimi : undefined;
    if (spec.mimi) spec._mimiDir = base._dir;
    world.ui2[k] = spec;
    world.ui2[pack + '/' + k] = spec;
    if (b && BTN[b] && !BTN[k]) BTN[k] = b === 'phrase_xiexie' ? { 'Got it': BTN.phrase_xiexie['Got it'] } : BTN[b];
  });
  // 数据新闻页（潮汕包 12/13：4 页，柱子、页码点都画在图里）
  if (json.data_story && json.data_story.pages) world.dataStory = { ...json.data_story, _dir: dir };
  // 题目卡 / 揭晓卡（12/13 起每题一套）：claim 照北京题目卡只换字，reveal 是新图层
  if (json.cards && typeof json.cards === 'object') {
    world.qcards = world.qcards || {};
    Object.entries(json.cards).forEach(([qid, c]) => { world.qcards[qid] = { ...c, _dir: dir }; });
  }
  if (json.bonk && !world.bonk2) world.bonk2 = json.bonk;
  world.portraitDir = world.portraitDir || {};
  if (json.portraits && typeof json.portraits === 'object') Object.keys(json.portraits).forEach(n => { if (!world.portraitDir[n]) world.portraitDir[n] = dir; });
}

export const Ui2Mixin = {
  // ---------- 小工具 ----------
  tk(spec, file) { return P + spec._dir + file; },        // 某张界面所在包里的图
  // 每座城自己的那一套界面：城市文件里写 "ui": { "chapter_title": "chapter", ... }，北京的界面名换成这座城的
  uiId(id) {
    const city = this.zone && this.zone.city;
    const a = city && this.W.ui2Alias && this.W.ui2Alias[city];
    return (a && a[id]) || id;
  },
  bk(file) { return P + this.W.ui2base + file; },         // 公用零件（北京包）
  u2key(file) { return P + file; },
  // 当前语言：英文模式只显示英文，中文模式显示中文（没有中文就退回英文）
  Lx(v) { return this.S.lang === 'zh' ? (zh(v) || en(v)) : en(v); },
  has2(file) { return this.textures.exists(P + file); },   // file 带包的文件夹

  // 一行字：y 是大写字母的中线；bold = 画两次，第二次 x + 1
  t2(t, over = {}) {
    const o = { ...t, ...over };
    const mk = dx => {
      const tx = this.add.text(o.x + dx, o.y, o.text, { fontFamily: this.FONT, fontSize: o.size + 'px', color: o.color, resolution: this.res() });
      tx.setOrigin(o.anchor === 'mm' ? 0.5 : o.anchor === 'rm' ? 1 : 0, 0.5);
      if (o.rotate) tx.setAngle(o.rotate);
      if (o.alpha != null) tx.setAlpha(o.alpha);
      return tx;
    };
    return o.bold ? [mk(0), mk(1)] : [mk(0)];
  },

  // 一张界面：opts.text = { 序号 或 原文字: 新文字 / {text, x, y, size, color, rotate} / null(不画) }
  // 小提示（Tip: …）在框里上下左右居中（12/17 vv）。框是画在图里的：从字的起点往右、往上下读底色，
  //   颜色变了就是框边。返回 Map：段首序号 → { lines, cx, ys }；段里其他序号 → 'skip'
  tipPlan(list, key, zp, over, ox = 0, oy = 0) {
    const plan = new Map();
    if (!key || !this.textures.exists(key)) return plan;
    const px = (x, y) => this.textures.getPixel(Math.round(x - ox), Math.round(y - oy), key);
    const diff = (a, b) => !a || !b || Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) > 40 || a.a < 200;
    list.forEach((t, i) => {
      if (typeof t.text !== 'string' || !/^Tip\b/.test(t.text) || t.text in over || (t.anchor && t.anchor !== 'lm')) return;
      let j = i;
      while (j + 1 < list.length && list[j + 1].x === t.x && list[j + 1].size === t.size && list[j + 1].color === t.color && list[j + 1].y - list[j].y > 0 && list[j + 1].y - list[j].y <= t.size * 1.9 && !(list[j + 1].text in over)) j++;
      const grp = list.slice(i, j + 1);
      const ymid = (grp[0].y + grp[grp.length - 1].y) / 2;
      const c0 = px(t.x, ymid);
      if (!c0) return;
      let R = t.x; while (R < 640 && !diff(px(R + 1, ymid), c0)) R++;
      if (R - t.x < 40) return;   // 不像框
      const cx = Math.round((t.x + R) / 2);
      let T = ymid, B = ymid;
      while (T > 0 && !diff(px(cx, T - 1), c0)) T--;
      while (B < 360 && !diff(px(cx, B + 1), c0)) B++;
      const cy = (T + B) / 2;
      const zz = zp.get(i);
      const lines = zz && zz !== 'skip' ? zz.lines : grp.map(g => g.text);
      const step = grp.length > 1 ? (grp[grp.length - 1].y - grp[0].y) / (grp.length - 1) : t.size + 3;
      plan.set(i, { lines, cx, ys: lines.map((_, k) => cy + (k - (lines.length - 1) / 2) * step) });
      for (let k = i + 1; k <= j; k++) plan.set(k, 'skip');
    });
    return plan;
  },

  screen2(id, opts = {}) {
    id = this.uiId(id);
    const spec = this.W.ui2[id];
    if (!spec) { this.showError('找不到界面', `beijing_v2.2_layout.json 的 ui 里没有「${id}」。`); return null; }
    const items = [];
    if (opts.dim !== false && this.hud) this.hud.setVisible(false);   // 弹卡片时先藏左上角
    if (opts.dim !== false) {
      if (spec.phone || spec.dim2) items.push(this.add.rectangle(0, 0, 640, 360, 0x180E0A, spec.dim2 || 0.59).setOrigin(0));
      else if (id !== 'chapter_title') items.push(this.add.rectangle(0, 0, 640, 360, 0x000000, 0.28).setOrigin(0));
    }
    const m = opts.mimi === false ? null : spec.mimi;
    const md = spec._mimiDir || spec._dir;
    if (m) items.push(this.add.image(m.body.x, m.body.y, P + md + m.body.file).setOrigin(0));
    items.push(this.add.image(0, 0, this.tk(spec, spec.layer)).setOrigin(0));
    if (m) items.push(this.add.image(m.hooves.x, m.hooves.y, P + md + m.hooves.file).setOrigin(0));
    const over = opts.text || {};
    const zp = zhParagraphs(spec.text, (t, i) => i in over || t.text in over || Object.keys(over).some(k => k.endsWith('*') && String(t.text).startsWith(k.slice(0, -1))));
    const tips = this.tipPlan(spec.text, spec.layer ? this.tk(spec, spec.layer) : null, zp, over, spec.x || 0, spec.y || 0);
    spec.text.forEach((t, i) => {
      const tp = tips.get(i);
      if (tp === 'skip') return;
      if (tp) { tp.lines.forEach((ln, k) => items.push(...this.t2({ ...t, text: ln, x: tp.cx, y: tp.ys[k], anchor: 'mm' }))); return; }
      const pz = zp.get(i);
      if (pz === 'skip') return;
      if (pz) { pz.lines.forEach((ln, k) => items.push(...this.t2({ ...t, text: ln, y: pz.ys[k] }))); return; }
      let v = i in over ? over[i] : (t.text in over ? over[t.text] : undefined);
      // 「Source:*」这种以 * 结尾的键：只要原文以前面那段开头就换（B 改了出处措辞也对得上）
      if (v === undefined) { const k = Object.keys(over).find(k => k.endsWith('*') && String(t.text).startsWith(k.slice(0, -1))); if (k) v = over[k]; }
      if (v === null) return;
      if (typeof v === 'string') v = { text: v };
      // 揭晓卡、快讯卡的正文两行不加粗（组员反馈粗体糊成一团）
      if (i <= 1 && /^(reveal_|news_flash)/.test(id.split('/').pop())) v = { ...(v || {}), bold: false };
      items.push(...this.t2(t, v || {}));
    });
    if (spec.stamp && opts.stamp !== false) {
      const st = this.add.image(spec.stamp.x + 38, spec.stamp.y + 38, this.tk(spec, spec.stamp.file)).setScale(1.6).setAlpha(0);
      this.tweens.add({ targets: st, scale: 1, alpha: 1, duration: 220, ease: 'Back.out', delay: 150 });
      sfx(this, /station_done$/.test(id) ? 'sfx_scan' : 'sfx_stamp', { delay: 300 });   // 丰台站过闸机：扫码「嘀」（C 12/19）
      items.push(st);
    }
    (opts.extra || []).forEach(o => items.push(o));
    if (m && this.mimi) this.mimi.setVisible(false);   // 卡片上有咩咩时，场景里那只先藏起来
    this.ui.add(items);
    return items;
  },

  // 透明的点击区
  hot(r, fn, pad = 2) {
    const z = this.add.rectangle(r[0] - pad, r[1] - pad, r[2] + pad * 2, r[3] + pad * 2, 0, 0).setOrigin(0).setInteractive({ useHandCursor: true });
    // 按钮「嗒」：这里把点击拦下了，场景那一层听不到，所以在这里放（C 12/19 的 sfx_click）
    z.on('pointerdown', (p, x, y, ev) => { ev && ev.stopPropagation && ev.stopPropagation(); sfx(this, 'sfx_click'); fn(); });
    this.ui.add(z);
    return z;
  },

  // 界面上的主按钮：点它或按空格都行
  primary2(r, fn) {
    this.primary = fn;
    if (r) this.hot(r, fn);
  },

  shake(objs, dx = 2) {
    [].concat(objs).forEach(o => this.tweens.add({ targets: o, x: o.x + dx, duration: 50, yoyo: true, repeat: 2 }));
  },

  // =====================================================================
  // 对话框 v2：宽矮框 + 大头像 + 名牌；中文字幕放在框的上面
  // =====================================================================
  portraitFile(speaker, face, text) {
    if (speaker === 'player') return this.profile && this.profile.look ? playerPortraitFile(this.profile.look) : null;
    if (speaker === 'mimi') return `${this.W.ui2base}portraits/portrait_mimi_${MIMI_FACE[face] || 'smile'}.png`;
    const info = this.W.npcs[speaker] || {};
    if (!info.portrait) return null;
    const expr = face === 'laugh' || face === 'surprised' ? face : (/^(haha|ha!)/i.test(text || '') ? 'laugh' : 'smile');
    return `${(this.W.portraitDir || {})[info.portrait] || this.W.ui2base}portraits/portrait_${info.portrait}_${expr}.png`;
  },

  speakerName(speaker) {
    if (speaker === 'mimi') return { en: 'Mimi', zh: '咩咩' };
    // 玩家：填入境卡之前叫 You，填了之后用卡上的名字（B player_portrait_v1 的规则）
    if (speaker === 'player') return this.S.flags.arrived && this.profile.name ? { en: this.profile.name } : { en: 'You', zh: '你' };
    const info = this.W.npcs[speaker];
    if (!info) return null;
    if (speaker === 'player' || !info.name) return { en: this.profile.name };
    return info.name;
  },

  // 画一句话（可以翻页）。right = 打开手机时用右边的小框
  // at = [x, y]：把小框挪到别处（上海钱包页放在左下角）
  drawLine2(line, page, right, at) {
    const D = this.W.dialog2;
    const box = right ? D.right_box : D.bottom_box;
    const [ox, oy, bw, bh] = box.rect;
    const [bx, by] = at || [ox, oy];
    const size = right ? box.text.size : LINE_SIZE;
    const items = [this.add.image(bx - ox, by - oy, this.bk(box.file)).setOrigin(0)];
    // 头像
    const pf = line.speaker ? this.portraitFile(line.speaker, line.face, en(line.text)) : null;
    let colRight = bx + 8;
    if (pf && this.has2(pf)) {
      items.push(this.add.image(bx + 4 + 40, by + bh - 2, P + pf).setOrigin(0.5, 1));
      colRight = bx + 4 + 80;
    } else if (line.speaker && this.W.npcs[line.speaker] && this.W.npcs[line.speaker].sprite && this.textures.exists(this.W.npcs[line.speaker].sprite)) {
      // 没有大头像的 NPC：用小人放大 2 倍
      items.push(this.add.sprite(bx + 4 + 40, by + bh - 2, this.W.npcs[line.speaker].sprite, 0).setOrigin(0.5, 1).setScale(2).setCrop(0, 0, 32, 40));
      colRight = bx + 4 + 80;
    }
    // 名牌
    const nm = line.speaker ? this.speakerName(line.speaker) : null;
    let plateRight = colRight;
    if (nm) {
      const label = this.Lx(nm);
      const probe = this.add.text(0, 0, label, { fontFamily: this.FONT, fontSize: '12px' });
      const w = Math.max(96, Math.ceil(probe.width) + 28);
      probe.destroy();
      const px = colRight + 2, py = by - 10;
      items.push(this.add.nineslice(px, py, this.bk(D.name_plate.file), null, w, 22, 6, 6, 6, 6).setOrigin(0));
      items.push(...this.t2({ text: label, x: px + w / 2, y: py + 11, size: 12, color: D.name_plate.text.color, anchor: 'mm', bold: true }));
      plateRight = px + w;
    }
    // 正文：按行分页，每页 box.lines 行
    const tx = pf || (line.speaker && colRight > bx + 8) ? bx + 94 : bx + 20;
    const ax = right ? bx + bw - 30 : bx + bw - 76, ay = by + bh - 18;   // 翻页箭头的位置，字不能压到它
    const width = (right ? bx + bw - 44 : ax - 12) - tx;
    const per = right ? (box.lines || 2) : LINES;
    const full = this.fill(this.Lx(line.text));
    const cacheKey = `${right}|${width}|${size}|${full}`;
    if (!line._pages || line._pages.key !== cacheKey) {
      const probe = this.add.text(0, 0, '', { fontFamily: this.FONT, fontSize: size + 'px', wordWrap: { width, useAdvancedWrap: true } });
      const measure = str => { probe.setText(str); return fixPunct(probe.getWrappedText()); };
      // 中文为主才按中文断句（英文句子里夹一个「春节」不算）
      const list = paginate(full, measure, per, (full.match(/[\u4e00-\u9fff]/g) || []).length > (full.match(/[A-Za-z]/g) || []).length).map(measure);
      probe.destroy();
      Object.defineProperty(line, '_pages', { value: { key: cacheKey, list }, writable: true, configurable: true, enumerable: false });
    }
    const pageLines = line._pages.list;
    const pages = pageLines.length;
    const y0 = right ? by + 30 : by + 24, dy = right ? 16 : LINE_STEP;
    (pageLines[page] || []).forEach((s, i) => {
      items.push(...this.t2({ text: s, x: tx, y: y0 + dy * i, size, color: box.text.color, anchor: 'lm' }));
    });
    // 翻页箭头
    const arrow = this.add.image(ax, ay, this.bk(D.bottom_box.next_arrow.file)).setOrigin(0);
    this.tweens.add({ targets: arrow, y: ay + 1, duration: 400, yoyo: true, repeat: -1 });
    items.push(arrow);
    if (pages > 1) items.push(...this.t2({ text: `${page + 1}/${pages}`, x: ax - 6, y: ay + 2, size: 10, color: '#7A4224', anchor: 'rm' }));
    return { items, pages };
  },

  showLine2(line) {
    const again = line === this.lastLine && this.mode === 'line';   // 切换中英文时重画同一句，不再出声
    this.clearUI();
    this.mode = 'line';
    this.lastLine = line;
    let page = 0;
    const show = () => {
      this.ui.removeAll(true);
      if (!again && !line.sfx) lineSound(this, line, page);
      const { items, pages } = this.drawLine2(line, page, !!this.phoneOpen);
      this.ui.add(items);
      this.pageNext = page < pages - 1 ? () => { page += 1; show(); } : null;
    };
    show();
  },

  // 手机打开时，流程里插一句咩咩的话（右边小框），说完回到 onDone
  say2(line, onDone) {
    const prevMode = this.mode;
    this.mode = 'subline';
    let page = 0;
    const layer = this.add.container(0, 0);
    this.ui.add(layer);
    const show = () => {
      layer.removeAll(true);
      lineSound(this, line, page);
      const { items, pages } = this.drawLine2(line, page, !!this.phoneOpen);
      layer.add(items);
      this.subAdvance = () => {
        if (page < pages - 1) { page += 1; show(); return; }
        layer.destroy();
        this.subAdvance = null;
        this.mode = prevMode;
        if (onDone) onDone();
      };
    };
    show();
  },

  // 选项：按钮叠在对话框右上方
  showChoose2(options, prompt) {
    this.clearUI();
    this.mode = 'choice';
    this.choiceGo = [];
    const D = this.W.dialog2, C2 = D.choices;
    const [bx, by] = D.bottom_box.rect;
    const { items } = this.drawLine2({ speaker: 'mimi', face: 'curious', text: prompt || { en: 'What will you do?', zh: '你要怎么做？' } }, 0, false);
    this.ui.add(items);
    const n = options.length;
    options.forEach((o, i) => {
      const y = by - 12 - (n - i) * 36;
      const img = this.add.image(C2.x, y, this.bk(C2.off)).setOrigin(0);
      const label = `${i + 1}. ${this.Lx(o.label)}`;
      const t = this.add.text(C2.x + 88, y + 15, label, { fontFamily: this.FONT, fontSize: '12px', color: C2.text.color, resolution: this.res() }).setOrigin(0.5);
      if (t.width > 166) t.setFontSize(10);
      const go = () => {
        if (o.set) [].concat(o.set).forEach(f => { this.S.flags[f] = true; });
        if (o.run) this.play(o.run, this.onDialogueDone);
        else this.next();
      };
      const z = this.add.rectangle(C2.x, y, 176, 30, 0, 0).setOrigin(0).setInteractive({ useHandCursor: true });
      z.on('pointerover', () => img.setTexture(this.bk(C2.on)));
      z.on('pointerout', () => img.setTexture(this.bk(C2.off)));
      z.on('pointerdown', go);
      this.ui.add([img, t, z]);
      this.choiceGo.push(go);
    });
  },

  // =====================================================================
  // 各种卡片
  // =====================================================================
  // 通用：{ screen: id }，有按钮就点按钮，没有就点任意处 / 空格
  showScreen2(s, after) {
    this.clearUI();
    this.mode = 'screen';
    const id = this.uiId(s.screen);
    // screenCover：[x, y, w, h, 颜色] 盖掉底图上画死的东西（比如快讯卡的大数字）；screenAdd：再写几行字
    const extra = (s.screenCover || []).map(([x, y, w, h, c]) => this.add.rectangle(x, y, w, h, col(c || '#FCE3BC')).setOrigin(0));
    (s.screenAdd || []).forEach(t => extra.push(...this.t2(t)));
    let screenText = s.screenText;
    if (/news_flash/.test(id)) sfx(this, 'sfx_news', { delay: 150 });   // 新闻卡弹出（C 12/19）
    // 北京庙会公告：中文模式下面的英文不显示，下半截空着 → 盖掉分隔线，两行中文跟右边羊头章对齐、上下居中（12/18 vv）
    let underText = null;
    if (window.__NH_ZH && /notice_temple_fair$/.test(id)) {
      underText = this.add.rectangle(116, 165, 330, 12, 0xFCE3BC).setOrigin(0);   // 垫在字下面（画完再挪到底图上面一层）
      extra.push(underText);
      screenText = { ...(screenText || {}), '春节文化庙会，拟于正月初一': { y: 176 }, '至初七举办，布展期间闭园。': { y: 202 } };
    }
    this.screen2(id, { text: screenText, extra });
    if (underText) { const bg = this.ui.list.find(o => o.type === 'Image'); if (bg) this.ui.moveTo(underText, this.ui.getIndex(bg) + 1); }
    const done = after || (() => this.next());
    const spec = this.W.ui2[id];
    const bid = BTN[id] ? id : id.split('/').pop();
    const btn = BTN[bid] && Object.values(BTN[bid])[0];
    if (btn) this.primary2(btn, done);
    else {
      this.primary2(null, done);
      const z = this.add.rectangle(0, 0, 640, 360, 0, 0).setOrigin(0).setInteractive();
      z.on('pointerdown', done);
      this.ui.add(z);
      if (spec && !spec.phone) this.ui.add(this.continueHint(624, 352));
    }
    // 拜年话卡的 Play 放在最上层（不然点 Play 会被「点任意处继续」接走）
    // 12/19 vv：成都「不辣」卡的 id 就叫 phrase（没有下划线），以前没认出来，点 Play 会被当成「继续」
    if (/^phrase($|_)|_phrase/.test(id)) {
      const st = s.screenText || {};
      let zh = st['新年好'] || st['你好'] || st['谢谢'] || (/xinnianhao/.test(id) ? '新年好' : /nihao/.test(id) ? '你好' : /xiexie/.test(id) ? '谢谢' : '');
      if (!zh && spec && spec.text) {   // B 的卡上写的那个中文词（例如「不辣」）
        const t = [].concat(spec.text).map(x => (x && x.text) || '').find(x => /^[\u4e00-\u9fff]{1,6}$/.test(x));
        if (t) zh = st[t] || t;
      }
      this.phraseAudio(voFor(zh), zh);
    }
  },

  // 章节字幕（B 的全屏图），同时更新左上角日期
  showChapter2(s) {
    sfx(this, 'sfx_chapter', { delay: 200 });   // 章节卡：锣鼓开场（C 12/19）
    const parts = en(s.subtitle).split(/\s{2,}/);
    if (/\d{4}/.test(parts[0])) { this.S.hud.date = parts.slice(0, 2).join('  '); this.drawHud(); }
    if (this.titlesReady && this.titlesReady()) return this.showChapterAnim(s);   // B 的新灯笼动画（ui_titles_v1）
    this.showScreen2(s);
    this.hud.setVisible(false);
  },

  // 题目卡：True / False
  showClaim2(id, q, revealNow) {
    this.clearUI();
    this.mode = 'choice';
    let scr = q.card.claim;
    const qc = this.W.qcards && this.W.qcards[id];
    if (qc && qc.claim && qc.claim.texts) {   // B 12/13 的每题一套：照北京题目卡，字整套换掉
      const b = (/ui\.(\w+)/.exec(qc.claim.same_layout_as || '') || [])[1] || scr || 'claim_train';
      scr = 'qc:' + id;
      const sub = (q.cardText || {});   // 题目数据里可以改卡上某几行（C 定稿的措辞、出处）
      this.W.ui2[scr] = { ...this.W.ui2[b], text: qc.claim.texts.map(t => (sub[t.text] != null ? { ...t, text: sub[t.text] } : t)) };
    }
    this.screen2(scr, { text: qc ? {} : q.card.claimText });
    const pick = guess => {
      this.S.guesses[id] = guess;
      logEvent('guess', { id, guess, right: guess === (q.answer === true || q.answer === 'true') });
      if (revealNow) return this.showReveal2(id, q);
      this.guessNote();
      this.next();
    };
    this.keyChoice = pick;
    this.hot(BTN.claim.True, () => pick(true));
    this.hot(BTN.claim.False, () => pick(false));
    // 12/15：中文模式卡上的字已经整张换成中文（zh_ui.js），下面不再加一行翻译
  },

  // 先猜、后面才揭晓的题：猜完上面出一条「记下了，稍后揭晓」，不然猜错了像是没有下文（12/22 vv）
  guessNote() {
    if (this.guessTip) this.guessTip.destroy();
    const c = this.u(this.add.container(0, 0).setDepth(100000));
    const t = this.t2({ text: "Guess saved! We'll find the answer soon.", x: 320, y: 62, size: 12, color: '#FCEBC8', anchor: 'mm', bold: true });
    const w = Math.ceil(t[0].width) + 28;
    const g = this.add.graphics();
    g.fillStyle(0xE9B95E, 1).fillRoundedRect(320 - w / 2 - 1, 48, w + 2, 28, 7);
    g.fillStyle(0x3F6B55, 1).fillRoundedRect(320 - w / 2, 49, w, 26, 6);
    c.add([g, ...t]);
    this.guessTip = c;
    this.tweens.add({ targets: c, alpha: 0, delay: 2600, duration: 400, onComplete: () => { c.destroy(); if (this.guessTip === c) this.guessTip = null; } });
  },

  // 揭晓卡：TRUE / FALSE / 有坑（officially true, but…）；✓ / ✗ 按玩家猜的对错换
  showReveal2(id, q) {
    const qc = this.W.qcards && this.W.qcards[id];
    if (qc && qc.reveal && qc.reveal.layer) return this.showRevealCard(id, q, qc);
    this.clearUI();
    this.mode = 'screen';
    const scr = q.card.reveal;
    const spec = this.W.ui2[scr];
    const truth = q.answer === true || q.answer === 'true';
    const guessed = id in this.S.guesses;
    const right = guessed && this.S.guesses[id] === truth;
    // 核查过的说法记进手册 Fact-check 页（12/21：G20 旅伴的题走这张通用卡，以前没记）
    this.S.checked = this.S.checked || [];
    if (!this.S.checked.includes(id)) { this.S.checked.push(id); if (this.journalNote) this.journalNote('Fact-check', claimTitle(id, this.W)); }
    const over = { ...(q.card.revealText || {}) };
    spec.text.forEach((t, i) => {
      if (t.text === 'You guessed right!' || t.text === 'Not quite!') {
        over[i] = !guessed ? null : right ? { text: 'You guessed right!', color: '#3A5E38' } : { text: 'Not quite!', color: '#A0461F' };
        this.verdictY = t.y;
      }
    });
    this.screen2(scr, { text: over });
    this.linkSource(q.source);
    // 换 ✓ / ✗：从另一张卡上剪下来盖住
    const bakedTick = scr !== 'reveal_false';
    if (guessed && right !== bakedTick) {
      const src = right ? 'ui/reveal_true.png' : 'ui/reveal_false.png';
      const dy = Math.round(this.verdictY - 200);
      this.ui.add(this.add.rectangle(ICON.x, ICON.y + dy, ICON.w, ICON.h, 0xFCE3BC).setOrigin(0));
      this.ui.add(this.add.image(0, dy, this.bk(src)).setOrigin(0).setCrop(ICON.x, ICON.y, ICON.w, ICON.h));
    } else if (!guessed) {
      this.ui.add(this.add.rectangle(ICON.x, ICON.y + Math.round(this.verdictY - 200), ICON.w, ICON.h, 0xFCE3BC).setOrigin(0));
    }
    // Continue 之后由 Mimi 把解释（和小贴士）讲出来：卡片上没有地方放这段话
    this.primary2(BTN[scr].Continue, () => {
      const lines = [q.explanation, q.tip].filter(Boolean).map(t => ({ speaker: 'mimi', face: 'happy', text: t }));
      const say = () => {
        if (!lines.length) return this.next();
        this.clearUI();
        this.mode = 'screen';
        this.say2(lines.shift(), say);
      };
      say();
    });
  },

  // B 12/13 的揭晓卡：每题一张图（印章、彩带、勾叉、小贴士框、Continue 都画在图里），解释和小贴士也写在卡上
  showRevealCard(id, q, qc) {
    // 核查完的说法记进手册（Fact-check 页），第一次才弹提示条
    this.S.checked = this.S.checked || [];
    if (!this.S.checked.includes(id)) { this.S.checked.push(id); if (this.journalNote) this.journalNote('Fact-check', claimTitle(id, this.W)); }
    logEvent('reveal', { id });
    this.clearUI();
    this.mode = 'screen';
    if (this.hud) this.hud.setVisible(false);
    const R = qc.reveal;
    const folk = qc.verdict === 'folk' || (R.texts || []).some(t => /folk saying/i.test(t.text));
    const truth = q.answer === true || q.answer === 'true';
    const guessed = id in this.S.guesses;
    const right = guessed && this.S.guesses[id] === truth;
    if (guessed && !folk) sfx(this, right ? 'sfx_correct' : 'sfx_wrong', { delay: 200 });
    sfx(this, 'sfx_stamp', { delay: 450 });
    const items = [this.add.rectangle(0, 0, 640, 360, 0x000000, 0.28).setOrigin(0)];
    const peek = R.mimi && typeof R.mimi === 'object' ? R.mimi : null;
    const md = this.W.ui2base;   // 咩咩探头在北京包里
    if (peek && this.has2(md + peek.body)) items.push(this.add.image(peek.x, peek.y, P + md + peek.body).setOrigin(0));
    items.push(this.add.image(0, 0, P + qc._dir + R.layer).setOrigin(0));
    if (peek && this.has2(md + peek.hooves)) items.push(this.add.image(peek.x, peek.y, P + md + peek.hooves).setOrigin(0));
    let verdictY = null, cont = null;
    const sub = q.cardText || {};
    const RT = (R.texts || []).map(t0 => (sub[t0.text] != null ? { ...t0, text: sub[t0.text] } : t0));
    // 中文合段、小提示居中（跟 screen2 一样）
    const keep = t => t.text === 'You guessed right!' || t.text === 'Not quite!' || t.text === 'Continue';
    const rzp = zhParagraphs(RT, keep);
    const rtips = this.tipPlan(RT, P + qc._dir + R.layer, rzp, {});
    RT.forEach((t, i) => {
      const tp = rtips.get(i);
      if (tp === 'skip') return;
      if (tp) { tp.lines.forEach((ln, k) => items.push(...this.t2({ ...t, text: ln, x: tp.cx, y: tp.ys[k], anchor: 'mm' }))); return; }
      const pz = rzp.get(i);
      if (pz === 'skip') return;
      if (pz) { pz.lines.forEach((ln, k) => items.push(...this.t2({ ...t, text: ln, y: pz.ys[k] }))); return; }
      let v = {};
      if (!folk && (t.text === 'You guessed right!' || t.text === 'Not quite!')) {
        verdictY = t.y;
        if (!guessed) return;
        v = right ? { text: 'You guessed right!', color: '#3A5E38' } : { text: 'Not quite!', color: '#A0461F' };
      }
      if (t.text === 'Continue') cont = t;
      items.push(...this.t2(t, v));
    });
    // 图上画死的 ✓ / ✗：TRUE、有坑是 ✓，FALSE 是 ✗；跟玩家猜的对错不一样就换
    if (verdictY != null) {
      const dy = Math.round(verdictY - 200);
      const baked = qc.verdict !== 'false';
      if (!guessed) items.push(this.add.rectangle(ICON.x, ICON.y + dy, ICON.w, ICON.h, 0xFCE3BC).setOrigin(0));
      else if (right !== baked) {
        items.push(this.add.rectangle(ICON.x, ICON.y + dy, ICON.w, ICON.h, 0xFCE3BC).setOrigin(0));
        items.push(this.add.image(0, dy, this.bk(right ? 'ui/reveal_true.png' : 'ui/reveal_false.png')).setOrigin(0).setCrop(ICON.x, ICON.y, ICON.w, ICON.h));
      }
    }
    const a = R.continue_arrow;
    if (a) {
      const g = this.add.graphics();
      g.fillStyle(col(a.color || '#FCEBC8'), 1);
      g.fillTriangle(a.x, a.y - a.h / 2, a.x, a.y + a.h / 2, a.x + a.w, a.y);
      items.push(g);
    }
    if (this.mimi) this.mimi.setVisible(false);
    this.ui.add(items);
    this.linkSource(q.source);
    const rect = cont ? [cont.x - 54, cont.y - 9, 116, 18] : [337, 293, 108, 16];
    this.primary2(rect, () => {
      const lines = [];   // 12/15：卡已经是中文了，不再让咩咩重复讲一遍
      const say = () => {
        if (!lines.length) return this.next();
        this.clearUI();
        this.mode = 'screen';
        this.say2(lines.shift(), say);
      };
      say();
    });
  },

  // 年夜饭看春晚（12/17 vv）：一台电视，画面轮流换。
  //   图放在 assets/chaoshan_v1.2/scenes/gala/：tv_frame.png（640×360，屏幕挖空）+ screen_1.png、screen_2.png …（屏幕大小）
  //   gala.json 写屏幕位置 { "screen": [x, y, w, h], "screens": ["screen_1.png", …] }。没有图时用代码画的电视和通用舞台（不放任何台标）
  showTV(s) {
    this.clearUI();
    this.mode = 'screen';
    if (this.hud) this.hud.setVisible(false);
    if (this.mimi) this.mimi.setVisible(false);
    const G = this.cache.json.get('cs_gala') || null;
    const items = [this.add.rectangle(0, 0, 640, 360, 0x120A06, 0.72).setOrigin(0)];
    let SC = G && G.screen ? G.screen : [176, 70, 288, 200];
    const shots = G && G.screens ? G.screens.map((f, i) => 'cs_gala_' + i).filter(k => this.textures.exists(k)) : [];
    const [sx, sy, sw, sh] = SC;
    // 屏幕内容
    const scr = this.add.container(0, 0);
    if (shots.length) {
      shots.forEach((k, i) => scr.add(this.add.image(sx, sy, k).setOrigin(0).setDisplaySize(sw, sh).setAlpha(i ? 0 : 1)));
    } else {
      // 通用舞台：红底、灯光、两层台阶、两行字（不是任何电视台的台标）
      const g = this.add.graphics();
      g.fillStyle(0x7A1C1C, 1).fillRect(sx, sy, sw, sh);
      g.fillStyle(0xA8322A, 1).fillRect(sx, sy + sh * 0.62, sw, sh * 0.38);
      g.fillStyle(0xC9473A, 1).fillRect(sx + sw * 0.12, sy + sh * 0.7, sw * 0.76, sh * 0.08);
      g.fillStyle(0xE0643F, 1).fillRect(sx + sw * 0.22, sy + sh * 0.8, sw * 0.56, sh * 0.08);
      for (let k = 0; k < 7; k++) {   // 顶上的灯
        g.fillStyle(0xFFE6A8, 0.18).fillTriangle(sx + sw * (k + 0.5) / 7, sy, sx + sw * (k + 0.5) / 7 - 22, sy + sh * 0.7, sx + sw * (k + 0.5) / 7 + 22, sy + sh * 0.7);
        g.fillStyle(0xFFE6A8, 1).fillRect(sx + sw * (k + 0.5) / 7 - 3, sy + 2, 6, 3);
      }
      scr.add(g);
      const t1 = this.add.text(sx + sw / 2, sy + sh * 0.36, '春节联欢晚会', { fontFamily: this.FONT, fontSize: '24px', color: '#F3CF7A', resolution: this.res() }).setOrigin(0.5);
      const t2 = this.add.text(sx + sw / 2, sy + sh * 0.52, 'Spring Festival Gala  2027', { fontFamily: this.FONT, fontSize: '12px', color: '#F3CF7A', resolution: this.res() }).setOrigin(0.5);
      scr.add([t1, t2]);
    }
    // 扫描线 + 一点闪，像老电视
    const lines = this.add.graphics();
    lines.fillStyle(0x000000, 0.12);
    for (let y = sy; y < sy + sh; y += 3) lines.fillRect(sx, y, sw, 1);
    scr.add(lines);
    // 电视框：有图就盖在屏幕上面（屏幕挖空）；代码画的先垫在屏幕下面
    if (this.textures.exists('cs_tv_frame')) items.push(scr, this.add.image(0, 0, 'cs_tv_frame').setOrigin(0));
    else {
      const f = this.add.graphics();
      const fx = sx - 26, fy = sy - 20, fw = sw + 96, fh = sh + 40;
      f.fillStyle(0x3B2416, 1).fillRoundedRect(fx - 3, fy - 3, fw + 6, fh + 6, 10);
      f.fillStyle(0x6B4428, 1).fillRoundedRect(fx, fy, fw, fh, 9);
      f.fillStyle(0x2A1A10, 1).fillRoundedRect(sx - 8, sy - 8, sw + 16, sh + 16, 12);
      // 旋钮和喇叭
      f.fillStyle(0xC9A06A, 1).fillCircle(sx + sw + 36, sy + 34, 9).fillCircle(sx + sw + 36, sy + 64, 9);
      f.fillStyle(0x3B2416, 1).fillRect(sx + sw + 35, sy + 26, 2, 8).fillRect(sx + sw + 35, sy + 56, 2, 8);
      for (let y = sy + 96; y < sy + sh - 10; y += 6) f.fillStyle(0x3B2416, 1).fillRect(sx + sw + 22, y, 28, 2);
      // 腿
      f.fillStyle(0x3B2416, 1).fillRect(fx + 24, fy + fh + 3, 8, 14).fillRect(fx + fw - 32, fy + fh + 3, 8, 14);
      items.push(f, scr);
      // 屏幕圆角：四个角用框的颜色盖掉一点
      const r = this.add.graphics();
      r.lineStyle(4, 0x2A1A10, 1).strokeRoundedRect(sx - 1, sy - 1, sw + 2, sh + 2, 8);
      items.push(r);
    }
    this.ui.add(items);
    // 有几张画面就轮流换
    if (shots.length > 1) {
      let cur = 0;
      this.tvTimer = this.time.addEvent({ delay: 2600, loop: true, callback: () => {
        const imgs = scr.list.slice(0, shots.length);
        const nx = (cur + 1) % imgs.length;
        this.tweens.add({ targets: imgs[cur], alpha: 0, duration: 500 });
        this.tweens.add({ targets: imgs[nx], alpha: 1, duration: 500 });
        cur = nx;
      } });
    }
    const done = () => { if (this.tvTimer) { this.tvTimer.remove(); this.tvTimer = null; } this.next(); };
    this.ui.add(this.continueHint(624, 352));
    this.primary2(null, done);
    this.hot([0, 0, 640, 360], done, 0);
  },

  // 卡片上的「Source: …」一行可以点：在新分页打开 C 核实过的原文（来源透明，答辩可以现场点）
  linkSource(src) {
    const url = src && src.url;
    if (!url) return;
    const objs = this.ui.list.filter(o => o.type === 'Text' && o.visible && /^(Source|出处)/.test(o.text || ''));
    if (!objs.length) return;
    const b = objs[0].getBounds();
    objs.slice(1).forEach(o => Phaser.Geom.Rectangle.Union(b, o.getBounds(), b));
    const g = this.add.graphics();
    g.lineStyle(1, 0x8A5A12, 0.9).lineBetween(b.x, b.bottom + 0.5, b.right, b.bottom + 0.5);
    // 小箭头 ↗
    const ax = b.right + 3, ay = b.y + 1, s2 = Math.max(4, Math.round(b.height * 0.55));
    g.lineBetween(ax, ay + s2, ax + s2, ay).lineBetween(ax + 1, ay, ax + s2, ay).lineBetween(ax + s2, ay, ax + s2, ay + s2 - 1);
    this.ui.add(g);
    this.hot([b.x, b.y - 2, b.width + s2 + 6, b.height + 4], () => {
      logEvent('source', { detail: url });
      window.open(url, '_blank', 'noopener');
    });
  },

  // 服务卡
  showCard2(id) {
    if (!this.S.cards.includes(id)) { this.S.cards.push(id); if (this.journalNote) this.journalNote('Tips', tipTitle(id, this.W)); }
    logEvent('card', { id });
    this.clearUI();
    this.mode = 'screen';
    const cd = (this.W.cards || {})[id] || {};
    this.screen2('service_' + id.replace(/-/g, '_'), { text: cd.cardText });   // cardText：C 定稿的出处等
    this.linkSource(cd.source);
    this.primary2(BTN.service.save, () => this.next());
  },

  // 吉祥话卡：问 Why? → 揭晓 → Got it
  showLucky2(l) {
    const cfg = typeof l === 'string' ? { base: l } : l;
    const base = cfg.base || 'fu';
    this.clearUI();
    this.mode = 'screen';
    this.screen2(`lucky_${base}_question`, { text: cfg.question });
    const reveal = () => {
      this.clearUI();
      this.mode = 'screen';
      this.screen2(`lucky_${base}_reveal`, { text: cfg.reveal });
      // 葫芦 → 福禄：两个词都念一遍
      const q0 = cfg.question && cfg.question['福'];
      if (q0 && (q0.text || q0) === '葫芦') { sfx(this, 'vo_hulu', { delay: 300 }); sfx(this, 'vo_fulu', { delay: 1500 }); }
      else if (base === 'fu') sfx(this, 'vo_fuqidao', { delay: 300 });   // 倒福：揭晓「福到了」时念「福气到！」（12/20 C）
      this.primary2(BTN[`lucky_${base}_reveal`]['Got it'], () => this.next());
    };
    this.primary2(BTN.lucky_question['Why?'], reveal);
  },

  // 拜年话卡（B 的「谢谢」卡版式，字换成剧本里教的那句）
  // 拜年话卡的 Play：有配音就打开卡时念一遍，点 Play 再念
  // 没有配音文件的词（你好、谢谢……）用浏览器自带的中文朗读；Play 一定接住点击，不会误点关掉卡片
  phraseAudio(key, zh) {
    const tts = !key && zh && window.speechSynthesis && window.SpeechSynthesisUtterance;
    const speak = () => {
      if (key) return sfx(this, key, { vol: voiceVolume() });
      if (!tts || this.sound.mute) return;
      try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(zh); u.lang = 'zh-CN'; u.rate = 0.8; u.volume = voiceVolume(); speechSynthesis.speak(u); } catch (e) { /* 没有中文语音就算了 */ }
    };
    if (key || tts) setTimeout(speak, 350);
    this.hot(BTN.phrase_xiexie.Play, () => { speak(); logEvent('phrase', { id: key || zh }); });
    this.volumeKnob(speak);
  },

  // 短语卡右边的金色喇叭（画在卡上，四张卡位置一样）：点开一条五格音量，− / + 或直接点格子，调完念一遍试听（12/19 vv）
  //   只调念词的音量（12/21：以前调全局，调到 0 开始界面的歌就没了）
  volumeKnob(preview) {
    const SPK = [474, 131, 52, 52], cx = 500, cy = 157;
    const slash = this.add.graphics();
    this.ui.add(slash);
    const drawSlash = () => { slash.clear(); if (voiceVolume() === 0) slash.lineStyle(3, 0xC0392B, 1).lineBetween(cx - 14, cy - 14, cx + 14, cy + 14); };
    drawSlash();
    let pop = null;
    const close = () => { if (pop) { pop.forEach(o => o.destroy()); pop = null; } };
    const open = () => {
      const X = 446, Y = 190, W = 124, H = 30;
      const g = this.add.graphics();
      const items = [g];
      const draw = () => {
        const lv = Math.round(voiceVolume() * 5);
        g.clear();
        g.fillStyle(0x7A3A1C, 1).fillRoundedRect(X, Y, W, H, 6);
        g.fillStyle(0xFCEBC8, 1).fillRoundedRect(X + 2, Y + 2, W - 4, H - 4, 5);
        g.fillStyle(0x7A3A1C, 1).fillRect(X + 9, Y + 14, 10, 3);                         // −
        g.fillRect(X + W - 19, Y + 14, 10, 3).fillRect(X + W - 15.5, Y + 10, 3, 10);    // +
        for (let i = 0; i < 5; i++) {
          const bh = 6 + i * 3, bx = X + 30 + i * 13;
          g.fillStyle(i < lv ? 0xE9A23B : 0xD9C3A0, 1).fillRect(bx, Y + H - 6 - bh, 9, bh);
          g.lineStyle(1, 0x7A3A1C, 1).strokeRect(bx, Y + H - 6 - bh, 9, bh);
        }
      };
      const set = v => { setVoiceVolume(v); draw(); drawSlash(); if (preview) preview(); };
      draw();
      items.push(this.hot([X + 2, Y + 2, 24, H - 4], () => set(voiceVolume() - 0.2), 0));
      items.push(this.hot([X + W - 26, Y + 2, 24, H - 4], () => set(voiceVolume() + 0.2), 0));
      for (let i = 0; i < 5; i++) items.push(this.hot([X + 28 + i * 13, Y + 2, 13, H - 4], () => set((i + 1) / 5), 0));
      this.ui.add(g);
      pop = items;
    };
    this.hot(SPK, () => (pop ? close() : open()), 0);
  },

  showTeach2(t) {
    this.clearUI();
    this.mode = 'screen';
    const big = t.zh.length > 2 ? 24 : 36;
    this.screen2('phrase_xiexie', {
      text: {
        'Phrase Card': 'New Year Phrase', '谢谢': { text: t.zh, size: big }, 'xièxie': t.pinyin || '',
        'Thank you': en(t.en || t.meaning), Play: 'Play'
      }
    });
    this.phraseAudio(voFor(t.zh), t.zh);
    this.primary2(BTN.phrase_xiexie['Got it'], () => this.next());
  },

  // 获得徽章
  showBadge2(city) {
    if (!this.S.badges.includes(city)) this.S.badges.push(city);
    sfx(this, 'vo_dajidali', { delay: 400 });   // 拿到徽章：大吉大利
    this.drawHud();
    this.clearUI();
    this.mode = 'screen';
    const spec = this.W.ui2[this.uiId('badge_collected')];
    const show = c => (c === 'chengdu' ? 'xian' : c);   // 旧存档里第三站叫 xian
    const label = CITY_LABEL[city] || city;
    const extra = [];
    // 北京那张要程序画徽章；成都、潮汕的徽章已经画进底图
    const bb = spec.badge_big;
    if (bb) {
      const cityFile = city === 'xian' ? 'chengdu' : city;
      extra.push(this.add.image(bb.x, bb.y, this.bk(`badges/badge_${cityFile}.png`)).setOrigin(0).setScale(bb.scale));
      spec.badge_row.forEach(r => {
        const got = this.S.badges.includes(show(r.city)) || this.S.badges.includes(r.city);
        extra.push(this.add.image(r.x, r.y, this.bk(`badges/badge_${r.city}${got ? '' : '_locked'}.png`)).setOrigin(0).setScale(r.size / 32));
      });
    }
    const n = `${this.S.badges.length} / 4`;
    this.screen2('badge_collected', { text: { 'Beijing badge collected!': `${label} badge collected!`, '2 / 4': n, '3 / 4': n, '4 / 4': n }, extra });
    this.primary2(BTN.badge_collected['Got it'], () => this.next());
  },

  // 进站：选证件 → 核验通过
  showStation2() {
    this.clearUI();
    this.mode = 'screen';
    const items = this.screen2('station_select');
    // 中文模式下字已经换成中文，两种都要认
    const ask = items.filter(o => o.text === 'ID, please!' || o.text === toZh('ID, please!'));
    const done = () => {
      this.clearUI();
      this.mode = 'screen';
      this.screen2('station_done');
      this.primary2(BTN.station_done.Completed, () => this.next());
    };
    // 12/17 vv：点手机、银行卡，工作人员在气泡里说话（两句不一样，第三次起提醒用买票的那本护照）
    let said = null, wrongs = 0;
    const wrong = which => {
      wrongs += 1;
      const line = wrongs >= 3 ? { en: 'Use the passport you bought the ticket with.', zh: '要用买票时登记的那本护照哦。' }
        : which === 'phone' ? { en: "That's a phone. I need your passport!", zh: '这是手机哦，要护照才行！' }
          : { en: "A bank card won't work. Passport, please!", zh: '银行卡不行哦，请出示护照！' };
      const a0 = ask[0];
      if (!a0) return;
      ask.forEach(o => o.setVisible(false));
      if (said) said.destroy();
      said = this.add.text(a0.x - a0.width * a0.originX, a0.y, wrapZh(this.Lx(line), 156, 12).join('\n'), { fontFamily: this.FONT, fontSize: '12px', color: a0.style.color, resolution: this.res(), lineSpacing: 2 }).setOrigin(0, 0.5);
      this.ui.add(said);
      this.shake([said], 2);
    };
    this.hot(BTN.station_select.Phone, () => wrong('phone'));
    this.hot(BTN.station_select['Bank card'], () => wrong('card'));
    this.hot(BTN.station_select.Passport, done);
    this.primary2(BTN.station_select.Show, done);
  },

  // =====================================================================
  // 手机：12306 护照注册、扫码付款
  // =====================================================================
  openPhone(id, opts = {}) {
    // 手机放在一个以手机中心为原点的 container 里，顶头时整个手机可以转
    if (this.phoneC) this.phoneC.destroy();
    this.ui.removeAll(true);
    const items = this.screen2(id, { ...opts, dim: false });
    this.ui.remove(items);
    const cx = 164, cy = 180;
    items.forEach(o => { o.x -= cx; o.y -= cy; });
    if (!this.phoneDim) this.phoneDim = this.u(this.add.rectangle(0, 0, 640, 360, 0x180E0A, 0.59).setOrigin(0).setDepth(-1));
    this.phoneDim.setVisible(true);
    this.phoneC = this.u(this.add.container(cx, cy, items).setDepth(-1));
    this.uiLayer.sendToBack(this.phoneC); this.uiLayer.sendToBack(this.phoneDim);
    this.phoneOpen = true;
    if (this.hud) this.hud.setVisible(false);   // 左上角的提示会压在手机顶上
    if (this.mimi) this.mimi.setVisible(true);
    return items;
  },

  closePhone() {
    if (this.phoneC) { this.phoneC.destroy(); this.phoneC = null; }
    if (this.phoneDim) this.phoneDim.setVisible(false);
    this.phoneOpen = false;
    if (this.hud) this.hud.setVisible(true);
  },

  // 入境卡上选的国籍、护照号（打码）。马来西亚护照号是 A 开头，其他国家不写字母
  idInfo() {
    const n = this.profile.nationality;
    return { nation: n && n !== 'Other' ? n : 'Your country', pass: n === 'Malaysia' ? 'A•••••' : '••••••' };
  },

  phoneText(t, over = {}) {
    const objs = this.t2(t, over);
    objs.forEach(o => { o.x -= 164; o.y -= 180; });
    this.phoneC.add(objs);
    return objs;
  },

  // ---- 12306 护照注册（bj-22 / bj-23）----
  phoneSignup(s) {
    this.clearUI();
    this.mode = 'screen';
    // 护照上的名字 = 入境卡上填的姓和名（大写）
    const passportName = { surname: String(this.profile.family || 'TRAVELER').toUpperCase(), given: String(this.profile.name || 'ALEX').toUpperCase() };
    const id = this.idInfo();
    let fixed = false, failed = 0;
    const values = layer => {
      const F = FIELDS[layer];
      const v = fixed ? passportName : { surname: '', given: this.profile.name || 'Alex' };
      const color = '#3B1E14';
      this.phoneText({ text: id.nation, x: 44, y: F.nationality[4], size: 12, color: '#7A4224', anchor: 'lm' });
      if (v.surname) this.phoneText({ text: v.surname, x: 44, y: F.surname[4], size: 12, color, anchor: 'lm' });
      this.phoneText({ text: v.given, x: 44, y: F.given[4], size: 12, color, anchor: 'lm' });
      this.phoneText({ text: '••/••/••••', x: 44, y: F.dob[4], size: 12, color, anchor: 'lm' });
    };
    const fixHot = layer => {
      const F = FIELDS[layer];
      [F.surname, F.given].forEach(r => this.hot(r, () => {
        if (fixed) return;
        fixed = true;
        showForm('signup_fail', true);
      }, 0));
    };
    const showForm = (layer, hint = true) => {
      this.ui.removeAll(true);
      this.openPhone(layer, { text: { 'E••••••••': id.pass } });
      values(layer);
      if (layer === 'signup_fail') {
        fixHot(layer);
        if (!fixed && hint) this.ui.add(this.t2({ text: 'Tap a name field to copy it from your passport.', x: 330, y: 262, size: 12, color: '#FCEBC8', anchor: 'lm' }));
      }
      this.primary2(BTN.signup.Verify, verify);
    };
    const verify = () => {
      if (fixed) return okScreen();
      failed += 1;
      if (failed === 1) {
        showForm('signup_fail', false);
        this.phoneBonk(() => this.say2(s.fail || { speaker: 'mimi', face: 'bonk', text: { en: 'Bonk! Your name has to match your passport exactly.' } }, () => showForm('signup_fail')));
      } else {
        // 第二次再错：不顶头，只把两个名字栏标红
        const F = FIELDS.signup_fail;
        [F.surname, F.given].forEach(r => {
          const g = this.add.rectangle(r[0] - 164, r[1] - 180, r[2], r[3], 0, 0).setOrigin(0).setStrokeStyle(2, 0xC0392B);
          this.phoneC.add(g);
          this.tweens.add({ targets: g, alpha: 0.2, duration: 200, yoyo: true, repeat: 2 });
        });
      }
    };
    const okScreen = () => {
      this.ui.removeAll(true);
      this.openPhone('signup_ok', { text: { 'E••••••••': id.pass } });
      this.primary2(BTN.signup_ok.Continue, () => { this.closePhone(); this.next(); });
    };
    showForm('signup_form');
  },

  // 手机顶头：整台手机转 5°，左右抖，特效按 JSON 的 bonk
  phoneBonk(onDone) {
    const B = this.W.bonk2;
    const ph = this.phoneC;
    this.primary = null;
    this.mode = 'anim2';
    this.tweens.add({ targets: ph, angle: -5, duration: 80, onComplete: () =>
      this.tweens.add({ targets: ph, x: ph.x + 3, yoyo: true, repeat: 2, duration: 50, onComplete: () =>
        this.tweens.add({ targets: ph, angle: 0, duration: 400 }) }) });
    const fx = [];
    const burst = this.add.image(B.burst.x, B.burst.y, this.bk(B.burst.file)).setOrigin(0).setScale(0);
    this.tweens.add({ targets: burst, scale: { from: 0, to: 1.15 }, duration: 140, onComplete: () => this.tweens.add({ targets: burst, scale: 1, duration: 60 }) });
    this.tweens.add({ targets: burst, alpha: 0, delay: 1700, duration: 300 });
    fx.push(burst);
    B.stars.forEach((st, i) => {
      const img = this.add.image(st.x, st.y, this.bk(st.file)).setOrigin(0);
      const t0 = i * 300;
      const ev = this.time.addEvent({ delay: 16, loop: true, callback: () => {
        const a = ((this.time.now + t0) % 600) / 600 * Math.PI * 2;
        img.setPosition(st.x + Math.cos(a) * 3, st.y + Math.sin(a) * 3);
      } });
      img.once('destroy', () => ev.remove());
      fx.push(img);
    });
    const lines = this.add.image(B.motion_lines.x, B.motion_lines.y, this.bk(B.motion_lines.file)).setOrigin(0);
    this.tweens.add({ targets: lines, alpha: 0, duration: 100, yoyo: true, repeat: 1, onComplete: () => lines.setAlpha(0) });
    fx.push(lines);
    this.ui.add(fx);
    this.time.delayedCall(700, () => {
      this.mode = 'screen';
      if (onDone) onDone();
      this.time.delayedCall(1300, () => fx.forEach(f => f.destroy()));
    });
  },

  // ---- 扫码付款（bj-13）----
  phonePay(s) {
    this.clearUI();
    this.mode = 'screen';
    const amount = s.amount || 30;
    const money = `¥${amount.toFixed(2)}`;
    const pk = s.pack ? s.pack + '/' : '';   // 上海用 shanghai_v1/ 那套（便利店）
    const item = en(s.item) || (s.pack ? 'Convenience Store' : 'New Year Couplets');
    const names = n => ({ 'New Year Couplets': n, 'Convenience Store': n, 'Paid to New Year Couplets': 'Paid to ' + n, 'Paid to Convenience Store': 'Paid to ' + n });
    let typed = '';
    // 1. 扫码
    this.openPhone(pk + 'pay_scan');
    const toPay = () => {
      sfx(this, 'sfx_scan');   // 扫码「嘀」（C 12/19）
      this.ui.removeAll(true);
      this.openPhone(pk + 'pay_pay', { text: { ...names(item), '¥ 30.00': { text: '¥ ' } } });
      const amt = this.phoneC.list.filter(o => o.text === '¥ ');
      const render = () => amt.forEach(o => o.setText('¥ ' + (typed || '0')));
      render();
      const key = d => { if (typed.length < 4) { typed = (typed === '0' ? '' : typed) + d; render(); } };
      const back = () => { typed = typed.slice(0, -1); render(); };
      const rows = [214, 239, 264];
      [[1, 2, 3], [4, 5, 6], [7, 8, 9]].forEach((row, ri) => row.forEach((d, ci) => this.hot([84 + ci * 80 - 36, rows[ri] - 10, 72, 19], () => key(String(d)), 0)));
      this.hot([164 - 36, 289 - 10, 72, 19], () => key('0'), 0);
      this.hot([244 - 36, 289 - 10, 72, 19], back, 0);
      this.onKey = ev => {
        if (/^[0-9]$/.test(ev.key)) key(ev.key);
        else if (ev.key === 'Backspace') back();
      };
      const pay = () => {
        if (Number(typed) !== amount) {
          this.shake(amt, 3);
          return;
        }
        this.onKey = null;
        confirm();
      };
      this.primary2(BTN.pay_pay.Pay, pay);
      if (s.hint) this.say2({ speaker: 'mimi', face: 'smile', text: s.hint }, () => this.primary2(null, pay));
    };
    const confirm = () => {
      this.ui.removeAll(true);
      this.openPhone(pk + 'pay_confirm', { text: { ...names(item), '¥30.00': money, '¥ 30.00': `¥ ${amount.toFixed(2)}` } });
      this.primary2(BTN.pay_confirm['Confirm payment'], paid);
    };
    const paid = () => {
      this.ui.removeAll(true);
      this.openPhone(pk + 'pay_paid', { text: { ...names(item), '¥30.00': money } });
      sfx(this, 'sfx_pay_success', { delay: 150 });
      this.S.flags['paid-phone'] = true;   // 核查报告「实用技能」里的手机付款
      this.primary2(BTN.pay_paid.Done, () => { this.closePhone(); this.next(); });
    };
    this.primary2(null, toPay);
    const z = this.add.rectangle(24, 4, 280, 352, 0, 0).setOrigin(0).setInteractive({ useHandCursor: true });
    z.on('pointerdown', toPay);
    this.ui.add(z);
    this.ui.add(this.t2({ text: 'Tap the phone to scan', x: 330, y: 330, size: 12, color: '#FCEBC8', anchor: 'lm' }));
  },

  // =====================================================================
  // 上海（shanghai_v1）
  // =====================================================================
  // 玩家自己的半身像（正面待机帧），画到一张小图上：photo = 护照照片，circle = 边检右边圆框，avatar = 12306 乘客头像
  // 先量出这一帧头发和脸实际占多宽（卷发能到 30 px），按宽度缩放，整个头都放得进框，不会被裁成圆
  playerBust(kind) {
    const key = 'bust_' + kind;
    if (this.textures.exists(key)) this.textures.remove(key);
    const src = this.textures.get('player');
    if (!src || src.key === '__MISSING') return null;
    const fr = src.get(1);
    const img = fr.source.image;
    // 第 1 帧前 26 行（头 + 肩）里不透明像素的左右边界和最上面一行
    const probe = document.createElement('canvas');
    probe.width = 32; probe.height = 26;
    const pc = probe.getContext('2d');
    pc.drawImage(img, fr.cutX, fr.cutY, 32, 26, 0, 0, 32, 26);
    const px = pc.getImageData(0, 0, 32, 26).data;
    let x0 = 32, x1 = -1, y0 = 26;
    for (let y = 0; y < 26; y++) for (let x = 0; x < 32; x++) {
      if (px[(y * 32 + x) * 4 + 3] > 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); }
    }
    if (x1 < 0) { x0 = 4; x1 = 27; y0 = 2; }
    const hw = x1 - x0 + 1, cx = (x0 + x1 + 1) / 2;
    const cfg = {
      photo:  { wd: 30, ht: 30, round: false, bg: '#CDB19E', pad: 0, top: 2, maxK: 1 },
      circle: { wd: 50, ht: 50, round: true,  bg: '#CDB9A0', pad: 4, top: 4, maxK: 2 },
      avatar: { wd: 20, ht: 20, round: true,  bg: '#E9D9C0', pad: 2, top: 2, maxK: 1 },
    }[kind] || {};
    const { wd, ht, round, bg, pad, top, maxK } = cfg;
    const k = Math.min(maxK, (wd - pad * 2) / hw);
    const c = this.textures.createCanvas(key, wd, ht);
    const ctx = c.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    if (round) { ctx.beginPath(); ctx.arc(wd / 2, ht / 2, wd / 2, 0, Math.PI * 2); ctx.clip(); }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, wd, ht);
    // 头顶留 top px，头居中；只画这一帧（32×48）本身，缩放后比框宽也不会带进隔壁帧
    ctx.drawImage(img, fr.cutX, fr.cutY, 32, 48, wd / 2 - cx * k, top - y0 * k, 32 * k, 48 * k);
    ctx.restore();
    c.refresh();
    return key;
  },

  // 边检：交护照 → 盖章 → Welcome to China!
  showBorder2() {
    this.clearUI();
    this.mode = 'screen';
    const busts = () => {
      const ex = [];
      const ph = this.playerBust('photo'), ci = this.playerBust('circle');
      // 护照照片框是斜的：先用照片底色把图里的灰色占位人像整片盖掉，再放玩家半身像
      const g = this.add.graphics().fillStyle(0xCDB19E, 1)
        .fillPoints([{ x: 241, y: 263 }, { x: 273, y: 265 }, { x: 269, y: 296 }, { x: 235, y: 295 }], true);
      ex.push(g);
      if (ph) ex.push(this.add.image(240, 265, ph).setOrigin(0));
      if (ci) ex.push(this.add.image(506, 240, ci).setOrigin(0.5));
      return ex;
    };
    this.screen2('border_check_before', { extra: busts() });
    this.primary2(BTN.border_check_before['Hand over passport'], () => {
      this.clearUI();
      this.mode = 'screen';
      const items = this.screen2('border_check_stamped', { extra: busts() });
      // 印章已经画进图里：整张卡轻轻一震 + 一道白光，当作「啪」地盖下去
      const flash = this.add.rectangle(0, 0, 640, 360, 0xFFF6E0, 0.7).setOrigin(0);
      this.ui.add(flash);
      this.tweens.add({ targets: flash, alpha: 0, duration: 250 });
      this.cameras.main.shake(150, 0.004);
      sfx(this, 'sfx_camera');   // 边检拍照、按指纹：快门「咔嚓」（C 12/19）
      this.primary2(BTN.border_check_stamped.Continue, () => this.next());
    });
  },

  // 捶牛肉丸（B 12/13 chaoshan_v1.2 的 beefball；12/21 vv 接进剧情）：入住后、年夜饭前，厨房桌面特写。
  //   跟着节拍点 8 下（空格或点画面）：锤子落下 110 ms（带火花）→ 再停 90 ms → 举起；肉 1–2 下是块、3–5 下是碎、6–8 下是浆。
  //   节拍每 600 ms 一下，上面的小圆圈跟着闪；点得准跳「Nice!」，不准也算一下（只是小互动，不会失败）。
  //   坐标、帧时长、抛物线照 chaoshan_v1.2_layout.json 的 beefball。
  //   捶完：老板的手挤出丸子，停 700 ms → 抛物线飞进汤锅 → 水花 → 换成「手打潮汕牛肉丸！」，再点一下继续。
  showBeefball() {
    const K = n => 'bb_' + n;
    if (!this.textures.exists(K('bg'))) return this.next();   // 图没载到：跳过，不卡剧情
    this.clearUI();
    this.mode = 'screen';
    if (this.hud) this.hud.setVisible(false);
    if (this.mimi) this.mimi.setVisible(false);
    const ZH = !!window.__NH_ZH;
    const L = t => (ZH ? toZh(t) : t);
    const add = o => { this.ui.add(o); return o; };
    add(this.add.image(0, 0, K('bg')).setOrigin(0));
    const meat = add(this.add.image(320, 262, K('beef_chunk')));
    const mallets = add(this.add.image(0, 0, K('mallets_up')).setOrigin(0));
    const sparkL = add(this.add.image(214, 228, K('spark_L')).setOrigin(0).setVisible(false));
    const sparkR = add(this.add.image(399, 228, K('spark_R')).setOrigin(0).setVisible(false));
    const style = (size) => ({ fontFamily: this.FONT, fontSize: size + 'px', color: '#FCEBC8', stroke: '#3B1E14', strokeThickness: 2, resolution: this.res() });
    const title = add(this.add.text(320, 24, L('Tap on the beat!'), style(16)).setOrigin(0.5));
    const count = add(this.add.text(320, 44, '0 / 8', style(12)).setOrigin(0.5));
    // 节拍圈：数字右边一个小圆，每拍放大一下
    const beat = add(this.add.circle(356, 44, 4, 0xF3CF7A).setStrokeStyle(1, 0x3B1E14));
    const PERIOD = 600, t0 = this.time.now;
    const pulse = this.time.addEvent({ delay: PERIOD, loop: true, callback: () => {
      beat.setScale(1.8); this.tweens.add({ targets: beat, scale: 1, duration: 220 });
    } });
    let n = 0, busy = false, done = false;
    const stageOf = k => (k <= 2 ? 'beef_chunk' : k <= 5 ? 'beef_mince' : 'beef_paste');
    const nice = () => {
      const t = add(this.add.text(320, 70, 'Nice!', style(12)).setOrigin(0.5));
      this.tweens.add({ targets: t, y: 58, alpha: 0, duration: 500, onComplete: () => t.destroy() });
    };
    const finish = () => {
      done = true;
      pulse.remove(false);
      beat.setVisible(false);
      count.setVisible(false);
      // 老板的手挤出丸子
      const hb = this.textures.get(K('hand_ball')).getSourceImage();
      const hand = add(this.add.image(320 - hb.width / 2 + 10, 168, K('hand_ball')).setOrigin(0));
      mallets.setVisible(false);
      this.time.delayedCall(700, () => {
        hand.destroy();
        const ball = add(this.add.image(330 - 13, 230 - 12, K('ball')).setOrigin(0));
        let f = 0;
        this.time.addEvent({ delay: 70, repeat: 5, callback: () => {
          f += 1;
          const t = f / 6;
          const x = 330 + (546 - 330) * t, y = 230 + (172 - 230) * t - 70 * Math.sin(Math.PI * t);
          ball.setPosition(x - 13, y - 12);
          if (f === 6) {
            ball.destroy();
            sfx(this, 'sfx_nian_flee');   // 「扑通」：借用吓跑年兽的「嗖」声当入锅
            const seq = ['splash_s', 'splash_m', 'splash_l', 'splash_m'];
            const sp = add(this.add.image(546, 176, K(seq[0])).setOrigin(0.5, 1));
            seq.forEach((k, i) => this.time.delayedCall(i * 90, () => sp.setTexture(K(k))));
            this.time.delayedCall(seq.length * 90, () => {
              sp.destroy();
              title.setText(L('Hand-beaten Chaoshan beef balls!'));
              count.setText(L('Tap to continue')).setVisible(true);
              this.tweens.add({ targets: count, alpha: 0.4, duration: 500, yoyo: true, repeat: -1 });
              sfx(this, 'sfx_clear');
              this.primary = () => this.next();   // 再点一下 / 空格继续
            });
          }
        } });
      });
    };
    const hit = () => {
      if (busy || done) return;
      busy = true;
      n += 1;
      const off = (this.time.now - t0) % PERIOD;
      if (Math.min(off, PERIOD - off) < 140) nice();
      sfx(this, 'sfx_nian_hit');
      mallets.setTexture(K('mallets_down'));
      sparkL.setVisible(true); sparkR.setVisible(true);
      meat.setTexture(K(stageOf(n)));
      this.cameras.main.shake(60, 0.002);
      count.setText(n + ' / 8');
      this.time.delayedCall(110, () => { sparkL.setVisible(false); sparkR.setVisible(false); });
      this.time.delayedCall(200, () => {
        mallets.setTexture(K('mallets_up'));
        busy = false;
        if (n >= 8) this.time.delayedCall(260, finish);
      });
    };
    this.primary = hit;
  },

  // G20 快讯（12/21，课程原选题三）：机舱里刷到一条 G20 峰会的新闻。只写事实，不评价。
  //   B 画好 assets/g20/ui/news_flash_g20.png 就用它（版式照北京 news_flash）；没有就用代码画一张同色系的卡
  showG20News() {
    this.clearUI();
    this.mode = 'screen';
    if (this.hud) this.hud.setVisible(false);
    const ZH = !!window.__NH_ZH;
    const L1 = 'G20 leaders met in Miami, Dec 14–15, 2026.';
    const L2 = 'China called for openness and connectivity.';
    const SRC = 'Source: Xinhua, Dec 14, 2026';
    const items = [this.add.rectangle(0, 0, 640, 360, 0x000000, 0.36).setOrigin(0)];
    const txt = (t, x, y, size, color, bold) => this.t2({ text: t, x, y, size, color, anchor: 'mm', bold });
    if (this.textures.exists('g20_news')) {
      items.push(this.add.image(0, 0, 'g20_news').setOrigin(0));
    } else {
      const g = this.add.graphics();
      g.fillStyle(0x5A1A12, 1).fillRoundedRect(140, 92, 360, 196, 10);
      g.fillStyle(0xFCEBC8, 1).fillRoundedRect(144, 96, 352, 188, 8);
      g.lineStyle(1, 0xC8963C, 1).strokeRoundedRect(150, 102, 340, 176, 6);
      g.fillStyle(0xA0461F, 1).fillRoundedRect(166, 112, 78, 24, 5);   // NEWS 角标
      g.fillStyle(0x3F6B55, 1).fillRoundedRect(252, 112, 50, 24, 5);   // G20 角标
      g.fillStyle(0xC8963C, 1).fillRoundedRect(402, 251, 84, 22, 6);   // Got it
      g.fillStyle(0xA0461F, 1).fillRoundedRect(402, 249, 84, 20, 6);
      items.push(g);
      items.push(...txt(ZH ? '快讯' : 'NEWS', 205, 124, 12, '#FCEBC8', true), ...txt('G20', 277, 124, 12, '#FCEBC8', true));
    }
    items.push(...txt(L1, 320, 178, 16, '#4A2414', false), ...txt(L2, 320, 198, 16, '#4A2414', false), ...txt(SRC, 320, 238, 12, '#7A5A42', false));
    const B = this.textures.exists('g20_news');   // B g20_v1 的底图：按钮画在图里，字照北京快讯卡的位置
    items.push(...txt(ZH ? '知道了' : 'Got it', B ? 432 : 444, B ? 267 : 259, B ? 16 : 14, '#FCEBC8', true));
    this.ui.add(items);
    sfx(this, 'sfx_news', { delay: 150 });
    this.primary2(B ? [398, 254, 92, 28] : [402, 249, 84, 22], () => this.next());
  },

  // 帮完一位 G20 旅伴：右上角的手册按钮长出提示条「G20 旅伴 3 / 8」，接着下一步
  showG20Tally() {
    const T = (this.W.g20 && this.W.g20.travelers) || [];
    const n = T.filter(t => this.S.flags[t.id]).length;
    if (this.journalNote) this.journalNote('G20', `${n} / ${T.length}`);
    return this.next();
  },

  // 机场服务台开钱包：左边手机 → 右边手机，没轮到的那部压暗
  showWallet2(s) {
    const dimPhone = i => {
      const r = PHONES[i];
      const d = this.add.rectangle(r[0], r[1], r[2], r[3], 0x180E0A, 0.55).setOrigin(0);
      this.ui.add(d);
      return d;
    };
    const id = this.idInfo();
    const fix = { '•••• •••• •••• 4417': '•••• 4417', 'A••••••••': id.pass, 'Malaysia': id.nation };
    const step = n => {
      this.clearUI();
      this.mode = 'screen';
      if (n < 2) {
        this.screen2('wallet_a', { text: fix });
        dimPhone(n === 0 ? 1 : 0);
        if (n === 0) this.primary2(BTN.wallet_a['Add card'], () => step(1));
        else this.primary2(BTN.wallet_a.Next, () => step(2));
      } else {
        this.screen2('wallet_b', { text: fix });
        if (n === 2) { dimPhone(1); this.primary2(BTN.wallet_b.Verify, () => step(3)); }
        else {
          dimPhone(0);
          // 机场工作人员在左下角的小对话框里说一句
          const line = s.done || { speaker: 'staff', text: { en: 'Your card has been added!', zh: '您的卡已经绑好啦！' } };
          const { items } = this.drawLine2(line, 0, true, [16, 286]);
          this.ui.add(items);
          sfx(this, 'sfx_pay_success', { delay: 100 });   // 绑卡成功（C 12/19）
          this.primary2(BTN.wallet_b.OK, () => this.next());
        }
      }
    };
    step(0);
  },

  // 退税单：点 Cash / Card 切换，Confirm 继续；选了什么记在 flag 里
  showTaxRefund2(s) {
    let card = false;
    const amt = s.amount != null ? `¥${Number(s.amount).toFixed(2)}` : null;
    const show = () => {
      this.clearUI();
      this.mode = 'screen';
      const over = { ...(s.screenText || {}), 'A•••••••': this.idInfo().pass };
      if (amt) over['¥76.00'] = amt;
      this.screen2(card ? 'tax_refund_card' : 'tax_refund_cash', { text: over });
      this.hot(BTN.tax_refund.Cash, () => { card = false; show(); });
      this.hot(BTN.tax_refund.Card, () => { card = true; show(); });
      this.keyChoice = v => { card = !v; show(); };
      this.primary2(BTN.tax_refund.Confirm, () => {
        this.S.flags[card ? 'refund-epay' : 'refund-cash'] = true;   // 右边那个按钮现在写 E-pay（电子支付领取）
        sfx(this, 'sfx_coin');   // 拿到退款（C 12/19）
        this.next();
      });
    };
    show();
  },

  // ---------- 成都、潮汕的手机界面（订位、叫车、扫码点餐、民宿聊天） ----------
  // 手机图放在 spec 的 (x, y)；字的坐标相对手机左上角，y 是字身中线。右下角是咩咩的对话框。
  // opts.text：{原文字: 新文字 / {text, color…} / null}；opts.buttons：{按钮上的字: 点了做什么}，
  // 第一个按钮也接空格；opts.mimi：{face, text: {en, zh}} 换掉咩咩那两行；opts.hits：[{rect, fn}] 额外的点击区
  phone3(id, opts = {}) {
    const spec = this.W.ui2[this.uiId(id)];
    if (!spec) { this.showError('找不到界面', `ui 里没有「${id}」。`); return; }
    this.clearUI();
    this.mode = 'screen';
    if (this.hud) this.hud.setVisible(false);
    const ui = this.ui;
    ui.add(this.add.rectangle(0, 0, 640, 360, 0x180E0A, 0.59).setOrigin(0));
    const phoneParts = [this.add.image(spec.x, spec.y, this.tk(spec, spec.layer)).setOrigin(0)];
    ui.add(phoneParts[0]);
    const over = opts.text || {};
    const drawn = [];
    const zp = zhParagraphs(spec.text || [], t => t.text in over || Object.keys(opts.buttons || {}).includes(t.text));
    (spec.text || []).forEach((t, i) => {
      const pz = zp.get(i);
      if (pz === 'skip') return;
      if (pz) {
        pz.lines.forEach((ln, k) => this.t2({ ...t, text: ln, x: t.x + spec.x, y: pz.ys[k] + spec.y }).forEach(o => { ui.add(o); phoneParts.push(o); }));
        return;
      }
      let v = over[t.text];
      if (v === null) return;
      if (typeof v === 'string') v = { text: v };
      const items = this.t2({ ...t, x: t.x + spec.x, y: t.y + spec.y }, v || {});
      items.forEach(o => { ui.add(o); phoneParts.push(o); });
      drawn.push({ label: t.text, obj: items[0] });
    });
    (opts.extra || []).forEach(o => { ui.add(o); phoneParts.push(o); });
    // 咩咩的对话框
    const md = spec.mimi_dialog;
    if (md && opts.mimi !== false) {
      ui.add(this.add.image(0, 0, this.tk(spec, md.layer)).setOrigin(0));
      const face0 = (opts.mimi && opts.mimi.face) || (/portrait_mimi_(\w+)/.exec(md.portrait) || [])[1] || 'smile';
      const face = MIMI_FACE[face0] || 'smile';   // B 的大头像只有 6 种（happy 用 smile）
      const pf = `${this.W.ui2base}portraits/portrait_mimi_${face}.png`;
      if (this.has2(pf)) ui.add(this.add.image(290, md.portrait_bottom || 350, P + pf).setOrigin(0, 1));
      ui.add(this.add.rectangle(386, 274, 92, 18, 0x55645A).setOrigin(0).setStrokeStyle(2, 0xD9A441));
      ui.add(this.add.text(432, 283, this.Lx({ en: 'Mimi', zh: '咩咩' }), { fontFamily: this.FONT, fontSize: '12px', color: '#FCEBC8', resolution: this.res() }).setOrigin(0.5));
      const lines = opts.mimi && opts.mimi.text ? [this.Lx(opts.mimi.text)] : md.lines.map(l => (window.__NH_ZH ? toZh(l.text) : l.text));
      ui.add(this.add.text(390, 302, wrapZh(lines.join('\n'), 205, 12).join('\n'), { fontFamily: this.FONT, fontSize: '12px', color: '#4A2414', resolution: this.res(), lineSpacing: 4 }).setOrigin(0));
    }
    // 按钮：在画好的字周围放点击区
    let first = null;
    Object.entries(opts.buttons || {}).forEach(([label, fn]) => {
      const d = drawn.find(x => x.label === label);
      if (!d) return;
      const b = d.obj.getBounds();
      this.hot([b.x - 14, b.y - 5, b.width + 28, b.height + 10], fn);
      if (!first) first = fn;
    });
    (opts.hits || []).forEach(h => this.hot(h.rect, h.fn, 0));
    this.primary2(null, first || opts.space || (() => {}));
    // 12/17 vv：有按钮的界面，点按钮以外的地方不会继续（以前会当成按了第一个按钮），手机抖一下提示
    if (first) {
      this.needButton = () => { if (!this.tweens.isTweening(phoneParts[0])) this.shake(phoneParts, 3); };
    }
    return drawn;
  },

  // 成都：订年夜饭（B 12/14：没有候补了。除夕晚饭 17:00、19:00 都满，只剩 12:00 午饭，按 Book lunch）
  phoneBooking(s) {
    const done = () => this.next();
    this.phone3('booking', {
      // B 12/17 脚本定稿 cd-07a：订位界面旁边咩咩说
      mimi: { face: 'surprised', text: { en: 'Every dinner slot is full... Only lunch is left!', zh: '晚餐全满了……只剩午餐！' } },
      buttons: {
        'Book lunch': () => {
          this.S.flags['cd-lunch'] = true;
          this.phone3('booking', {
            text: { Open: { text: 'Booked', color: '#3E7A4A' }, 'Book lunch': { text: 'Booked!', color: '#FCEBC8' } },
            mimi: { face: 'wink', text: { en: 'Lunch on Feb 5 is booked! Dinner is full everywhere online.', zh: '2 月 5 日的午饭订好了！网上的晚饭都满了。' } },
            space: done
          });
          this.hot([0, 0, 640, 360], done, 0);
        },
        Back: done
      }
    });
  },

  // 潮汕：民宿聊天。长按（点）地址复制
  phoneChat(s) {
    const drawn = this.phone3('guesthouse_chat', { space: () => copy() });
    const addr = drawn.filter(d => /汕头|××路/.test(d.label)).map(d => d.obj.getBounds());
    let copied = false;
    const copy = () => {
      if (copied) return;
      copied = true;
      this.S.flags['cs-address'] = true;
      const b = addr[0];
      if (b) {
        const t = this.add.text(b.x + b.width / 2, b.y - 14, this.Lx({ en: 'Copied!', zh: '已复制' }), { fontFamily: this.FONT, fontSize: '10px', color: '#FCEBC8', backgroundColor: '#3B1E14', padding: { x: 4, y: 2 }, resolution: this.res() }).setOrigin(0.5);
        this.ui.add(t);
      }
      this.time.delayedCall(700, () => this.next());
    };
    if (addr.length) {
      const x0 = Math.min(...addr.map(b => b.x)) - 6, y0 = Math.min(...addr.map(b => b.y)) - 4;
      const x1 = Math.max(...addr.map(b => b.x + b.width)) + 6, y1 = Math.max(...addr.map(b => b.y + b.height)) + 4;
      this.hot([x0, y0, x1 - x0, y1 - y0], copy);
    }
  },

  // 潮汕：网约车。先空着目的地 → 贴上地址 → 叫车 → 司机快到了
  phoneRide(s) {
    const arriving = () => {
      sfx(this, 'sfx_honk', { delay: 250 });   // 叫到车、司机快到了：两声喇叭（C 12/19）
      this.phone3('ride_arriving', { buttons: { Call: () => this.next(), Message: () => this.next() }, space: () => this.next() });
    };
    const filled = () => this.phone3('ride_request', { buttons: { 'Request ride': arriving } });
    this.phone3('ride_request_empty', { buttons: { 'Where to?': filled }, text: { 'Request ride': { alpha: 0.45 } } });
  },

  // 潮汕：扫码点餐。菜单三页（第 1 页 B 画的四道，2、3 页 vv 12/17 用 AI 生成的八道）→ 想点几样点几样（同一道可以多份）
  //   → 按筛选不能点的菜盖掉 → 购物车 → 下单。购物车底图只画了两行，先盖掉，按实际点的菜一行行画
  phoneOrder(s) {
    // 菜单一行的中心 y、菜名 y、价格 y（手机里的坐标，照 B 的 layout）
    const ROW_Y = [124, 178, 231, 284], NAME_Y = [113, 168, 222, 274], PRICE_Y = [130, 185, 239, 291];
    // tags：meat 有肉，pork 猪肉，beef 牛肉，seafood 海鲜，lard 用猪油，ask 要问老板（菜头粿：有的店放猪油或虾米）
    //   第 1 页的 row = 菜单图上原来那一行的 y（购物车的小图从菜单图上剪）；其他页用 icon（assets/dishes_v1）
    //   价格、配料 C 再核一次（12/17 vv：鸭母捻有猪油；菜头粿不一定，问老板）
    const DISHES = [
      { zh: '牛肉丸粿条', p: 18, en: 'Beef ball noodles', short: 'noodles', meat: 1, beef: 1, row: 124 },
      { zh: '卤鹅片', p: 48, en: 'Braised goose', short: 'goose', meat: 1, row: 178 },
      { zh: '发粿', p: 6, en: 'Fa kueh', short: 'fa kueh', row: 231 },
      { zh: '卤猪脚', p: 38, en: 'Braised pork trotters', short: 'trotters', meat: 1, pork: 1, row: 284 },
      { zh: '蚝烙', p: 25, en: 'Oyster omelette', short: 'oyster omelette', seafood: 1, icon: 'haolao' },
      { zh: '牛肉丸汤', p: 20, en: 'Beef ball soup', short: 'beef ball soup', meat: 1, beef: 1, icon: 'niurouwan' },
      { zh: '鱼丸汤', p: 15, en: 'Fish ball soup', short: 'fish ball soup', seafood: 1, icon: 'yuwan' },
      { zh: '海鲜砂锅粥', p: 68, en: 'Seafood congee', short: 'congee', seafood: 1, icon: 'zhou' },
      { zh: '粿汁', p: 15, en: 'Kway chap', short: 'kway chap', meat: 1, pork: 1, icon: 'guozhi' },
      { zh: '菜头粿', p: 8, en: 'Radish cake', short: 'radish cake', ask: 1, icon: 'caitouguo' },
      { zh: '鸭母捻', p: 10, en: 'Sweet rice balls', short: 'sweet rice balls', lard: 1, icon: 'yamunian' },
      { zh: '草粿', p: 6, en: 'Grass jelly', short: 'grass jelly', icon: 'caoguo' }
    ];
    let page = 0;
    // 12/17 vv 定的规则：
    //   ① 锁菜看创建角色时选的饮食：选清真 → 这家没有清真认证，有肉的、用猪油的都不能点（12/17 vv：照旧版）；
    //      选素食 → 肉、海鲜、用猪油的都不能点。跟上面按哪个筛选无关
    //   ② 上面三个按钮（清真 / 素食 / 不含猪肉）只是筛选：只列出那一类人能吃的菜；再点一次取消，回到全部
    //   ③ 没有忌口的人点了筛选，咩咩说明「这些是给 X 的人吃的，你没有忌口，随便挑」
    //   进来时：选清真的默认开「清真」，选素食的默认开「素食」，其他不筛选
    const CHIPS = [[17, 50], [75, 57], [138, 49]];
    const diet = ((this.profile && this.profile.situation) || {}).diet;
    const mine = diet === 'Halal' ? 0 : diet === 'Vegetarian' ? 1 : -1;   // 自己的饮食对应哪个按钮
    let chip = mine;
    let asked = false;      // 问过老板菜头粿了没
    let askStep = 0;        // 1 = 咩咩教你问，等你点一下听老板回答
    let beefTold = false;   // 牛肉提醒只说一次
    const okFor = (k, d) => k === 0 ? !(d.meat || d.lard) : k === 1 ? !(d.meat || d.seafood || d.lard) : !(d.pork || d.lard);
    const shown = () => chip < 0 ? DISHES : DISHES.filter(d => okFor(chip, d));
    const pages = () => Math.max(1, Math.ceil(shown().length / 4));
    // 自己不能吃的原因；null = 可以点
    const why = d => {
      if (mine < 0 || okFor(mine, d)) return null;
      if (d.lard) return { en: 'Made with lard', zh: '用了猪油' };
      if (mine === 0) return { en: 'Not halal-certified', zh: '非清真认证' };
      return d.seafood ? { en: 'Seafood', zh: '海鲜' } : { en: 'Contains meat', zh: '有肉' };
    };
    // 菜头粿：自己有忌口、或开着筛选，又还没问过老板，就要先问
    const needAsk = d => d.ask && !asked && (mine >= 0 || chip >= 0);
    const CHIP_NAME = [{ en: 'halal', zh: '清真' }, { en: 'vegetarian', zh: '吃素' }, { en: 'no-pork', zh: '不吃猪肉' }];
    const chipSay = i => {
      if (mine < 0) return i === 1
        ? { en: "These are for vegetarians. You've no limits, so pick anything!", zh: '这些是给吃素的人的。你没有忌口，想吃什么随便挑！' }
        : { en: `These are for ${CHIP_NAME[i].en} eaters. You've no limits, so pick anything!`, zh: `这些是给${CHIP_NAME[i].zh}的人吃的。你没有忌口，想吃什么随便挑！` };
      if (i === 0) return { en: 'No halal label here, so only meat-free dishes. Baa.', zh: '这家没有清真认证，只列出不含肉的菜。咩。' };
      return i === 1 ? { en: 'Only dishes with no meat or seafood. Baa.', zh: '只列出不含肉、不含海鲜的菜。咩。' } : { en: 'Only dishes with no pork or lard. Baa.', zh: '只列出不含猪肉、猪油的菜。咩。' };
    };
    const CHIP_OFF = { en: 'Showing every dish. Baa.', zh: '全部的菜都列出来了。咩。' };
    const MAX_EACH = 3, MAX_KINDS = 3;   // 购物车只画得下三行
    const qty = {};
    const byName = n => DISHES.find(d => d.zh === n);
    const list = () => DISHES.filter(d => qty[d.zh]);
    const total = () => list().reduce((n, d) => n + d.p * qty[d.zh], 0);
    const count = () => list().reduce((n, d) => n + qty[d.zh], 0);
    const spec = () => this.W.ui2[this.uiId('order_menu')];
    const menuTex = () => this.tk(spec(), spec().layer);
    const said = mine >= 0 ? { en: `Only dishes you can eat (${CHIP_NAME[mine].en}). Tap one to add it!`, zh: `先只列出你能吃的（${['清真', '素食'][mine]}）。点一道菜就能加！` }
      : { en: 'No English on the menu! Tap a dish to add it. Tap ◀ ▶ up top for more.', zh: '菜单没有英文！点一道菜就能加。点上面的 ◀ ▶ 看更多。' };
    // 底图上第 1 页的字不画，按当前页自己画
    const HIDE = {};
    ['牛肉丸粿条', '¥18', '卤鹅片', '¥48', '发粿', '¥6', '卤猪脚', '¥38'].forEach(k => { HIDE[k] = null; });
    let mimiLine = null;
    const say = (en, zh) => { try { const u = new SpeechSynthesisUtterance(zh); u.lang = 'zh-CN'; u.rate = 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { /* 没有语音就算了 */ } };
    const menu = () => {
      const S0 = spec();
      const PAGES = pages();
      if (page >= PAGES) page = PAGES - 1;
      const rows = shown().slice(page * 4, page * 4 + 4);
      const extra = [];
      // 第 2、3 页：盖掉底图上的菜图，换成这一页的
      rows.forEach((d, i) => {
        const cy = ROW_Y[i];
        // 底图这一格画的不是这道菜（第 2、3 页，或筛选后挪了位置）：盖掉，换上这道的图
        if (d.row !== cy) {
          extra.push(this.add.rectangle(S0.x + 20, S0.y + cy - 23, 56, 46, 0xFEEBCC).setOrigin(0));
          if (d.row) {
            const ic = this.add.image(0, 0, menuTex()).setOrigin(0).setCrop(22, d.row - 20, 50, 40);
            ic.setPosition(S0.x, S0.y + cy - d.row);
            extra.push(ic);
          } else if (this.textures.exists('dish_' + d.icon)) extra.push(this.add.image(S0.x + 47, S0.y + cy, 'dish_' + d.icon));
        }
        extra.push(...this.t2({ text: d.zh, x: S0.x + 79, y: S0.y + NAME_Y[i], size: 12, color: '#3B1E14', anchor: 'lm' }));
        extra.push(...this.t2({ text: '¥' + d.p, x: S0.x + 79, y: S0.y + PRICE_Y[i], size: 16, color: '#3B1E14', anchor: 'lm' }));
        if (qty[d.zh]) extra.push(...this.t2({ text: '×' + qty[d.zh], x: S0.x + 150, y: S0.y + cy + 7, size: 12, color: '#3E7A4A', anchor: 'rm', bold: true }));
      });
      // 少于 4 道时把空着的格子盖掉
      for (let i = rows.length; i < 4; i++) extra.push(this.add.rectangle(S0.x + 16, S0.y + ROW_Y[i] - 28, 172, 56, 0xFEEBCC).setOrigin(0));
      // 三个筛选按钮：底图上 No pork 是黄色的，这里按现在选的重画
      const CH = S0.text.slice(0, 3);
      CHIPS.forEach(([cx, w], i) => {
        const g = this.add.graphics();
        g.fillStyle(i === chip ? 0xF6BE5B : 0xFEE8C7, 1).fillRect(S0.x + cx + 2, S0.y + 65, w - 3, 20);
        // 12/19 vv：有忌口的人只用自己那个按钮，别的变灰（吃素的不会看到清真的提示，反过来也一样）
        const off = mine >= 0 && i !== mine;
        extra.push(g, ...this.t2({ ...CH[i], x: S0.x + CH[i].x, y: S0.y + CH[i].y, bold: i === chip, alpha: off ? 0.35 : 1 }));
      });
      // 标题两边的花纹当翻页键，加个小箭头比较看得出来
      [[48, '◀', page > 0], [158, '▶', page < PAGES - 1]].forEach(([x, t, on]) => {
        extra.push(...this.t2({ text: t, x: S0.x + x, y: S0.y + 39, size: 10, color: '#7A3A1C', anchor: 'mm', bold: true, alpha: on ? 1 : 0.3 }));
      });
      // 不能点的菜：盖一层半透明，右边写原因；菜头粿还没问过老板就写「问老板」
      rows.forEach((d, i) => {
        const cy = ROW_Y[i];
        const r = why(d);
        if (r) {
          extra.push(this.add.rectangle(S0.x + 14, S0.y + cy - 26, 178, 52, 0xFEE8C7, 0.62).setOrigin(0));
          extra.push(...this.t2({ text: this.Lx(r), x: S0.x + 186, y: S0.y + cy + 17, size: 10, color: '#A0461F', anchor: 'rm', bold: true }));
        } else if (needAsk(d)) {
          extra.push(...this.t2({ text: this.Lx({ en: 'Ask the boss', zh: '问老板' }), x: S0.x + 186, y: S0.y + cy + 17, size: 10, color: '#3E7A4A', anchor: 'rm', bold: true }));
        }
      });
      // 底部「View cart」条：点过菜才出现
      if (count()) {
        const g = this.add.graphics();
        g.fillStyle(0xBF4932, 1).fillRoundedRect(S0.x + 24, S0.y + 312, 156, 20, 5);
        g.lineStyle(2, 0xE9B95E, 1).strokeRoundedRect(S0.x + 24, S0.y + 312, 156, 20, 5);
        extra.push(g, ...this.t2({ text: `View cart (${count()})   ¥${total()}`, x: S0.x + 102, y: S0.y + 322, size: 12, color: '#FCEBC8', anchor: 'mm', bold: true }));
      }
      const text = { ...HIDE, Menu: this.Lx({ en: `Menu ${page + 1}/${PAGES}`, zh: `菜单 ${page + 1}/${PAGES}` }) };
      this.phone3('order_menu', { text, extra, mimi: mimiLine ? { face: mimiLine.face || 'happy', text: mimiLine } : { text: said }, space: count() ? cart : () => {} });
      // 问老板：点一下听老板回答
      if (askStep === 1) {
        this.hot([0, 0, 640, 360], () => {
          askStep = 0; asked = true;
          mimiLine = { face: 'happy', en: 'Boss: 没有，素的！ No lard or shrimp. Order away!', zh: '老板说：没有，素的！没放猪油也没放虾米，可以点。' };
          menu();
        }, 0);
        return;
      }
      rows.forEach((d, i) => this.hot([S0.x + 14, S0.y + ROW_Y[i] - 26, 178, 52], () => tap(d), 0));
      // 翻页
      if (page > 0) this.hot([S0.x + 34, S0.y + 26, 26, 26], () => { page -= 1; mimiLine = null; menu(); }, 0);
      if (page < PAGES - 1) this.hot([S0.x + 146, S0.y + 26, 26, 26], () => { page += 1; mimiLine = null; menu(); }, 0);
      else if (PAGES === 1) this.hot([S0.x + 146, S0.y + 26, 26, 26], () => { mimiLine = { en: 'That is every dish on this list.', zh: '这一类就这几道。' }; menu(); }, 0);
      // 点筛选按钮：只列出那一类能吃的菜；再点一次取消（筛选只管看，不动购物车）
      CHIPS.forEach(([cx, w], i) => this.hot([S0.x + cx, S0.y + 63, w, 24], () => {
        if (mine >= 0 && i !== mine) {
          mimiLine = mine === 1 ? { en: 'You eat vegetarian, so use the vegetarian filter. Baa.', zh: '你吃素，看「素食」这一栏就好。咩。' }
            : { en: 'You picked halal, so use the halal filter. Baa.', zh: '你选的是清真，看「清真」这一栏就好。咩。' };
          return menu();
        }
        chip = chip === i ? -1 : i;
        page = 0;
        mimiLine = chip < 0 ? CHIP_OFF : chipSay(i);
        menu();
      }, 0));
      if (count()) this.hot([S0.x + 24, S0.y + 312, 156, 20], cart, 0);
    };
    const tap = d => {
      const r = why(d);
      if (r) {
        if (mine === 0 && d.zh === '卤猪脚') return detail();   // B 画的详情页就是卤猪脚（清真玩家点开，咩咩说含猪肉）
        mimiLine = d.lard ? { en: `${d.en} is made with lard. Let's skip it.`, zh: `${d.zh}是用猪油做的，跳过吧。` }
          : mine === 1 ? { en: `${d.en}: ${r.en.toLowerCase()}. You eat vegetarian, so skip it.`, zh: `${d.zh}${r.zh === '海鲜' ? '是海鲜' : '有肉'}，你吃素，跳过吧。` }
          : { en: `${d.en} has meat, and this shop isn't halal-certified. Skip it.`, zh: `${d.zh}有肉，这家又没有清真认证，跳过吧。` };
        return menu();
      }
      if (needAsk(d)) {
        askStep = 1;
        mimiLine = { face: 'wink', en: 'Ask the boss: 有猪油吗？ (yǒu zhūyóu ma?) Tap for the answer.', zh: '有的店会放猪油或虾米，问一下老板：「老板，有猪油吗？」点一下听回答。' };
        say('', '老板，菜头粿有没有放猪油和虾米？');
        return menu();
      }
      add(d);
    };
    const add = d => {
      if (!qty[d.zh] && list().length >= MAX_KINDS) {
        mimiLine = { en: `${MAX_KINDS} dishes is plenty for one! Remove one in the cart first.`, zh: `一个人 ${MAX_KINDS} 道够啦！要换的话先去购物车减掉一道。` };
        return menu();
      }
      qty[d.zh] = Math.min(MAX_EACH, (qty[d.zh] || 0) + 1);
      if (d.beef && !beefTold) {
        // vv 12/17：有些人因为信仰不吃牛，提一句（不点名哪个宗教）
        beefTold = true;
        mimiLine = { en: "It's beef! Some people skip beef for their faith.", zh: '加好了！提醒一下：这道是牛肉，有些人因为信仰不吃牛。' };
      } else {
        mimiLine = qty[d.zh] >= MAX_EACH
          ? { en: `${MAX_EACH} is plenty! Tap View cart when you're done.`, zh: `${MAX_EACH} 份够啦！点好了就看购物车。` }
          : { en: `${d.en} added! Add more, or tap View cart.`, zh: `加了${d.zh}！还可以再点，点好了看购物车。` };
      }
      menu();
    };
    const detail = () => this.phone3('order_detail', {
      buttons: {
        Skip: menu,
        'Add anyway': () => this.phone3('order_detail', { mimi: { face: 'surprised', text: { en: "You said no pork! Let's skip it. Baa.", zh: '你说过不吃猪肉的！跳过吧。咩。' } }, buttons: { Skip: menu } })
      }
    });
    // 购物车：最多三行
    const cart = (placed = false) => {
      const C0 = this.W.ui2[this.uiId('order_cart')];
      const rows = list();
      const extra = [this.add.rectangle(C0.x + 18, C0.y + 64, 169, 124, 0xFEEACA).setOrigin(0)];
      const dash = y => { const g = this.add.graphics(); g.fillStyle(0xE3C08E, 1); for (let x = 30; x < 182; x += 6) g.fillRect(C0.x + x, C0.y + y, 3, 1); return g; };
      rows.forEach((d, i) => {
        const cy = 84 + i * 40;
        if (d.row) {
          const my = d.row;
          const ic = this.add.image(0, 0, menuTex()).setOrigin(0).setScale(0.8).setCrop(22, my - 20, 50, 40);
          ic.setPosition(C0.x + 30 - 22 * 0.8, C0.y + cy - 16 - (my - 20) * 0.8);
          extra.push(ic);
        } else if (this.textures.exists('dish_' + d.icon)) {
          extra.push(this.add.image(C0.x + 50, C0.y + cy, 'dish_' + d.icon).setScale(0.8));
        }
        extra.push(...this.t2({ text: d.zh, x: C0.x + 72, y: C0.y + cy - 8, size: 12, color: '#3B1E14', anchor: 'lm' }));
        extra.push(...this.t2({ text: '¥' + d.p, x: C0.x + 72, y: C0.y + cy + 9, size: 16, color: '#3B1E14', anchor: 'lm' }));
        extra.push(...this.t2({ text: '×' + qty[d.zh], x: C0.x + 180, y: C0.y + cy, size: 12, color: '#3B1E14', anchor: 'rm' }));
        extra.push(dash(cy + 20));
        // 没下单前：点这一行减一份
        if (!placed) extra.push(...this.t2({ text: '−', x: C0.x + 160, y: C0.y + cy, size: 16, color: '#A0461F', anchor: 'mm', bold: true }));
      });
      // 底图上原来那两行的字不画，Total 换成实际金额
      const text = { '牛肉丸粿条': null, '¥18': null, '卤鹅片': null, '¥48': null, '×1': null, '¥66': '¥' + total(), 'Order placed': placed ? undefined : null };
      if (placed) {
        // C 12/14：金额在 200 元以下，外卡不收手续费（跟 sh-q5 对上）
        const t = total();
        const line = t < 200 ? { en: `¥${t}? Under ¥200, so no card fee. Baa.`, zh: `${t} 块？不到 200，外卡没有手续费。咩。` }
          : { en: `¥${t}. Over ¥200, so the foreign card fee applies.`, zh: `${t} 块，超过 200，外卡要收手续费。` };
        this.phone3('order_cart', { text, extra, mimi: { face: 'happy', text: line }, space: () => this.next() });
        this.hot([0, 0, 640, 360], () => this.next(), 0);
        return;
      }
      const names = rows.map(d => d.short);
      const what = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
      const line = rows.length
        ? { en: rows.length > 2 ? `${rows.length} dishes. Tap − to remove one.` : `${what[0].toUpperCase() + what.slice(1)}. Tap − to remove one.`, zh: `${rows.map(d => d.zh).join('、')}。点 − 减一份。` }
        : { en: 'Your cart is empty. Tap ◀ Menu to add something.', zh: '购物车是空的。点「◀ 菜单」去点菜。' };
      // 左上角返回：底图的小箭头旁边加字，比较看得出来
      extra.push(...this.t2({ text: this.Lx({ en: '◀ Menu', zh: '◀ 菜单' }), x: C0.x + 20, y: C0.y + 60, size: 10, color: '#A0461F', anchor: 'lm', bold: true }));
      this.phone3('order_cart', {
        extra, mimi: { face: 'wink', text: line },
        buttons: rows.length ? {
          'Place order': () => {
            this.S.flags['cs-ordered'] = true;
            this.S.order = rows.map(d => ({ dish: d.zh, qty: qty[d.zh] }));
            cart(true);
          }
        } : {},
        text: rows.length ? text : { ...text, 'Place order': { alpha: 0.4 } }
      });
      // 左上角的小箭头 / ◀ Menu：回菜单再加
      this.hot([C0.x + 12, C0.y + 22, 50, 46], () => { mimiLine = null; menu(); }, 0);
      rows.forEach((d, i) => this.hot([C0.x + 24, C0.y + 64 + i * 40, 163, 40], () => {
        qty[d.zh] -= 1;
        if (qty[d.zh] <= 0) delete qty[d.zh];
        cart();
      }, 0));
    };
    menu();
  },

  // ---------- 左上角：B 的日期倒计时牌 + 下一步 ----------
  drawHud2() {
    const spec = this.W.ui2[this.uiId('hud_date_countdown')];
    const { date, goal } = this.S.hud;
    if (date) {
      // "February 2, 2027  3 days to New Year's Eve" → "Feb 2" + "3"
      const m = /^([A-Za-z]{3})[a-z]*\s+(\d+)/.exec(date);
      const n = /(\d+)\s+days?/.exec(date);
      const eve = /New Year's Eve$/.test(date) && !n;
      this.hud.add(this.add.image(0, 0, this.tk(spec, spec.layer)).setOrigin(0));
      this.hud.add(this.t2(spec.text[0], { text: m ? `${m[1]} ${m[2]}` : date })[0]);
      this.hud.add(this.t2(spec.text[1], { text: n ? n[1] : (eve ? '0' : '') })[0]);
    }
    if (goal) {
      const t = this.add.text(14, date ? 50 : 10, '▶ ' + goal, { fontFamily: this.FONT, fontSize: '12px', color: '#FCEBC8', resolution: this.res() });
      this.hud.add(this.add.rectangle(8, t.y - 3, t.width + 12, t.height + 6, 0x2A140C, 0.82).setOrigin(0));
      this.hud.add(t);
    }
  }
};
