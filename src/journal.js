// 旅行手册 My Travel Journal（玩法说明 v2 第 7 节）：单页，四个分页
//   Badges：4 枚城市徽章（没拿到是灰的）+ 庙会的 4 枚印章
//   Tips：存下的服务卡标题，点开看步骤
//   Phrases：学过的中文（汉字、拼音、英文）
//   Fact-check Log：核查过的说法和结论（TRUE / FALSE / TRUE, BUT…），以及当时猜对没有
//   打开方式：地图右上角的书本按钮或按 J；庙会大厅右上角的书本按钮或按 J。打开时底下的场景暂停
//   B 还没出手册的图，先用卡片的颜色由代码画；B 出图后照图换

import { loadRec } from './minigames/common.js';

const CITIES = ['Shanghai', 'Beijing', 'Chengdu', 'Chaoshan'];
const TABS = ['Badges', 'Tips', 'Phrases', 'Fact-check Log'];
const STAMPS = [['nian', 'Nian Chaser'], ['lantern', 'Riddle Master'], ['yingge', 'Yingge Star'], ['mahjong', 'Tile Master']];
const VERDICT = { reveal_false: ['FALSE', 0xA0461F], reveal_true: ['TRUE', 0x3E7A4A], reveal_but: ['TRUE, BUT...', 0xC8963C], reveal_folk: ['FOLK BELIEF', 0x6A5AA0] };
const en = v => (v && typeof v === 'object' ? v.en : v) || '';
const zhOf = v => (v && typeof v === 'object' ? v.zh : '') || '';

// 记下学过的一句中文（地图里的出示卡、教中文、咩咩台词里「汉字, 拼音: 意思」的写法）
export function notePhrase(S, p) {
  if (!p || !p.zh) return;
  S.phrases = S.phrases || [];
  if (!S.phrases.some(x => x.zh === p.zh)) S.phrases.push({ zh: p.zh, pinyin: p.pinyin || '', en: p.en || '' });
}
export function phraseFromStep(s) {
  if (!s) return null;
  if (s.teach) return { zh: s.teach.zh, pinyin: s.teach.pinyin, en: en(s.teach.en || s.teach.meaning) };
  if (s.screen === 'phrase_nihao') {
    const t = s.screenText || {};
    return { zh: t['你好'] || '你好', pinyin: t['nǐ hǎo'] || 'nǐ hǎo', en: t.Hello || 'Hello' };
  }
  if (s.screen === 'phrase_xiexie') return { zh: '谢谢', pinyin: 'xièxie', en: 'Thank you' };
  if (s.screen === 'phrase_xinnianhao') return { zh: '新年好', pinyin: 'xīn nián hǎo', en: 'Happy New Year' };
  const m = /^([一-鿿]{2,6}), ([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü ]+): ([^.!?]+)/.exec(en(s.text));
  if (m) return { zh: m[1], pinyin: m[2], en: m[3] };
  return null;
}

// 书本按钮（手册图还没出，先用代码画）：24×22，赤陶底 + 金边 + 两页
export function bookButton(scene, x, y, fn) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.fillStyle(0x3B1E14, 0.9).fillRoundedRect(0, 0, 24, 22, 4).lineStyle(1, 0xC8963C, 1).strokeRoundedRect(0, 0, 24, 22, 4);
  g.fillStyle(0xA0461F, 1).fillRect(5, 5, 14, 12);
  g.fillStyle(0xFCEBC8, 1).fillRect(6, 6, 5, 10).fillRect(13, 6, 5, 10);
  g.fillStyle(0xC8963C, 1).fillRect(11, 5, 2, 12);
  c.add(g);
  const z = scene.add.rectangle(0, 0, 24, 22, 0, 0).setOrigin(0).setInteractive({ useHandCursor: true });
  z.on('pointerdown', (p, lx, ly, ev) => { if (ev) ev.stopPropagation(); fn(); });
  c.add(z);
  return c;
}

export class JournalScene extends Phaser.Scene {
  constructor() { super('Journal'); }

  init(data) {
    this.from = data.from;
    this.tab = data.tab || 0;
    this.page = 0;
    this.open = null;
  }

  preload() {
    const MG = 'assets/minigames_v2.2/';
    STAMPS.forEach(([k]) => { if (!this.textures.exists('mg_stamp_' + k)) this.load.image('mg_stamp_' + k, MG + `common/stamps/stamp_${k}.png`); });
    CITIES.forEach(c => { const k = 'badge_' + c.toLowerCase(); if (!this.textures.exists(k)) this.load.image(k, `assets/ui/badge/${k}.png`); });
    if (!this.textures.exists('mg_stamp_locked')) this.load.image('mg_stamp_locked', MG + 'common/stamps/stamp_locked.png');
  }

  create() {
    const cfg = this.registry.get('cfg');
    this.R = cfg.R; this.FONT = cfg.font;
    this.cameras.main.setZoom(this.R).centerOn(320, 180);
    this.S = this.registry.get('state') || { badges: [], cards: [], guesses: {}, phrases: [] };
    this.W = this.registry.get('world') || {};
    this.zh = this.S.lang === 'zh';
    this.add.rectangle(0, 0, 640, 360, 0x180E0A, 0.55).setOrigin(0).setInteractive();
    const g = this.add.graphics();
    g.fillStyle(0x5A1A12, 1).fillRoundedRect(56, 26, 528, 314, 10);
    g.fillStyle(0xFCEBC8, 1).fillRoundedRect(59, 29, 522, 308, 8);
    g.lineStyle(1, 0xC8963C, 1).strokeRoundedRect(66, 70, 508, 258, 4);
    this.T('My Travel Journal', 82, 46, 16, '#5A1A12', { bold: true, anchor: 'lm' });
    // 关闭
    this.T('✕ Close (J)', 568, 46, 10, '#7A4224', { anchor: 'rm' });
    this.hit([500, 36, 76, 20], () => this.close());
    this.tabG = this.add.graphics();
    this.tabT = [];
    TABS.forEach((t, i) => this.hit([70 + i * 127, 56, 123, 18], () => this.setTab(i)));
    this.body = this.add.container(0, 0);
    this.drawTabs();
    this.render();
    const k = this.input.keyboard;
    ['J', 'ESC'].forEach(n => k.on('keydown-' + n, () => this.close()));
    k.on('keydown-LEFT', () => this.flip(-1));
    k.on('keydown-RIGHT', () => this.flip(1));
    k.on('keydown-TAB', e => { e.preventDefault && e.preventDefault(); this.setTab((this.tab + 1) % 4); });
  }

  T(text, x, y, size, color, o = {}) {
    const t = this.add.text(x, y, String(text), {
      fontFamily: this.FONT, fontSize: size + 'px', color, resolution: this.R,
      ...(o.wrap ? { wordWrap: { width: o.wrap, useAdvancedWrap: true }, lineSpacing: 3 } : {})
    });
    t.setOrigin(o.anchor === 'mm' ? 0.5 : o.anchor === 'rm' ? 1 : 0, o.top ? 0 : 0.5);
    const out = [t];
    if (o.bold) out.push(this.add.text(x + 1, y, String(text), { fontFamily: this.FONT, fontSize: size + 'px', color, resolution: this.R }).setOrigin(t.originX, t.originY));
    if (o.into) o.into.add(out);
    return t;
  }
  hit(r, fn, into) {
    const z = this.add.rectangle(r[0], r[1], r[2], r[3], 0, 0).setOrigin(0).setInteractive({ useHandCursor: true });
    z.on('pointerdown', fn);
    if (into) into.add(z);
    return z;
  }

  drawTabs() {
    this.tabG.clear();
    this.tabT.forEach(t => t.destroy());
    this.tabT = [];
    TABS.forEach((t, i) => {
      const on = i === this.tab;
      this.tabG.fillStyle(on ? 0xA0461F : 0xF3DDB0, 1).fillRoundedRect(70 + i * 127, 56, 123, 18, 5);
      const tt = this.T(t, 70 + i * 127 + 61, 65, 10, on ? '#FCEBC8' : '#7A4224', { anchor: 'mm' });
      this.tabT.push(tt);
    });
  }
  setTab(i) { this.tab = i; this.page = 0; this.open = null; this.drawTabs(); this.render(); }
  flip(d) {
    if (this.pages == null) return;
    const p = Phaser.Math.Clamp(this.page + d, 0, this.pages - 1);
    if (p !== this.page) { this.page = p; this.open = null; this.render(); }
  }

  render() {
    this.body.removeAll(true);
    this.pages = null;
    [this.badges, this.tips, this.phrases, this.log][this.tab].call(this);
  }

  // 翻页：每页 n 条
  paged(list, n, draw) {
    this.pages = Math.max(1, Math.ceil(list.length / n));
    list.slice(this.page * n, this.page * n + n).forEach((it, k) => draw(it, k));
    if (this.pages > 1) {
      const b = this.body;
      this.T(`◀  ${this.page + 1} / ${this.pages}  ▶`, 320, 318, 10, '#7A4224', { anchor: 'mm', into: b });
      this.hit([270, 310, 30, 16], () => this.flip(-1), b);
      this.hit([340, 310, 30, 16], () => this.flip(1), b);
    }
  }
  empty(text) { this.T(text, 320, 190, 12, '#9A7A60', { anchor: 'mm', wrap: 420, into: this.body }); }

  // ---------- Badges ----------
  badges() {
    const b = this.body;
    this.T('City badges', 90, 88, 12, '#5A1A12', { bold: true, anchor: 'lm', into: b });
    CITIES.forEach((c, i) => {
      const x = 120 + i * 112, y = 130;
      const key = this.textures.exists('badge_' + c) ? 'badge_' + c : this.textures.exists('badge_' + c.toLowerCase()) ? 'badge_' + c.toLowerCase() : null;
      const got = (this.S.badges || []).some(x => String(x).toLowerCase() === c.toLowerCase());
      if (key) { const im = this.add.image(x, y, key).setScale(1.4); if (!got) im.setTintFill(0x5A3A2A).setAlpha(0.3); b.add(im); }
      this.T(c, x, y + 32, 10, got ? '#4A2414' : '#9A8A78', { anchor: 'mm', into: b });
    });
    this.T('New Year Fair stamps', 90, 196, 12, '#5A1A12', { bold: true, anchor: 'lm', into: b });
    const rec = loadRec();
    STAMPS.forEach(([k, name], i) => {
      const x = 120 + i * 112, y = 240;
      const got = !!rec.stamps[k];
      b.add(this.add.image(x, y, got ? 'mg_stamp_' + k : 'mg_stamp_locked'));
      this.T(name, x, y + 32, 10, got ? '#4A2414' : '#9A8A78', { anchor: 'mm', into: b });
    });
  }

  // ---------- Tips ----------
  tips() {
    const ids = (this.S.cards || []).filter(id => this.W.cards && this.W.cards[id] && this.W.cards[id].title);
    if (!ids.length) return this.empty('No tips saved yet. Tap "Save to handbook" on a service card during your trip.');
    if (this.open) return this.tipOpen(this.open);
    const b = this.body;
    this.paged(ids, 6, (id, k) => {
      const c = this.W.cards[id];
      const y = 92 + k * 36;
      const g = this.add.graphics();
      g.fillStyle(0xF3DDB0, 1).fillRoundedRect(84, y - 4, 472, 30, 5);
      b.add(g);
      this.T(this.zh && zhOf(c.title) ? zhOf(c.title) : en(c.title), 96, y + 11, 12, '#4A2414', { anchor: 'lm', into: b });
      this.T('Open ▶', 544, y + 11, 10, '#A0461F', { anchor: 'rm', into: b });
      this.hit([84, y - 4, 472, 30], () => { this.open = id; this.render(); }, b);
    });
  }
  tipOpen(id) {
    const b = this.body, c = this.W.cards[id];
    const L = v => (this.zh && zhOf(v) ? zhOf(v) : en(v));
    this.T('◀ Back', 84, 88, 10, '#A0461F', { anchor: 'lm', into: b });
    this.hit([80, 80, 60, 16], () => { this.open = null; this.render(); }, b);
    this.T(L(c.title), 320, 104, 12, '#5A1A12', { anchor: 'mm', into: b, bold: true });
    let y = 120;
    (c.steps || []).forEach((s, i) => {
      const t = this.T(`${i + 1}. ${L(s)}`, 90, y, 10, '#4A2414', { top: true, wrap: 460, into: b });
      y += t.height + 5;
    });
    const tips = c.tips || [];
    tips.slice(0, 2).forEach(s => {
      const t = this.T(`Watch out: ${L(s)}`, 90, y + 2, 10, '#A0461F', { top: true, wrap: 460, into: b });
      y += t.height + 7;
    });
    if (tips.length > 2) { this.T(`+${tips.length - 2} more tips on the card in the game`, 90, y + 2, 8, '#9A7A60', { top: true, into: b }); y += 14; }
    const src = c.source && (c.source.name || (typeof c.source === 'string' ? c.source : ''));
    if (src) this.T(`Source: ${src}`, 90, Math.min(y + 4, 310), 8, '#9A7A60', { top: true, wrap: 460, into: b });
  }

  // ---------- Phrases ----------
  phrases() {
    const list = this.S.phrases || [];
    if (!list.length) return this.empty('No phrases yet. Mimi will teach you some Chinese on the trip!');
    const b = this.body;
    this.paged(list, 6, (p, k) => {
      const col = k % 2, row = Math.floor(k / 2);
      const x = 84 + col * 240, y = 86 + row * 72;
      const g = this.add.graphics();
      g.fillStyle(0xF3DDB0, 1).fillRoundedRect(x, y, 232, 64, 6);
      b.add(g);
      this.T(p.zh, x + 14, y + 22, p.zh.length > 3 ? 16 : 20, '#A0461F', { anchor: 'lm', into: b, bold: true });
      this.T(p.pinyin, x + 14, y + 44, 10, '#7A4224', { anchor: 'lm', into: b });
      this.T(p.en, x + 14, y + 56, 10, '#4A2414', { anchor: 'lm', into: b });
    });
  }

  // ---------- Fact-check Log ----------
  log() {
    const Q = this.W.quizzes || {};
    const ids = Object.keys(this.S.guesses || {}).filter(id => Q[id]);
    if (!ids.length) return this.empty('Nothing checked yet. Guess TRUE or FALSE on the posts you see, then Mimi checks them with you.');
    const b = this.body;
    this.paged(ids, 4, (id, k) => {
      const q = Q[id];
      const y = 84 + k * 56;
      const rv = (q.card && typeof q.card.reveal === 'string' && q.card.reveal) || (q.answer ? 'reveal_true' : 'reveal_false');
      const [label, color] = VERDICT[rv] || VERDICT[q.answer ? 'reveal_true' : 'reveal_false'];
      const truth = q.answer;
      const right = this.S.guesses[id] === truth;
      const g = this.add.graphics();
      g.fillStyle(0xF3DDB0, 1).fillRoundedRect(84, y, 472, 50, 5);
      g.fillStyle(color, 1).fillRoundedRect(92, y + 8, 92, 16, 4);
      b.add(g);
      this.T(label, 138, y + 16, 9, '#FCEBC8', { anchor: 'mm', into: b, bold: true });
      this.T(right ? '✓ you guessed right' : '✗ not what you guessed', 138, y + 36, 8, right ? '#3E7A4A' : '#A0461F', { anchor: 'mm', into: b });
      const claim = this.zh && zhOf(q.question) ? zhOf(q.question) : en(q.question);
      this.T('“' + claim + '”', 196, y + 6, 10, '#4A2414', { top: true, wrap: 350, into: b });
    });
  }

  close() {
    this.registry.set('journalClosedAt', Date.now());   // 同一下 J 不要又把手册打开
    this.scene.stop();
    if (this.from) this.scene.resume(this.from);
  }
}
