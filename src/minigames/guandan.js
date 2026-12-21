// 掼蛋桌 Guandan Table（小游戏 5，玩法说明 v1 12/21）：第 1、2 关是教学残局，第 3 关真的打一局 2 对 2
//   座位：你在下（0），老板娘在右（1），搭档在上（2），老板在左（3）；按 0 → 1 → 2 → 3 轮流（逆时针）
//   搭档只能选主线里帮过的 G20 旅伴；一个都没帮过就是咩咩。对手是潮汕民宿的老板和老板娘
//   规则在 guandan_rules.js；台词在 data/guandan.json（C 核对）
//   B 的桌子、扑克牌、木牌还没交：桌子先借麻将桌底图，牌用代码画；印章是照 B 的风格画的占位图（common/stamps/stamp_guandan*.png、hub/stamps/stamp_guandan_24.png），B 交了直接覆盖

import { MG, MiniScene, loadRec, saveRec } from './common.js';
import { sfx } from '../audio.js';
import * as R from './guandan_rules.js';

const GAME = 'guandan';
const ZH = () => !!window.__NH_ZH;
const L = o => (o == null ? '' : typeof o === 'string' ? o : (ZH() && o.zh) || o.en || '');
const CODES = ['jp', 'us', 'gb', 'de', 'in', 'mx', 'id', 'br'];

// 关卡（玩法说明第 1 节）
const PUZZLES = {
  1: { hand: '3♣ 3♦ 5♠ 6♥ 7♣ 8♦ 9♠ J♥ J♣ J♦ 4♠ 4♥', lead: null },
  2: { hand: '7♠ 7♥ 7♣ 7♦ 9♣ 10♦ J♠ Q♥ 2♥ 5♠ 5♦', lead: { seat: 3, cards: 'K♠ K♥ K♦ 6♣ 6♦' } }
};

// 画面位置
const CW = 28, CH = 40, STEP = 18;          // 手牌：一张 28×40，每张露出 18
const SW = 20, SH = 28, SSTEP = 12;         // 桌上出的牌（小一号）
const HAND_Y = 304, RAISE = 6;
const PLATE = { 1: [528, 118], 2: [268, 8], 3: [8, 118] };   // 三个电脑座位的名牌左上角（宽 104 高 54）
const PILE = { 0: [320, 236], 1: [452, 150], 2: [320, 104], 3: [188, 150] };  // 每家最近一手的中心
const BTN = { hint: [150, 262, 64, 24], sort: [220, 262, 64, 24], pass: [356, 262, 64, 24], play: [426, 262, 64, 24] };

export class GuandanScene extends MiniScene {
  constructor() { super('Guandan'); }

  preload() {
    MiniScene.loadCommon(this);
    this.img('gd_table', 'mahjong/scene_mahjong_table_bg.png');   // B 的掼蛋桌交了以后换成 guandan/ 的图
    if (!this.cache.json.exists('gd_text')) this.load.json('gd_text', 'data/guandan.json');
    if (!this.cache.json.exists('data/g20.json')) this.load.json('data/g20.json', 'data/g20.json');
    CODES.forEach(c => { if (!this.textures.exists('gd_p_' + c)) this.load.image('gd_p_' + c, `assets/g20/portraits/portrait_g20_${c}_smile.png`); });
    if (!this.textures.exists('gd_p_mimi')) this.load.image('gd_p_mimi', 'assets/mimi/portrait/mimi_portrait_smile.png');
    if (!this.textures.exists('gd_p_left')) this.load.image('gd_p_left', 'assets/chaoshan_v1.2/portraits/portrait_cs_owner_smile.png');
    if (!this.textures.exists('gd_p_right')) this.load.image('gd_p_right', 'assets/chaoshan_v1.2/portraits/portrait_cs_owner_wife_smile.png');
  }

  create(data) {
    this.setup();
    this.time.paused = false;
    this.rulesOpen = false;
    this.TX = this.cache.json.get('gd_text');
    this.add.image(0, 0, 'gd_table').setOrigin(0);
    this.pauseButton();
    this.layer = this.add.container(0, 0);
    this.ui = this.add.container(0, 0).setDepth(1000);
    this.rec = loadRec();
    this.levels = ((this.rec.games[GAME] || {}).levels) || {};
    if (data && data.level) return this.pickPartner(data.level, data.partner);
    this.menu();
  }

  helped() {
    const st = this.registry.get('state') || {};
    let flags = { ...(st.flags || {}) };
    try { const sv = JSON.parse(localStorage.getItem('nianhao_save_v1') || 'null'); if (sv && sv.state && sv.state.flags) flags = { ...sv.state.flags, ...flags }; } catch (e) { /* 读不到存档就算了 */ }
    return CODES.filter(c => flags['g20-' + c]);
  }
  nameOf(code) {
    if (code === 'mimi') return ZH() ? '咩咩' : 'Mimi';
    const g = this.cache.json.get('data/g20.json') || {};
    const n = (g.npcs || []).find(x => x.id === 'g20-' + code);
    return n ? L(n.name) : code;
  }

  // ---------- 小面板（规则卡、选关、选搭档、结果都用它） ----------
  panel(w, h) {
    this.closeCard();
    const c = this.openCard(null);
    const x = 320 - w / 2, y = 180 - h / 2;
    const g = this.add.graphics();
    g.fillStyle(0x5A1A12, 1).fillRoundedRect(x - 4, y - 4, w + 8, h + 8, 10);
    g.fillStyle(0xFCEBC8, 1).fillRoundedRect(x, y, w, h, 8);
    g.lineStyle(1, 0xC8963C, 1).strokeRoundedRect(x + 6, y + 6, w - 12, h - 12, 6);
    c.add(g);
    return { c, x, y, w, h };
  }
  button(c, r, label, fn, opts = {}) {
    const g = this.add.graphics();
    const on = opts.enabled !== false;
    g.fillStyle(on ? (opts.color || 0xA0461F) : 0x9C8B74, 1).fillRoundedRect(r[0], r[1] + 2, r[2], r[3], 6);
    g.fillStyle(on ? (opts.top || 0xC8643A) : 0xB8A88E, 1).fillRoundedRect(r[0], r[1], r[2], r[3] - 2, 6);
    c.add(g);
    this.T({ text: label, x: r[0] + r[2] / 2, y: r[1] + r[3] / 2 - 1, size: opts.size || 12, color: '#FCEBC8', anchor: 'mm', bold: true }).forEach(o => c.add(o));
    if (on) { const z = this.hit(r, fn); c.add(z); }
    return g;
  }

  menu() {
    this.state = 'READY';
    const P = this.panel(420, 260);
    const { c, x, y } = P;
    this.T({ text: L(this.TX.title), x: 320, y: y + 24, size: 16, color: '#5A1A12', anchor: 'mm', bold: true }).forEach(o => c.add(o));
    const intro = ZH() ? this.TX.intro.zh : this.TX.intro.en;
    intro.forEach((t, i) => this.T({ text: t, x: 320, y: y + 50 + i * 16, size: 10, color: '#4A2414', anchor: 'mm' }).forEach(o => c.add(o)));
    [1, 2, 3].forEach((lv, i) => {
      const open = lv === 1 || this.levels[lv - 1];
      const bx = x + 26 + i * 126, by = y + 112;
      const g = this.add.graphics();
      g.fillStyle(open ? 0xF6E3C8 : 0xE2D3BC, 1).fillRoundedRect(bx, by, 116, 84, 6);
      g.lineStyle(2, open ? 0xA0461F : 0xB8A88E, 1).strokeRoundedRect(bx, by, 116, 84, 6);
      c.add(g);
      this.T({ text: (ZH() ? `第 ${lv} 关` : `Level ${lv}`), x: bx + 58, y: by + 16, size: 10, color: '#7A4224', anchor: 'mm' }).forEach(o => c.add(o));
      this.T({ text: L(this.TX.levels[i]), x: bx + 58, y: by + 36, size: 12, color: open ? '#5A1A12' : '#9C8B74', anchor: 'mm', bold: true }).forEach(o => c.add(o));
      const stars = this.levels[lv];
      const sub = !open ? (ZH() ? '先过上一关' : 'Clear the last level') : lv === 3 ? (stars ? (ZH() ? '打过了' : 'Played') : (ZH() ? '2 对 2' : '2 vs 2')) : (stars ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '☆☆☆');
      this.T({ text: sub, x: bx + 58, y: by + 60, size: 10, color: open ? '#A0461F' : '#9C8B74', anchor: 'mm' }).forEach(o => c.add(o));
      if (open) c.add(this.hit([bx, by, 116, 84], () => this.pickPartner(lv)));
    });
    this.button(c, [320 - 60, y + 214, 120, 28], ZH() ? '回到庙会' : 'Back to Fair', () => this.toFair());
    this.cardKey('ESC', () => this.toFair());
    this.cardKey('ONE', () => this.pickPartner(1));
    this.cardKey('TWO', () => { if (this.levels[1]) this.pickPartner(2); });
    this.cardKey('THREE', () => { if (this.levels[2]) this.pickPartner(3); });
  }

  // 选搭档：帮过的 G20 旅伴（手册 G20 页亮起来的人）；一个都没有就是咩咩
  pickPartner(level, partner) {
    const list = this.helped();
    if (partner || !list.length) return this.startLevel(level, partner || 'mimi');
    if (list.length === 1) return this.startLevel(level, list[0]);
    const P = this.panel(440, 230);
    const { c, y } = P;
    this.T({ text: ZH() ? '选一位搭档' : 'Choose your partner', x: 320, y: y + 22, size: 14, color: '#5A1A12', anchor: 'mm', bold: true }).forEach(o => c.add(o));
    this.T({ text: ZH() ? '只有你在旅途中帮过的 G20 旅伴才会来' : 'Only the G20 buddies you helped on your trip can join', x: 320, y: y + 42, size: 10, color: '#7A4224', anchor: 'mm' }).forEach(o => c.add(o));
    const cols = 4, fw = 96, fh = 70;
    list.forEach((code, i) => {
      const fx = 320 - (cols * fw + (cols - 1) * 8) / 2 + (i % cols) * (fw + 8), fy = y + 56 + Math.floor(i / cols) * (fh + 6);
      const g = this.add.graphics();
      g.fillStyle(0xF6E3C8, 1).fillRoundedRect(fx, fy, fw, fh, 6);
      g.lineStyle(2, 0xA0461F, 1).strokeRoundedRect(fx, fy, fw, fh, 6);
      c.add(g);
      c.add(this.face(code, fx + fw / 2, fy + 28, 44));
      this.T({ text: this.nameOf(code), x: fx + fw / 2, y: fy + fh - 10, size: 10, color: '#4A2414', anchor: 'mm', bold: true }).forEach(o => c.add(o));
      c.add(this.hit([fx, fy, fw, fh], () => this.startLevel(level, code)));
    });
    this.button(c, [320 - 50, y + 196, 100, 24], ZH() ? '返回' : 'Back', () => this.menu());
    this.cardKey('ESC', () => this.menu());
  }

  // 头像：取大头像上半截（脸），缩成 size × size
  face(who, cx, cy, size) {
    const key = { left: 'gd_p_left', right: 'gd_p_right', mimi: 'gd_p_mimi' }[who] || 'gd_p_' + who;
    const c = this.add.container(cx, cy);
    if (!this.textures.exists(key)) return c;
    const src = this.textures.get(key).getSourceImage();
    const side = Math.min(src.width, who === 'mimi' ? src.height : Math.round(src.width * 0.9));
    const g20 = this.cache.json.get('data/g20.json') || {};
    const tr = (g20.travelers || []).find(t => t.code === who);
    const top = (tr && tr.portrait_top) || 0;   // 头上有发髻的（索菲亚）往下裁一点
    const im = this.add.image(0, 0, key).setOrigin(0.5, 0).setCrop((src.width - side) / 2, top, side, side);
    im.setScale(size / side).setPosition(0, -size / 2 - top * size / side);
    c.add(im);
    return c;
  }

  // ---------- 开一关 ----------
  startLevel(level, partner) {
    this.closeCard();
    // 上一关留下的计时器、泡泡、轮到谁，全部清掉
    this.timers.forEach(t => t.remove(false));
    this.timers = [];
    Object.values(this.bubbles || {}).forEach(b => b && b.destroy());
    this.bubbles = {};
    Object.values(this.piles || {}).forEach(p => p && p.destroy());
    this.turn = -1;
    this.state = 'PLAYING';
    this.level = level;
    this.partner = partner;
    this.layer.removeAll(true);
    this.ui.removeAll(true);
    this.firstTime = !this.levels[level];
    this.bombs = { n: 0, bonus: 0 };
    this.handsPlayed = 0;
    this.out = [];
    this.lastLine = 0;
    this.sortMode = 'rank';
    this.selected = new Set();
    this.trick = { last: null, seat: -1, passed: new Set() };
    this.piles = { 0: null, 1: null, 2: null, 3: null };
    this.t0 = this.time.now;
    if (level === 3) {
      const hands = R.dealFour();
      this.hands = hands.map(h => R.sortHand(h));
    } else {
      const P = PUZZLES[level];
      this.hands = [R.sortHand(R.parse(P.hand)), [], [], []];
      this.fakeCount = { 1: 10, 2: 10, 3: 10 };
    }
    this.drawSeats();
    this.drawHand();
    this.drawButtons();
    this.T({ text: (ZH() ? `第 ${level} 关  ` : `Level ${level}  `) + L(this.TX.levels[level - 1]), x: 12, y: 18, size: 12, color: '#FCEBC8', anchor: 'lm', bold: true }).forEach(o => this.ui.add(o));
    sfx(this, 'sfx_card_flip');
    this.hintsLeft = 2;   // 12/21 vv：提示每关只能用 2 次，不然会一直想按
    const qb = this.add.container(0, 0).setDepth(900);   // 左上角「?」：随时再看规则卡
    this.button(qb, [10, 32, 22, 20], '?', () => this.rulesCard(level, null), { color: 0x3F6B55, top: 0x5C8A6E });
    this.ui.add(qb);
    // 第一次玩这一关：先看规则卡（12/21 vv：没有教学）
    const key = 'guandan_rules_' + level;
    if (!this.rec.tutorial[key]) {
      this.rec.tutorial[key] = true;
      const r = loadRec(); r.tutorial[key] = true; saveRec(r);
      this.rulesCard(level, () => this.begin(level));
    } else this.begin(level);
  }

  // 开场白，然后开打
  begin(level) {
    const hi = this.partner === 'mimi' ? this.TX.lines.mimi_hi : this.TX.lines.partner_hi;
    if (level === 3) {
      this.say(3, this.TX.lines.challenge, 2200);
      this.later(2300, () => this.say(2, hi, 2200));
      this.later(4600, () => this.nextTurn(Math.floor(Math.random() * 4)));
    } else if (level === 1) {
      this.say(2, hi, 1800);
      this.later(1900, () => this.nextTurn(0));
    } else {
      this.say(2, hi, 1600);
      this.later(1700, () => {
        const lead = PUZZLES[2].lead;
        this.playCards(lead.seat, R.parse(lead.cards, 5000));
        this.later(800, () => this.nextTurn(0));
      });
    }
  }

  // ---------- 规则卡：每关第一次玩先看；左上角「?」随时再看（看的时候牌局暂停） ----------
  rulesCard(level, then) {
    if (this.rulesOpen) return;
    this.rulesOpen = true;
    this.time.paused = true;
    const RC = this.TX.rules[level - 1];
    const box = this.add.container(0, 0).setDepth(9000);
    box.add(this.add.rectangle(0, 0, 640, 360, 0x2A120C, 0.55).setOrigin(0).setInteractive());
    // 高度照内容算；放在右上角三个按钮下面，不挡它们
    const nLines = (ZH() ? RC.zh : RC.en).length;
    const w = 460, h = 44 + nLines * 16 + ((RC.examples || []).length ? 56 : 0) + 46;
    const x = 300 - w / 2, y = Math.max(96, 196 - h / 2);
    const g = this.add.graphics();
    g.fillStyle(0x5A1A12, 1).fillRoundedRect(x - 4, y - 4, w + 8, h + 8, 10);
    g.fillStyle(0xFCEBC8, 1).fillRoundedRect(x, y, w, h, 8);
    g.lineStyle(1, 0xC8963C, 1).strokeRoundedRect(x + 6, y + 6, w - 12, h - 12, 6);
    box.add(g);
    this.T({ text: (ZH() ? '怎么玩：' : 'How to play: ') + L(this.TX.levels[level - 1]), x: 300, y: y + 22, size: 14, color: '#5A1A12', anchor: 'mm', bold: true }).forEach(o => box.add(o));
    const lines = ZH() ? RC.zh : RC.en;
    let ty = y + 44;
    lines.forEach(t => { this.T({ text: t, x: x + 24, y: ty, size: 10, color: '#4A2414', anchor: 'lm', wrap: w - 48 }).forEach(o => box.add(o)); ty += 16; });
    // 例子：一排牌型，每个下面写名字
    const ex = RC.examples || [];
    const totalW = ex.reduce((a, e) => a + (R.parse(e.cards).length - 1) * SSTEP + SW + 18, -18);
    let ex0 = Math.round(300 - totalW / 2);
    ex.forEach(e => {
      const cs = R.parse(e.cards, 9000);
      const ww = (cs.length - 1) * SSTEP + SW;
      cs.forEach((card, i) => box.add(this.cardFace(card, ex0 + i * SSTEP, ty + 6, SW, SH, true)));
      this.T({ text: L(e.name), x: ex0 + ww / 2, y: ty + 6 + SH + 10, size: 10, color: '#A0461F', anchor: 'mm', bold: true }).forEach(o => box.add(o));
      ex0 += ww + 18;
    });
    const close = () => {
      if (!this.rulesOpen) return;
      this.rulesOpen = false;
      this.time.paused = false;
      box.destroy();
      if (then) then();
    };
    this.button(box, [300 - 60, y + h - 38, 120, 28], ZH() ? '开始！' : "Let's play!", close);
    this.input.keyboard.once('keydown-SPACE', close);
  }

  count(seat) {
    if (this.level !== 3 && seat !== 0) return this.fakeCount[seat];
    return this.hands[seat].length;
  }
  team(seat) { return seat % 2; }

  // ---------- 画座位、手牌、按钮 ----------
  drawSeats() {
    if (this.seatUi) this.seatUi.forEach(o => o.destroy());
    this.seatUi = [];
    const who = { 1: 'right', 2: this.partner, 3: 'left' };
    const nm = { 1: L(this.TX.opponents.right), 2: this.nameOf(this.partner), 3: L(this.TX.opponents.left) };
    [1, 2, 3].forEach(s => {
      const [x, y] = PLATE[s];
      const g = this.add.graphics();
      const mine = s === 2;
      g.fillStyle(0x5A1A12, 0.92).fillRoundedRect(x, y, 104, 54, 7);
      g.fillStyle(mine ? 0x3F6B55 : 0x7A3A1C, 1).fillRoundedRect(x + 3, y + 3, 98, 48, 5);
      g.fillStyle(0xFCEBC8, 1).fillRoundedRect(x + 5, y + 5, 42, 44, 4);
      this.seatUi.push(g);
      this.seatUi.push(this.face(who[s], x + 26, y + 27, 40));
      this.seatUi.push(...this.T({ text: nm[s], x: x + 52, y: y + 15, size: 10, color: '#FCEBC8', anchor: 'lm', bold: true }));
      const n = this.count(s);
      const done = this.out.includes(s);
      const label = done ? this.place(s) : (ZH() ? `剩 ${n} 张` : `${n} left`);
      this.seatUi.push(...this.T({ text: label, x: x + 52, y: y + 37, size: 10, color: !done && n <= 10 ? '#FF9A7A' : '#F6E3C8', anchor: 'lm' }));
      if (!done && n <= 10 && this.level === 3) this.seatUi.push(...this.T({ text: '!', x: x + 98, y: y + 37, size: 12, color: '#FFD86A', anchor: 'rm', bold: true }));
      if (this.turn === s && this.state === 'PLAYING') {
        const r = this.add.graphics();
        r.lineStyle(2, 0xFFD86A, 1).strokeRoundedRect(x - 2, y - 2, 108, 58, 8);
        this.seatUi.push(r);
      }
    });
    this.seatUi.forEach(o => { o.setDepth && o.setDepth(500); this.layer.add(o); });
  }
  place(seat) {
    const i = this.out.indexOf(seat);
    return [ZH() ? '头游' : '1st', ZH() ? '二游' : '2nd', ZH() ? '三游' : '3rd', ZH() ? '末游' : '4th'][i] || '';
  }

  cardFace(card, x, y, w, h, small) {
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    const wild = R.isWild(card);
    g.fillStyle(0x5A1A12, 0.35).fillRoundedRect(1, 2, w, h, 3);
    g.fillStyle(0xFFFDF6, 1).fillRoundedRect(0, 0, w, h, 3);
    g.lineStyle(1, wild ? 0xE9A23B : 0x7A4224, 1).strokeRoundedRect(0, 0, w, h, 3);
    if (wild) g.lineStyle(1, 0xE9A23B, 1).strokeRoundedRect(2, 2, w - 4, h - 4, 2);
    c.add(g);
    const red = card.s === 'H' || card.s === 'D' || card.r === R.BIG_JOKER;
    const col = red ? '#C0392B' : '#2B2B2B';
    if (R.isJoker(card)) {
      this.T({ text: '王', x: (small ? 6 : 9), y: small ? 10 : 11, size: small ? 12 : 12, color: col, anchor: 'mm', bold: true }).forEach(o => c.add(o));
      if (!small) this.T({ text: card.r === R.BIG_JOKER ? '★' : '☆', x: 9, y: 26, size: 10, color: col, anchor: 'mm' }).forEach(o => c.add(o));
    } else {
      const rt = R.RANK_TXT(card.r);
      // 小牌只露出左边 12 px：点数和花色都写在左边
      this.T({ text: rt, x: small ? (rt.length > 1 ? 7 : 6) : (rt.length > 1 ? 10 : 8), y: small ? 8 : 10, size: small ? 10 : 12, color: col, anchor: 'mm', bold: !small || rt.length < 2 }).forEach(o => c.add(o));
      this.T({ text: R.SUIT_TXT[card.s], x: small ? 6 : 8, y: small ? 19 : 25, size: small ? 10 : 12, color: col, anchor: 'mm' }).forEach(o => c.add(o));
    }
    return c;
  }

  drawHand() {
    if (this.handUi) this.handUi.forEach(o => o.destroy());
    this.handUi = [];
    const hand = this.hands[0];
    const width = hand.length ? (hand.length - 1) * STEP + CW : 0;
    const x0 = Math.round(320 - width / 2);
    hand.forEach((card, i) => {
      const up = this.selected.has(card.id);
      const f = this.cardFace(card, x0 + i * STEP, HAND_Y - (up ? RAISE : 0), CW, CH);
      f.setDepth(600 + i);
      const w = i === hand.length - 1 ? CW : STEP;
      const z = this.add.rectangle(x0 + i * STEP, HAND_Y - RAISE, w, CH + RAISE, 0, 0).setOrigin(0).setInteractive({ useHandCursor: true }).setDepth(700 + i);
      z.on('pointerdown', () => this.toggle(card));
      this.handUi.push(f, z);
    });
    if (this.out.includes(0)) this.handUi.push(...this.T({ text: this.place(0), x: 320, y: HAND_Y + 20, size: 14, color: '#FFD86A', anchor: 'mm', bold: true }));
  }
  toggle(card) {
    if (this.turn !== 0 || this.state !== 'PLAYING' || this.rulesOpen) return;
    if (this.selected.has(card.id)) this.selected.delete(card.id); else this.selected.add(card.id);
    sfx(this, 'sfx_click');
    this.drawHand();
    this.drawButtons();
  }
  chosen() { return this.hands[0].filter(c => this.selected.has(c.id)); }

  drawButtons() {
    if (this.btnUi) this.btnUi.destroy();
    const c = this.add.container(0, 0).setDepth(800);
    this.btnUi = c;
    if (this.turn !== 0 || this.state !== 'PLAYING' || this.out.includes(0)) return;
    const sel = this.chosen();
    const h = sel.length ? R.best(sel, this.trick.last) : null;
    // 第 3 关：不合法、压不过时 Play 是灰的；残局：可以按，按了冒泡泡提示（玩法说明第 1 节）
    const canPlay = this.level === 3 ? !!h : sel.length > 0;
    const canPass = !!this.trick.last;
    this.button(c, BTN.hint, (ZH() ? '提示 ' : 'Hint ') + this.hintsLeft, () => this.hint(), { color: 0x3F6B55, top: 0x5C8A6E, enabled: this.hintsLeft > 0 });
    this.button(c, BTN.sort, ZH() ? '排序' : 'Sort', () => this.resort(), { color: 0x3F6B55, top: 0x5C8A6E });
    this.button(c, BTN.pass, ZH() ? '不出' : 'Pass', () => this.humanPass(), { enabled: canPass });
    this.button(c, BTN.play, ZH() ? '出牌' : 'Play', () => this.humanPlay(), { enabled: canPlay });
    if (h) this.T({ text: L({ en: R.TYPE_NAME[h.type][0], zh: R.TYPE_NAME[h.type][1] }), x: 320, y: 274, size: 10, color: '#FFD86A', anchor: 'mm', bold: true }).forEach(o => c.add(o));
  }

  resort() {
    this.sortMode = this.sortMode === 'rank' ? 'type' : 'rank';
    this.hands[0] = R.sortHand(this.hands[0], this.sortMode);
    this.drawHand();
  }
  hint() {
    if (this.hintsLeft <= 0) return;
    const all = R.plays(this.hands[0], this.trick.last);
    let pick = null;
    if (this.trick.last) pick = all.filter(c => !R.isBomb(c.h)).sort((a, b) => a.h.v - b.h.v)[0] || all.sort((a, b) => R.power(a.h) - R.power(b.h))[0];
    else pick = R.aiChoose(this.hands[0], {});
    if (this.level !== 3 && !this.trick.last) {
      // 残局：提示照解法给（能一次出最多张的组合）
      pick = all.filter(c => !R.isBomb(c.h)).sort((a, b) => b.cards.length - a.cards.length || (a.cards.some(R.isWild) - b.cards.some(R.isWild)))[0] || pick;
    }
    if (!pick) { this.say(2, { en: 'Nothing beats it. Pass!', zh: '压不过，不出吧！' }, 1600); return; }
    this.hintsLeft--;
    this.selected = new Set(pick.cards.map(c => c.id));
    this.drawHand();
    this.drawButtons();
  }

  // ---------- 轮流 ----------
  active(seat) { return this.level === 3 ? this.hands[seat].length > 0 : true; }

  nextTurn(seat) {
    if (this.state !== 'PLAYING') return;
    this.turn = seat;
    this.drawSeats();
    this.drawButtons();
    if (seat === 0) {
      if (this.out.includes(0)) return this.later(300, () => this.advance());
      this.tutorialTip();
      return;
    }
    const wait = this.out.includes(0) ? 450 : 600 + Math.random() * 400;   // 想一下（0.6–1.0 秒）
    this.later(wait, () => this.aiTurn(seat));
  }

  tutorialTip() {
    if (this.level === 3 || !this.firstTime) return;
    const left = this.hands[0].length;
    const T = this.TX.lines;
    if (this.level === 1) this.say(2, left === 12 ? T.l1_straight : left === 7 ? T.l1_full : left === 2 ? T.l1_pair : null, 2600);
    if (this.level === 2) this.say(2, left === 11 && this.trick.last ? T.l2_bomb : left === 7 ? T.l2_wild : null, 2600);
  }

  aiTurn(seat) {
    if (this.state !== 'PLAYING' || this.roundOver()) return;
    if (this.level !== 3) { this.passSeat(seat); return this.advance(); }   // 残局：电脑都不出
    const partner = (seat + 2) % 4;
    const opp = [1, 3].map(k => (seat + k) % 4).filter(s => this.hands[s].length).map(s => this.hands[s].length);
    const ch = R.aiChoose(this.hands[seat], { toBeat: this.trick.last, fromPartner: this.trick.seat === partner, oppMin: opp.length ? Math.min(...opp) : 99 });
    if (!ch && !this.trick.last) {   // 领出一定要出（理论上不会发生）
      const any = R.plays(this.hands[seat], null)[0];
      if (any) { this.playCards(seat, any.cards); return this.advance(); }
    }
    if (ch) this.playCards(seat, ch.cards);
    else this.passSeat(seat);
    this.advance();
  }

  humanPlay() {
    if (this.turn !== 0 || this.state !== 'PLAYING') return;
    const sel = this.chosen();
    if (!sel.length) return;
    const h = R.best(sel, this.trick.last);
    if (!h) {
      const any = R.interpret(sel).length;
      this.selected = new Set();
      this.drawHand(); this.drawButtons();
      sfx(this, 'sfx_wrong');
      this.say(2, any ? this.TX.lines.too_small : this.TX.lines.not_hand, 1800);
      return;
    }
    if (this.trick.last && this.trick.seat === 2 && this.level === 3) this.say(2, this.TX.lines.beat_partner, 1800, true);
    this.selected = new Set();
    this.handsPlayed++;
    this.playCards(0, sel, h);
    this.drawHand();
    this.advance();
  }
  humanPass() {
    if (this.turn !== 0 || this.state !== 'PLAYING' || !this.trick.last) return;
    if (this.level === 2) { this.say(2, this.TX.lines.l2_pass, 1800); return; }
    this.selected = new Set();
    this.passSeat(0);
    this.drawHand();
    this.advance();
  }

  playCards(seat, cards, h) {
    h = h || R.best(cards, this.trick.last);
    const ids = new Set(cards.map(c => c.id));
    if (seat === 0 || this.level === 3) this.hands[seat] = this.hands[seat].filter(c => !ids.has(c.id));
    else this.fakeCount[seat] = Math.max(1, this.fakeCount[seat] - cards.length);
    this.trick = { last: h, seat, passed: new Set() };
    this.showPile(seat, cards, h);
    sfx(this, 'sfx_card_flip');
    if (R.isBomb(h)) this.boom(seat, h);
    if (this.level === 3 && !this.hands[seat].length && !this.out.includes(seat)) {
      this.out.push(seat);
      if (seat === 1) this.later(300, () => this.say(1, this.TX.lines.wife_out, 2200, true));
      if (seat === 0) this.later(300, () => this.say(2, this.TX.lines.you_out, 2200, true));
    }
  }
  passSeat(seat) {
    this.trick.passed.add(seat);
    this.showPile(seat, null);
    sfx(this, 'sfx_click', { vol: 0.5 });
  }

  // 每家最近一手摆在自己那一边；Pass 显示小牌子
  showPile(seat, cards, h) {
    if (this.piles[seat]) this.piles[seat].destroy();
    const c = this.add.container(0, 0).setDepth(400);
    const [cx, cy] = PILE[seat];
    if (!cards) {
      const g = this.add.graphics();
      g.fillStyle(0x5A1A12, 0.85).fillRoundedRect(cx - 24, cy - 10, 48, 20, 6);
      c.add(g);
      this.T({ text: ZH() ? '不出' : 'Pass', x: cx, y: cy - 1, size: 10, color: '#FCEBC8', anchor: 'mm', bold: true }).forEach(o => c.add(o));
    } else {
      const sorted = R.sortHand(cards);
      const w = (sorted.length - 1) * SSTEP + SW;
      sorted.forEach((card, i) => c.add(this.cardFace(card, Math.round(cx - w / 2 + i * SSTEP), cy - SH / 2, SW, SH, true)));
      if (h) this.T({ text: L({ en: R.TYPE_NAME[h.type][0], zh: R.TYPE_NAME[h.type][1] }), x: cx, y: cy + SH / 2 + 8, size: 10, color: '#FFD86A', anchor: 'mm', bold: true }).forEach(o => c.add(o));
    }
    this.layer.add(c);
    this.piles[seat] = c;
  }

  // 炸弹：全桌震一下、放鞭炮（天王炸更响）
  boom(seat, h) {
    if (seat === 0) { this.bombs.n++; this.bombs.bonus += h.type === 'kings' ? 200 : h.type === 'sflush' ? 80 : 50; }
    this.cameras.main.shake(h.type === 'kings' ? 420 : 220, h.type === 'kings' ? 0.012 : 0.006);
    sfx(this, 'sfx_firecracker');
    const [cx, cy] = PILE[seat];
    const cols = [0xFFD86A, 0xF06A4A, 0xFCEBC8];
    for (let k = 0; k < (h.type === 'kings' ? 28 : 16); k++) {
      const a = Math.random() * Math.PI * 2, d = 20 + Math.random() * 30;
      const dot = this.add.rectangle(cx, cy, 3, 3, cols[k % 3]).setDepth(900);
      this.tweens.add({ targets: dot, x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, alpha: 0, duration: 520 + Math.random() * 300, onComplete: () => dot.destroy() });
    }
    if (this.level === 3) {
      if (seat === 2) this.later(400, () => this.say(2, this.TX.lines.partner_bomb, 1800, true));
      if (seat === 0) this.later(400, () => this.say(2, this.TX.lines.you_bomb, 1800, true));
    }
  }

  // 出完一手 / 不出之后：看这一轮是不是结束了、谁接着出
  advance() {
    if (this.state !== 'PLAYING') return;
    // 结束了就马上停：状态改成 ENDING，之后排好的出牌、轮到谁都不再动
    if (this.level !== 3) {
      if (!this.hands[0].length) { this.state = 'ENDING'; return this.later(700, () => this.puzzleDone()); }
    } else if (this.roundOver()) {
      this.state = 'ENDING';
      return this.later(900, () => this.roundDone());
    }
    const T = this.trick;
    const others = [0, 1, 2, 3].filter(s => s !== T.seat && this.active(s));
    if (T.last && others.every(s => T.passed.has(s))) {
      // 一轮结束：最后出牌的人重新领出；他已经出完了就由搭档接风
      let lead = T.seat;
      if (!this.active(lead)) {
        lead = (T.seat + 2) % 4;
        if (!this.active(lead)) lead = this.nextActive(T.seat);
        else if (lead !== 0) this.later(200, () => this.say(lead, this.TX.lines.jiefeng, 1600, true));
      }
      this.trick = { last: null, seat: -1, passed: new Set() };
      return this.later(700, () => { [0, 1, 2, 3].forEach(s => { if (this.piles[s]) { this.piles[s].destroy(); this.piles[s] = null; } }); this.nextTurn(lead); });
    }
    this.nextTurn(this.nextActive(this.turn));
  }
  nextActive(seat) {
    for (let k = 1; k <= 4; k++) { const s = (seat + k) % 4; if (this.active(s)) return s; }
    return seat;
  }
  roundOver() { return this.level === 3 && [0, 1].some(t => !this.hands[t].length && !this.hands[t + 2].length); }

  // ---------- 结束 ----------
  puzzleDone() {
    this.state = 'READY';
    const n = this.handsPlayed;
    const stars = n <= 3 ? 3 : n === 4 ? 2 : 1;
    const r = loadRec();
    const g = r.games[GAME] || {};
    g.levels = { ...(g.levels || {}) };
    g.levels[this.level] = Math.max(g.levels[this.level] || 0, stars);
    r.games[GAME] = g;
    saveRec(r);
    this.levels = g.levels;
    sfx(this, 'sfx_clear');
    const P = this.panel(320, 170);
    const { c, y } = P;
    this.T({ text: ZH() ? '过关！' : 'Level clear!', x: 320, y: y + 26, size: 16, color: '#5A1A12', anchor: 'mm', bold: true }).forEach(o => c.add(o));
    this.T({ text: '★'.repeat(stars) + '☆'.repeat(3 - stars), x: 320, y: y + 56, size: 16, color: '#E9A23B', anchor: 'mm', bold: true }).forEach(o => c.add(o));
    this.T({ text: ZH() ? `${n} 手出完` : `Out in ${n} plays`, x: 320, y: y + 82, size: 12, color: '#4A2414', anchor: 'mm' }).forEach(o => c.add(o));
    const next = () => this.startLevel(this.level + 1, this.partner);
    this.button(c, [320 - 140, y + 118, 84, 28], ZH() ? '再来' : 'Retry', () => this.startLevel(this.level, this.partner));
    this.button(c, [320 - 42, y + 118, 84, 28], ZH() ? '选关' : 'Levels', () => this.menu(), { color: 0x3F6B55, top: 0x5C8A6E });
    this.button(c, [320 + 56, y + 118, 84, 28], ZH() ? '下一关' : 'Next', next);
    this.cardKey('SPACE', next);
    this.cardKey('ENTER', next);
    this.cardKey('ESC', () => this.menu());
  }

  roundDone() {
    this.state = 'READY';
    this.drawSeats();
    // 没出完的两家按剩的张数排后面
    const rest = [0, 1, 2, 3].filter(s => !this.out.includes(s)).sort((a, b) => this.hands[a].length - this.hands[b].length);
    const order = [...this.out, ...rest];
    const us = s => s % 2 === 0;
    let kind = 'no_first', base = 300, grade = 'C';
    if (us(order[0])) {
      if (us(order[1])) { kind = 'double'; base = 1000; grade = 'S'; }
      else if (us(order[2])) { kind = 'first_third'; base = 700; grade = 'A'; }
      else { kind = 'first_last'; base = 500; grade = 'B'; }
    }
    const score = base + this.bombs.bonus;
    const r = loadRec();
    const g = r.games[GAME] || {};
    g.levels = { ...(g.levels || {}), 3: 1 };
    const secs = Math.round((this.time.now - this.t0) / 1000);
    if (this.out[0] === 0 && (g.fastest == null || secs < g.fastest)) g.fastest = secs;
    r.games[GAME] = g;
    saveRec(r);
    // 结算卡上方：搭档说一句自己国家的牌戏（C 核对）
    const P = this.panel(460, 190);
    const { c, y } = P;
    this.T({ text: L(this.TX.results[kind]), x: 320, y: y + 24, size: 12, color: '#5A1A12', anchor: 'mm', bold: true, wrap: 420 }).forEach(o => c.add(o));
    const places = order.map(s => `${this.place(s) || ['1st', '2nd', '3rd', '4th'][order.indexOf(s)]} ${s === 0 ? (ZH() ? '你' : 'You') : s === 2 ? this.nameOf(this.partner) : L(s === 1 ? this.TX.opponents.right : this.TX.opponents.left)}`);
    this.T({ text: places.join('   '), x: 320, y: y + 48, size: 10, color: '#7A4224', anchor: 'mm' }).forEach(o => c.add(o));
    c.add(this.face(this.partner, 120, y + 110, 48));
    const line = this.TX.hometown[this.partner] || this.TX.hometown.mimi;
    const bg = this.add.graphics();
    bg.fillStyle(0xF6E3C8, 1).fillRoundedRect(146, y + 78, 340, 64, 8);
    bg.lineStyle(1, 0xC8963C, 1).strokeRoundedRect(146, y + 78, 340, 64, 8);
    c.add(bg);
    this.T({ text: this.nameOf(this.partner), x: 156, y: y + 90, size: 10, color: '#A0461F', anchor: 'lm', bold: true }).forEach(o => c.add(o));
    this.T({ text: L(line), x: 156, y: y + 116, size: 10, color: '#4A2414', anchor: 'lm', wrap: 320 }).forEach(o => c.add(o));
    const go = () => { this.closeCard(); this.finish(GAME, { score, grade, cleared: true }); };
    this.button(c, [320 - 60, y + 152, 120, 26], ZH() ? '继续' : 'Continue', go);
    this.cardKey('SPACE', go);
    this.cardKey('ENTER', go);
  }

  // ---------- 泡泡 ----------
  // force：对局中的随口台词最多每 20 秒一句（玩法说明第 6 节）；教学提示不受限制
  say(seat, line, ms = 2000, chatter = false) {
    if (!line) return;
    if (chatter) {
      if (this.time.now - this.lastLine < 20000) return;
      this.lastLine = this.time.now;
    }
    if (this.bubbles && this.bubbles[seat]) this.bubbles[seat].destroy();
    this.bubbles = this.bubbles || {};
    const text = L(line);
    const pos = { 0: [320, 214], 1: [520, 104], 2: [320, 78], 3: [120, 104] }[seat];
    const c = this.add.container(0, 0).setDepth(1500);
    const t = this.T({ text, x: 0, y: 0, size: 10, color: '#4A2414', anchor: 'mm', wrap: 190 });
    const b = t[0].getBounds();
    const w = Math.min(206, Math.ceil(b.width) + 16), h = Math.ceil(b.height) + 12;
    let x = Math.round(pos[0] - w / 2), y = Math.round(pos[1] - h / 2);
    x = Math.max(6, Math.min(634 - w, x));
    const g = this.add.graphics();
    g.fillStyle(0x7A3A1C, 1).fillRoundedRect(x - 2, y - 2, w + 4, h + 4, 7);
    g.fillStyle(0xFFFDF6, 1).fillRoundedRect(x, y, w, h, 6);
    c.add(g);
    t.forEach(o => { o.setPosition(x + w / 2, y + h / 2); c.add(o); });
    this.bubbles[seat] = c;
    this.later(ms, () => { if (this.bubbles[seat] === c) { c.destroy(); this.bubbles[seat] = null; } });
  }
}
