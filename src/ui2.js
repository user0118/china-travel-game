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
import { sfx, voFor } from './audio.js';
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
    spec.text.forEach((t, i) => {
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
      sfx(this, 'sfx_stamp', { delay: 300 });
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
    z.on('pointerdown', (p, x, y, ev) => { ev && ev.stopPropagation && ev.stopPropagation(); fn(); });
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
      const measure = str => { probe.setText(str); return probe.getWrappedText(); };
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
    this.clearUI();
    this.mode = 'line';
    this.lastLine = line;
    let page = 0;
    const show = () => {
      this.ui.removeAll(true);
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
  showChoose2(options) {
    this.clearUI();
    this.mode = 'choice';
    this.choiceGo = [];
    const D = this.W.dialog2, C2 = D.choices;
    const [bx, by] = D.bottom_box.rect;
    const { items } = this.drawLine2({ speaker: 'mimi', face: 'curious', text: { en: 'What will you do?', zh: '你要怎么做？' } }, 0, false);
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
    this.screen2(id, { text: s.screenText, extra });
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
    if (/phrase_/.test(id)) {
      const st = s.screenText || {};
      const zh = st['新年好'] || st['你好'] || st['谢谢'] || (/xinnianhao/.test(id) ? '新年好' : /nihao/.test(id) ? '你好' : /xiexie/.test(id) ? '谢谢' : '');
      this.phraseAudio(voFor(zh), zh);
    }
  },

  // 章节字幕（B 的全屏图），同时更新左上角日期
  showChapter2(s) {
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
      this.next();
    };
    this.keyChoice = pick;
    this.hot(BTN.claim.True, () => pick(true));
    this.hot(BTN.claim.False, () => pick(false));
    // 12/15：中文模式卡上的字已经整张换成中文（zh_ui.js），下面不再加一行翻译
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
    (R.texts || []).forEach(t0 => {
      const t = sub[t0.text] != null ? { ...t0, text: sub[t0.text] } : t0;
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
      if (key) return sfx(this, key);
      if (!tts || this.sound.mute) return;
      try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(zh); u.lang = 'zh-CN'; u.rate = 0.8; speechSynthesis.speak(u); } catch (e) { /* 没有中文语音就算了 */ }
    };
    if (key || tts) setTimeout(speak, 350);
    this.hot(BTN.phrase_xiexie.Play, () => { speak(); logEvent('phrase', { id: key || zh }); });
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
    const ask = items.filter(o => o.text === 'ID, please!');
    const done = () => {
      this.clearUI();
      this.mode = 'screen';
      this.screen2('station_done');
      this.primary2(BTN.station_done.Completed, () => this.next());
    };
    const wrong = () => {
      ask.forEach(o => o.setText('Passport, please!'));
      this.shake(ask, 2);
    };
    this.hot(BTN.station_select.Phone, wrong);
    this.hot(BTN.station_select['Bank card'], wrong);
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
  // 玩家自己的半身像（正面待机帧），画到一张小图上：photo = 护照照片，circle = 右边圆框
  playerBust(kind) {
    const key = 'bust_' + kind;
    if (this.textures.exists(key)) this.textures.remove(key);
    const src = this.textures.get('player');
    if (!src || src.key === '__MISSING') return null;
    const fr = src.get(1);
    const img = fr.source.image;
    const k = kind === 'circle' ? 2 : 1;
    const size = kind === 'circle' ? 50 : 30, wd = kind === 'circle' ? 50 : 26;
    const c = this.textures.createCanvas(key, wd, size);
    const ctx = c.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    if (kind === 'circle') { ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2); ctx.clip(); }
    ctx.fillStyle = kind === 'circle' ? '#CDB9A0' : '#CDB19E';
    ctx.fillRect(0, 0, wd, size);
    // 头顶留 2 px，人物居中；只画到胸口
    const sw = Math.ceil(wd / k), sx = fr.cutX + 16 - sw / 2, sy = fr.cutY + 2;
    ctx.drawImage(img, sx, sy, sw, Math.ceil(size / k), 0, 2, sw * k, Math.ceil(size / k) * k);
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
      if (ph) ex.push(this.add.image(242, 265, ph).setOrigin(0));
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
      this.primary2(BTN.border_check_stamped.Continue, () => this.next());
    });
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
    ui.add(this.add.image(spec.x, spec.y, this.tk(spec, spec.layer)).setOrigin(0));
    const over = opts.text || {};
    const drawn = [];
    (spec.text || []).forEach(t => {
      let v = over[t.text];
      if (v === null) return;
      if (typeof v === 'string') v = { text: v };
      const items = this.t2({ ...t, x: t.x + spec.x, y: t.y + spec.y }, v || {});
      items.forEach(o => ui.add(o));
      drawn.push({ label: t.text, obj: items[0] });
    });
    (opts.extra || []).forEach(o => ui.add(o));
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
      ui.add(this.add.text(390, 302, lines.join('\n'), { fontFamily: this.FONT, fontSize: '12px', color: '#4A2414', resolution: this.res(), lineSpacing: 4, wordWrap: { width: 205, useAdvancedWrap: true } }).setOrigin(0));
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
    return drawn;
  },

  // 成都：订年夜饭（B 12/14：没有候补了。除夕晚饭 17:00、19:00 都满，只剩 12:00 午饭，按 Book lunch）
  phoneBooking(s) {
    const done = () => this.next();
    this.phone3('booking', {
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
    const arriving = () => this.phone3('ride_arriving', { buttons: { Call: () => this.next(), Message: () => this.next() }, space: () => this.next() });
    const filled = () => this.phone3('ride_request', { buttons: { 'Request ride': arriving } });
    this.phone3('ride_request_empty', { buttons: { 'Where to?': filled }, text: { 'Request ride': { alpha: 0.45 } } });
  },

  // 潮汕：扫码点餐。菜单（No pork）→ 想点几样点几样（同一道可以多份）→ 卤猪脚含猪肉要跳过 → 购物车 → 下单
  // 购物车底图只画了两行（粿条、卤鹅），所以先把那两行盖掉，按实际点的菜一行行画，菜的图从菜单上剪下来
  phoneOrder(s) {
    // [菜单上的中文名, 价格, 英文/中文名, 菜单上这一行图的中心 y（手机里的坐标）]
    const DISHES = [
      ['牛肉丸粿条', 18, { en: 'Beef ball noodles', zh: '牛肉丸粿条', short: 'noodles', meat: true }, 124],
      ['卤鹅片', 48, { en: 'Braised goose', zh: '卤鹅片', short: 'goose', meat: true }, 178],
      ['发粿', 6, { en: 'Fa kueh', zh: '发粿', short: 'fa kueh' }, 231],
      ['卤猪脚', 38, { en: 'Braised pork trotters', zh: '卤猪脚', short: 'trotters', meat: true, pork: true }, 284]
    ];
    // 菜单上方三个筛选：0 Halal、1 Vegetarian、2 No pork；-1 = 不筛选（默认按序章里填的饮食需要；
    //   12/17：「没有忌口」「其他」默认不筛选，猪肉也能点；再点一次选中的按钮就取消筛选）
    //   Halal：这家店没有清真认证，有肉的都不建议；Vegetarian：有肉的都不行；No pork：猪肉不行
    const CHIPS = [[17, 50], [75, 57], [138, 49]];
    const diet = ((this.profile && this.profile.situation) || {}).diet;
    let chip = diet === 'Vegetarian' ? 1 : diet === 'Halal' ? 0 : -1;
    const blocked = d => (chip < 0 ? false : chip === 2 ? d[2].pork : d[2].meat);
    const why = d => (chip === 2 ? { en: 'Contains pork', zh: '含猪肉' } : chip === 1 ? { en: 'Contains meat', zh: '有肉' } : { en: 'Not halal-certified', zh: '非清真认证' });
    const CHIP_SAY = [
      { en: 'No halal label here, so go meat-free. Baa.', zh: '这家没有清真认证，选不含肉的吧。咩。' },
      { en: 'Vegetarian: no meat. Fa kueh is a good pick!', zh: '素食：不含肉的才行。发粿可以点！' },
      { en: 'No pork: skip the braised trotters.', zh: '不含猪肉：卤猪脚就跳过吧。' }
    ];
    const CHIP_OFF = { en: 'No filter: order anything you like. Baa.', zh: '不筛选：想吃什么都可以点。咩。' };
    const MAX_EACH = 3;
    const qty = {};
    const list = () => DISHES.filter(d => qty[d[0]]);
    const total = () => list().reduce((n, d) => n + d[1] * qty[d[0]], 0);
    const count = () => list().reduce((n, d) => n + qty[d[0]], 0);
    const spec = () => this.W.ui2[this.uiId('order_menu')];
    const menuTex = () => this.tk(spec(), spec().layer);
    const said = { en: 'No English on the menu! Tap a dish to see more. Baa.', zh: '菜单没有英文！点一道菜看看。咩。' };
    let mimiLine = null;
    const menu = () => {
      const S0 = spec();
      // 价格旁边写份数
      const extra = [];
      DISHES.forEach(([name, , , cy]) => {
        if (!qty[name]) return;
        extra.push(...this.t2({ text: '×' + qty[name], x: S0.x + 150, y: S0.y + cy + 7, size: 12, color: '#3E7A4A', anchor: 'rm', bold: true }));
      });
      // 三个筛选按钮：底图上 No pork 是黄色的，这里按现在选的重画
      const CH = this.W.ui2[this.uiId('order_menu')].text.slice(0, 3);
      CHIPS.forEach(([cx, w], i) => {
        const g = this.add.graphics();
        g.fillStyle(i === chip ? 0xF6BE5B : 0xFEE8C7, 1).fillRect(S0.x + cx + 2, S0.y + 65, w - 3, 20);
        extra.push(g, ...this.t2({ ...CH[i], x: S0.x + CH[i].x, y: S0.y + CH[i].y, bold: i === chip }));
      });
      // 不能点的菜：盖一层半透明，右边写原因
      DISHES.forEach(d => {
        if (!blocked(d)) return;
        const cy = d[3];
        extra.push(this.add.rectangle(S0.x + 14, S0.y + cy - 26, 178, 52, 0xFEE8C7, 0.62).setOrigin(0));
        extra.push(...this.t2({ text: this.Lx(why(d)), x: S0.x + 186, y: S0.y + cy + 17, size: 10, color: '#A0461F', anchor: 'rm', bold: true }));
      });
      // 底部「View cart」条：点过菜才出现
      if (count()) {
        const g = this.add.graphics();
        g.fillStyle(0xBF4932, 1).fillRoundedRect(S0.x + 24, S0.y + 312, 156, 20, 5);
        g.lineStyle(2, 0xE9B95E, 1).strokeRoundedRect(S0.x + 24, S0.y + 312, 156, 20, 5);
        extra.push(g, ...this.t2({ text: `View cart (${count()})   ¥${total()}`, x: S0.x + 102, y: S0.y + 322, size: 12, color: '#FCEBC8', anchor: 'mm', bold: true }));
      }
      const drawn = this.phone3('order_menu', { extra, mimi: mimiLine ? { face: 'happy', text: mimiLine } : { text: said }, space: count() ? cart : () => {} });
      DISHES.forEach(([name, , label]) => {
        const d = drawn.find(x => x.label === name);
        if (!d) return;
        const b = d.obj.getBounds();
        const dish = DISHES.find(x => x[0] === name);
        this.hot([S0.x + 14, b.y - 8, 178, 42], () => {
          if (!blocked(dish)) return add(name);
          if (chip === 2 && dish[2].pork) return detail();
          mimiLine = chip === 1 ? { en: `${dish[2].en} has meat. You're eating vegetarian, so let's skip it.`, zh: `${dish[2].zh}有肉，你吃素，跳过吧。` }
            : { en: `${dish[2].en} has meat, and it's not halal-certified. Skip it.`, zh: `${dish[2].zh}有肉，又没有清真认证，跳过吧。` };
          menu();
        }, 0);
      });
      // 点筛选按钮：换筛选；购物车里不符合的菜自动拿掉
      CHIPS.forEach(([cx, w], i) => this.hot([S0.x + cx, S0.y + 63, w, 24], () => {
        chip = chip === i ? -1 : i;   // 再点一次 = 取消筛选
        if (chip < 0) { mimiLine = CHIP_OFF; return menu(); }
        const gone = DISHES.filter(d => qty[d[0]] && blocked(d));
        gone.forEach(d => { delete qty[d[0]]; });
        mimiLine = gone.length ? { en: CHIP_SAY[i].en + ` I took ${gone.map(d => d[2].short).join(' and ')} out of the cart.`, zh: CHIP_SAY[i].zh + `已经把${gone.map(d => d[2].zh).join('、')}从购物车拿掉了。` } : CHIP_SAY[i];
        menu();
      }, 0));
      if (count()) this.hot([S0.x + 24, S0.y + 312, 156, 20], cart, 0);
    };
    const add = name => {
      qty[name] = Math.min(MAX_EACH, (qty[name] || 0) + 1);
      const d = DISHES.find(x => x[0] === name);
      mimiLine = qty[name] >= MAX_EACH
        ? { en: `${MAX_EACH} is plenty! Tap View cart when you're done.`, zh: `${MAX_EACH} 份够啦！点好了就看购物车。` }
        : { en: `${d[2].en} added! Add more, or tap View cart.`, zh: `加了${d[2].zh}！还可以再点，点好了看购物车。` };
      menu();
    };
    const detail = () => this.phone3('order_detail', {
      buttons: {
        Skip: menu,
        'Add anyway': () => this.phone3('order_detail', { mimi: { face: 'surprised', text: { en: "You said no pork! Let's skip it. Baa.", zh: '你说过不吃猪肉的！跳过吧。咩。' } }, buttons: { Skip: menu } })
      }
    });
    // 购物车：最多三行（不含猪肉的菜只有三道）
    const cart = (placed = false) => {
      const C0 = this.W.ui2[this.uiId('order_cart')];
      const rows = list();
      const extra = [this.add.rectangle(C0.x + 24, C0.y + 64, 163, 124, 0xFEEACA).setOrigin(0)];
      const dash = y => { const g = this.add.graphics(); g.fillStyle(0xE3C08E, 1); for (let x = 30; x < 182; x += 6) g.fillRect(C0.x + x, C0.y + y, 3, 1); return g; };
      rows.forEach(([name, price, , my], i) => {
        const cy = 84 + i * 40;
        const ic = this.add.image(0, 0, menuTex()).setOrigin(0).setScale(0.8).setCrop(22, my - 20, 50, 40);
        ic.setPosition(C0.x + 30 - 22 * 0.8, C0.y + cy - 16 - (my - 20) * 0.8);
        extra.push(ic);
        extra.push(...this.t2({ text: name, x: C0.x + 72, y: C0.y + cy - 8, size: 12, color: '#3B1E14', anchor: 'lm' }));
        extra.push(...this.t2({ text: '¥' + price, x: C0.x + 72, y: C0.y + cy + 9, size: 16, color: '#3B1E14', anchor: 'lm' }));
        extra.push(...this.t2({ text: '×' + qty[name], x: C0.x + 180, y: C0.y + cy, size: 12, color: '#3B1E14', anchor: 'rm' }));
        extra.push(dash(cy + 20));
        // 没下单前：点这一行减一份
        if (!placed) extra.push(...this.t2({ text: '−', x: C0.x + 160, y: C0.y + cy, size: 16, color: '#A0461F', anchor: 'mm', bold: true }));
      });
      // 底图上原来那两行的字不画，Total 换成实际金额
      const text = { '牛肉丸粿条': null, '¥18': null, '卤鹅片': null, '¥48': null, '×1': null, '¥66': '¥' + total(), 'Order placed': placed ? undefined : null };
      if (placed) {
        // C 12/14：金额在 200 元以下，外卡不收手续费（跟 sh-q5 对上）
        const t = total();
        const say = t < 200 ? { en: `¥${t}? Under ¥200, so no card fee. Baa.`, zh: `${t} 块？不到 200，外卡没有手续费。咩。` }
          : { en: `¥${t}. Over ¥200, so the foreign card fee applies.`, zh: `${t} 块，超过 200，外卡要收手续费。` };
        this.phone3('order_cart', { text, extra, mimi: { face: 'happy', text: say }, space: () => this.next() });
        this.hot([0, 0, 640, 360], () => this.next(), 0);
        return;
      }
      const names = rows.map(d => d[2].short || d[2].en.toLowerCase());
      const what = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
      const line = rows.length
        ? { en: `${what[0].toUpperCase() + what.slice(1)}. Tap − to remove one.`, zh: `${rows.map(d => d[2].zh).join('、')}。点 − 减一份。` }
        : { en: 'Your cart is empty. Tap ◀ Menu to add something.', zh: '购物车是空的。点「◀ 菜单」去点菜。' };
      // 左上角返回：底图的小箭头旁边加字，比较看得出来
      extra.push(...this.t2({ text: this.Lx({ en: '◀ Menu', zh: '◀ 菜单' }), x: C0.x + 20, y: C0.y + 60, size: 10, color: '#A0461F', anchor: 'lm', bold: true }));
      this.phone3('order_cart', {
        extra, mimi: { face: 'wink', text: line },
        buttons: rows.length ? {
          'Place order': () => {
            this.S.flags['cs-ordered'] = true;
            this.S.order = rows.map(d => ({ dish: d[0], qty: qty[d[0]] }));
            cart(true);
          }
        } : {},
        text: rows.length ? text : { ...text, 'Place order': { alpha: 0.4 } }
      });
      // 左上角的小箭头 / ◀ Menu：回菜单再加
      this.hot([C0.x + 12, C0.y + 22, 50, 46], () => { mimiLine = null; menu(); }, 0);
      rows.forEach(([name], i) => this.hot([C0.x + 24, C0.y + 64 + i * 40, 163, 40], () => {
        qty[name] -= 1;
        if (qty[name] <= 0) delete qty[name];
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
