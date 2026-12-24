// 驱赶年兽 Chase Away Nian（玩法说明 v2 第 1 节 + B 的 nian/：俯视角 9 口缸，打地鼠）
//   先选道具（1 / 2 / 3 或点右边的格子），再点冒出来的年兽
//   小年兽：什么道具都怕，100；怕光年兽：只怕灯笼，200；怕吵年兽：只怕锣，200（第 2 关起）
//   大年兽：每关最后出来，三种道具各用一次才吓得跑，500
//   用错道具：年兽偷笑，连击断；点到邻居小孩：−200、连击断、少一条命；年兽溜掉：少一条命。共 3 条命
//   连击倍数：5 连 ×1.5，10 连 ×2，20 连 ×3
//   三关：小年、除夕、元宵（时长、同时最多几只、停留时间越来越紧）；每过一关补回一条命
//   12/24 vv：调简单。怕光、怕吵的头上直接画出要用的道具，停得更久；规则卡多一页「认清年兽」；第 2 关开始前再提醒一次
//   12/25 组员：太简单了 → 开始前选三种难度（流程不变）。简单 = 12/24 那版；普通更快；困难最快，头上不提示道具，要自己认
//   评级：吓跑的年兽占全部出现的比例 ≥90% S，≥75% A，≥55% B；三条命用完最多 B

import { MiniScene, loadRec } from './common.js';
import { sfx } from '../audio.js';

const TOOLS = ['couplet', 'lantern', 'gong'];
// 三关的名字、时长、会出现的年兽，三种难度都一样
const STAGES = [
  { name: 'Little New Year', secs: 30, kinds: ['small'] },
  { name: "New Year's Eve", secs: 35, kinds: ['small', 'light', 'noise'] },
  { name: 'Lantern Festival', secs: 35, kinds: ['small', 'light', 'noise', 'light', 'noise'] }
];
// 难度：每个数组是第 1、2、3 关。max 同时最多几只，stay 普通年兽停多久，special 怕光怕吵的停多久，gap 隔多久出一只，kid 出小孩的机会
//   icons 头上提示道具；bigAt 大年兽在最后几秒出来，bigStay 停多久；score 分数倍数
const LEVELS = [
  { name: 'Easy', info: 'Slow Nian, with tool hints', max: [2, 2, 3], stay: [3200, 2900, 2600], special: [4600, 4600, 4200], gap: [1300, 1200, 1050], kid: [0.08, 0.1, 0.12], icons: true, bigAt: 11, bigStay: 9000, bigMax: 2, score: 1 },
  { name: 'Normal', info: 'Faster Nian, with tool hints, score x1.5', max: [2, 3, 3], stay: [2200, 2000, 1800], special: [3000, 2900, 2600], gap: [1000, 900, 800], kid: [0.1, 0.12, 0.14], icons: true, bigAt: 9, bigStay: 7000, bigMax: 2, score: 1.5 },
  { name: 'Hard', info: 'Fastest Nian, no hints overhead, score x2', max: [3, 3, 4], stay: [1500, 1400, 1250], special: [2000, 1900, 1750], gap: [800, 700, 620], kid: [0.14, 0.16, 0.18], icons: false, bigAt: 7, bigStay: 5000, bigMax: 2, score: 2 }
];
let lastLv = 0;   // 再玩一次时，先选着上次的难度
const POINTS = { small: 100, light: 200, noise: 200, big: 500 };
const HINT = { light: 'Use the lantern!', noise: 'Use the gong!', big: 'Try another tool!' };
const WEAK = { small: null, light: 'lantern', noise: 'gong' };

export class NianScene extends MiniScene {
  constructor() { super('Nian'); }

  preload() {
    MiniScene.loadCommon(this);
    const N = 'nian/';
    this.img('ni_bg', N + 'scene_nian_jars_bg.png');
    [0, 1, 2].forEach(r => this.img('ni_fg' + r, N + `scene_nian_jars_fg_row${r}.png`));
    ['small', 'light', 'noise', 'big'].forEach(k => ['peek', 'idle', 'scared', 'smug'].forEach(p => this.img(`ni_${k}_${p}`, N + `sprites/nian_${k}_${p}.png`)));
    TOOLS.forEach(t => this.img('ni_icon_' + t, N + `tools/icon_${t}.png`));
    [1, 2, 3].forEach(i => this.img('mg_howto_nian' + (i - 1), N + `howto_nian_step${i}.png`));
    ['couplet', 'lantern', 'gong', 'haha', 'oops'].forEach(f => {
      if (!this.textures.exists('ni_fx_' + f)) this.load.spritesheet('ni_fx_' + f, `assets/minigames_v2.2/${N}fx/fx_${f}_sheet.png`, { frameWidth: 64, frameHeight: 64 });
    });
    ['tigerhat', 'lantern'].forEach(k => { if (!this.textures.exists('ni_kid_' + k)) this.load.spritesheet('ni_kid_' + k, `assets/npc/kid/npc_kid_${k}.png`, { frameWidth: 32, frameHeight: 48 }); });
  }

  create() {
    this.setup();
    this.N = this.L.nian;
    this.add.image(0, 0, 'ni_bg').setOrigin(0);
    [0, 1, 2].forEach(r => this.add.image(0, 0, 'ni_fg' + r).setOrigin(0).setDepth(15 + r * 10));
    ['couplet', 'lantern', 'gong', 'haha', 'oops'].forEach(f => {
      if (!this.anims.exists('ni_fx_' + f)) this.anims.create({ key: 'ni_fx_' + f, frameRate: 16, frames: this.anims.generateFrameNumbers('ni_fx_' + f) });
    });
    this.scoreHud();
    this.pauseButton();
    this.drawHud();
    this.score = 0; this.combo = 0; this.bestCombo = 0;
    this.spawned = 0; this.chased = 0; this.lives = 3; this.stage = -1; this.hintObjs = null; this.tool = 0;
    this.holes = this.N.holes.map((h, i) => ({ ...h, i, row: this.N.hole_rows.findIndex(r => r.includes(i)), who: null }));
    this.input.on('pointerdown', p => this.tap(p.worldX, p.worldY));
    const start = () => this.chooseLevel();
    if (loadRec().tutorial.nian) start();
    else this.howto('nian', { ...this.N.howto, next: 'Next' }, () => this.knowNian(start));
  }

  // 规则卡第 2 页：哪种年兽怕什么
  knowNian(onStart) {
    const c = this.openCard('mg_card_howto');
    const tx = this.L.common.cards.texts.howto;
    const cx = [1, 2, 3].map(i => tx[i].x);
    c.add(this.add.rectangle(108, 278, 130, 27, 0xFCE6C2).setOrigin(0));   // 盖掉「下次不再显示」的方框
    this.T(tx[0], { text: 'Know your Nian' }).forEach(o => c.add(o));
    [['light', 'Yellow eyes:', 'use the lantern', ['lantern']], ['noise', 'Big ears:', 'use the gong', ['gong']], ['big', 'Big Nian:', 'use all three', TOOLS]].forEach(([k, a, b, need], i) => {
      c.add(this.add.image(cx[i], 148, `ni_${k}_idle`));
      need.forEach((t, n) => c.add(this.add.image(cx[i] + (n - (need.length - 1) / 2) * 32, 190, 'ni_icon_' + t).setScale(need.length > 1 ? 0.75 : 1)));
      this.T({ ...tx[1], text: a, x: cx[i], y: 219, color: '#B8322A' }).forEach(o => c.add(o));
      this.T({ ...tx[1], text: b, x: cx[i], y: 235 }).forEach(o => c.add(o));
    });
    this.T({ ...tx[1], text: 'Other Nian fear any tool. Never tap the children!', x: 320, y: 260 }).forEach(o => c.add(o));
    [tx[5], tx[6]].forEach(t => this.T(t).forEach(o => c.add(o)));
    const go = () => { this.closeCard(); onStart(); }, back = () => this.toFair();
    this.hit(this.btnRect(tx[5], 112, 30), go, c);
    this.hit(this.btnRect(tx[6], 92, 30), back, c);
    // 上一页那下空格不要连着把这页也翻过去
    this.later(250, () => { if (this.card !== c) return; this.cardKey('SPACE', go); this.cardKey('ENTER', go); this.cardKey('ESC', back); });
  }

  // 选难度（样子和麻将选牌桌一样）
  chooseLevel() {
    const c = this.openCard(null);
    const g = this.add.graphics();
    g.fillStyle(0x5A1A12, 1).fillRoundedRect(150, 60, 340, 240, 8);
    g.fillStyle(0xFCEBC8, 1).fillRoundedRect(153, 63, 334, 234, 6);
    g.lineStyle(1, 0xC8963C, 1).strokeRoundedRect(159, 69, 322, 222, 4);
    c.add(g);
    this.T({ text: 'Choose a level', x: 320, y: 88, size: 16, color: '#5A1A12', anchor: 'mm', bold: true }).forEach(o => c.add(o));
    const rows = LEVELS.map((lv, i) => {
      const y = 126 + i * 50, bg = this.add.graphics();
      c.add(bg);
      this.T({ text: lv.name, x: 182, y: y - 6, size: 12, color: '#4A2414', anchor: 'lm', bold: true }).forEach(o => c.add(o));
      this.T({ text: lv.info, x: 182, y: y + 9, size: 10, color: '#7A4224', anchor: 'lm' }).forEach(o => c.add(o));
      this.hit([168, y - 20, 304, 42], () => go(i), c).on('pointerover', () => sel(i));
      return { bg, y };
    });
    const sel = i => {
      lastLv = i;
      rows.forEach((r, k) => {
        r.bg.clear().fillStyle(k === i ? 0xF6C85A : 0xF3DDB0, 1).fillRoundedRect(168, r.y - 20, 304, 42, 6);
        if (k === i) r.bg.lineStyle(2, 0xA0461F, 1).strokeRoundedRect(168, r.y - 20, 304, 42, 6);
      });
    };
    const go = i => { lastLv = i; this.lv = LEVELS[i]; this.closeCard(); this.state = 'PLAYING'; this.nextStage(); };
    this.T({ text: '↑ ↓ choose   Space play   Esc back', x: 320, y: 280, size: 10, color: '#7A4224', anchor: 'mm' }).forEach(o => c.add(o));
    sel(lastLv);
    // 上一页那下空格不要连着把这页也选掉
    this.later(250, () => {
      if (this.card !== c) return;
      this.cardKey('UP', () => sel((lastLv + 2) % 3));
      this.cardKey('DOWN', () => sel((lastLv + 1) % 3));
      this.cardKey('SPACE', () => go(lastLv));
      this.cardKey('ENTER', () => go(lastLv));
      this.cardKey('ESC', () => this.toFair());
    });
  }

  // ---------- HUD：关卡牌、时钟、三条命、右边的道具格 ----------
  drawHud() {
    const H = this.N.hud;
    const sp = H.stage_plate, tp = H.timer_plate;
    this.add.image(sp.xy[0], sp.xy[1], 'mg_stage_plate_30').setOrigin(0).setDepth(4000);
    this.stageT = this.T({ ...sp.text, x: sp.xy[0] + sp.text.dx, y: sp.xy[1] + sp.text.dy, anchor: 'mm', text: 'Stage 1' }).map(o => o.setDepth(4001));
    this.add.image(tp.xy[0], tp.xy[1], 'mg_timer_plate').setOrigin(0).setDepth(4000);
    this.timeT = this.T({ ...tp.text, x: tp.xy[0] + tp.text.dx, y: tp.xy[1] + tp.text.dy, anchor: 'mm', text: '0:30' }).map(o => o.setDepth(4001));
    this.lifeImgs = H.lives.xy.map(([x, y]) => this.add.image(x, y, 'mg_life_on').setOrigin(0).setDepth(4000));
    const S = H.tool_slots;
    this.slots = S.xy.map(([x, y], i) => {
      const bg = this.add.image(x, y, 'mg_tool_slot').setOrigin(0).setDepth(4000);
      this.add.image(x + S.icon_center.dx, y + S.icon_center.dy, 'ni_icon_' + TOOLS[i]).setDepth(4001);
      this.T({ ...S.key_label, x: x + S.key_label.dx, y: y + S.key_label.dy, anchor: 'mm', text: String(i + 1) }).forEach(o => o.setDepth(4001));
      this.hit([x, y, 50, 54], () => this.pick(i)).setDepth(4002);
      return { bg, x, y };
    });
    this.pick(0);
    ['ONE', 'TWO', 'THREE'].forEach((k, i) => this.key(k, () => this.pick(i)));
  }
  pick(i) {
    this.tool = i;
    this.slots.forEach((s, k) => s.bg.setTexture(k === i ? 'mg_tool_slot_selected' : 'mg_tool_slot').setX(k === i ? s.x - 1 : s.x));
  }
  setLives() { this.lifeImgs.forEach((im, k) => im.setTexture(k < this.lives ? 'mg_life_on' : 'mg_life_off')); }
  setClock(s) { this.timeT.forEach(o => o.setText(`0:${String(Math.max(0, s)).padStart(2, '0')}`)); }

  // ---------- 关卡 ----------
  nextStage() {
    this.stage += 1;
    if (this.stage >= STAGES.length) return this.end(true);
    const st = STAGES[this.stage];
    this.stageT.forEach(o => o.setText('Stage ' + (this.stage + 1)));
    this.left = st.secs;
    this.setClock(this.left);
    this.bigDone = false;
    const banner = this.T({ text: `Stage ${this.stage + 1}: ${st.name}`, x: 320, y: 170, size: 20, color: '#FCEBC8', anchor: 'mm', bold: true, depth: 4500 });
    const sh = this.add.rectangle(0, 150, 640, 40, 0x180E0A, 0.6).setOrigin(0).setDepth(4499);
    if (this.stage > 0 && this.lives < 3) { this.lives += 1; this.setLives(); }   // 过一关补回一条命
    // 第 2 关第一次出现怕光、怕吵的年兽：先提醒该用什么
    const tips = [];
    if (this.stage === 1) {
      sh.setSize(640, 130);
      [['light', 'lantern', 'Yellow eyes:', 'use the lantern', 190], ['noise', 'gong', 'Big ears:', 'use the gong', 450]].forEach(([k, t, a, b, x]) => {
        tips.push(this.add.image(x - 62, 236, `ni_${k}_idle`).setDepth(4500), this.add.image(x + 4, 236, 'ni_icon_' + t).setDepth(4500));
        tips.push(...this.T({ text: a, x: x + 32, y: 227, size: 12, color: '#F3CF7A', anchor: 'lm', depth: 4500 }), ...this.T({ text: b, x: x + 32, y: 245, size: 12, color: '#FCEBC8', anchor: 'lm', depth: 4500 }));
      });
    }
    this.running = false;
    this.later(tips.length ? 4200 : 1300, () => {
      [...banner, ...tips].forEach(o => o.destroy()); sh.destroy();
      this.running = true;
      this.tick = this.time.addEvent({ delay: 1000, loop: true, callback: () => this.second() });
      this.timers.push(this.tick);
      this.spawnLoop();
    });
  }

  second() {
    if (this.state !== 'PLAYING') return;
    this.left -= 1;
    this.setClock(this.left);
    if (this.left === this.lv.bigAt && !this.bigDone) this.spawnBig();
    if (this.left <= 0) {
      this.tick.remove(false);
      this.running = false;
      // 等场上的都退场再进下一关
      this.later(1400, () => { this.holes.forEach(h => this.retract(h, true)); this.later(500, () => this.nextStage()); });
    }
  }

  spawnLoop() {
    if (!this.running || this.state === 'FINISHED') return;
    const st = STAGES[this.stage], lv = this.lv, n = this.stage;
    const busy = this.holes.filter(h => h.who).length;
    if (busy < (this.left <= lv.bigAt ? lv.bigMax : lv.max[n]) && this.left > 1) {
      const free = this.holes.filter(h => !h.who);
      const h = Phaser.Utils.Array.GetRandom(free);
      if (Math.random() < lv.kid[n]) this.spawnKid(h);
      else this.spawnNian(h, Phaser.Utils.Array.GetRandom(st.kinds));
    }
    this.later(lv.gap[n] * (0.7 + Math.random() * 0.6), () => this.spawnLoop());
  }

  // 一只东西从缸里冒出来：图从缸口往上露出 rise 的高度，下半身被前景盖住
  rise(h, key, w, hgt, rise, scale = 1) {
    const sp = this.add.sprite(h.cx, h.nian_feet_y + 4, key).setOrigin(0.5, 0).setDepth(10 + h.row * 10).setScale(scale);
    const full = hgt * scale;
    const o = { v: 0 };
    const set = () => {
      const top = h.nian_feet_y - full * o.v;
      sp.y = top;
      sp.setCrop(0, 0, w, Math.min(hgt, (h.nian_feet_y + 6 - top) / scale));
    };
    set();
    return { sp, o, set, full, tw: (to, ms, cb) => this.tweens.add({ targets: o, v: to, duration: ms, ease: to > 0 ? 'Back.easeOut' : 'Quad.easeIn', onUpdate: set, onComplete: cb }) };
  }

  spawnNian(h, kind) {
    this.spawned += 1;
    const tex = this.textures.get(`ni_${kind}_peek`).getSourceImage();
    const r = this.rise(h, `ni_${kind}_peek`, tex.width, tex.height, 0);
    const who = { type: 'nian', kind, h, ...r, hits: new Set(), state: 'APPEARING' };
    h.who = who;
    if (WEAK[kind]) this.needIcons(h);
    const lv = this.lv, n = this.stage;
    r.tw(0.9 + Math.random() * 0.1, 220, () => {
      if (h.who !== who) return;
      who.state = 'ACTIVE';
      this.swap(who, 'idle');
      who.timer = this.later(kind === 'big' ? lv.bigStay : WEAK[kind] ? lv.special[n] : lv.stay[n], () => this.escape(h, who));
    });
  }
  spawnBig() {
    this.bigDone = true;
    const free = this.holes.filter(h => !h.who);
    const mid = free.find(h => h.i === 4) || Phaser.Utils.Array.GetRandom(free);
    if (!mid) return;
    this.spawnNian(mid, 'big');
    this.needIcons(mid);
  }
  // 头上的小牌子：该用哪样道具（大年兽：还差哪几样）
  needIcons(h) {
    const who = h.who;
    if (!who || !this.lv.icons) return;   // 困难：头上不提示，大年兽也一样
    if (who.icons) who.icons.forEach(i => i.destroy());
    const need = who.kind === 'big' ? TOOLS.filter(t => !who.hits.has(t)) : [WEAK[who.kind]];
    const y = h.nian_feet_y - (who.kind === 'big' ? 84 : 68), w = need.length * 24 + 4;
    const g = this.add.graphics().setDepth(2999);
    g.fillStyle(0x4A2414, 1).fillRoundedRect(h.cx - w / 2 - 1, y - 14, w + 2, 28, 5).fillTriangle(h.cx - 5, y + 13, h.cx + 5, y + 13, h.cx, y + 19);
    g.fillStyle(0xFCEBC8, 1).fillRoundedRect(h.cx - w / 2, y - 13, w, 26, 4);
    who.icons = [g, ...need.map((t, k) => this.add.image(h.cx + (k - (need.length - 1) / 2) * 24, y, 'ni_icon_' + t).setScale(0.7).setDepth(3000))];
  }

  spawnKid(h) {
    const k = Math.random() < 0.5 ? 'tigerhat' : 'lantern';
    const r = this.rise(h, 'ni_kid_' + k, 32, 48, 0, 2);
    const who = { type: 'kid', h, ...r, state: 'APPEARING' };
    h.who = who;
    r.tw(0.55, 220, () => {
      if (h.who !== who) return;
      who.state = 'ACTIVE';
      who.timer = this.later(1400, () => this.retract(h));
    });
  }

  swap(who, pose) {
    const key = `ni_${who.kind}_${pose}`;
    const img = this.textures.get(key).getSourceImage();
    who.sp.setTexture(key);
    who.w = img.width;
    who.full = img.height;
    who.set = () => {
      const top = who.h.nian_feet_y - who.full * who.o.v;
      who.sp.y = top;
      who.sp.setCrop(0, 0, who.w, Math.min(who.full, who.h.nian_feet_y + 6 - top));
    };
    who.set();
  }

  // 缩回缸里
  retract(h, quiet) {
    const who = h.who;
    if (!who) return;
    h.who = null;
    if (who.timer) who.timer.remove(false);
    if (who.icons) who.icons.forEach(i => i.destroy());
    who.state = 'DISAPPEARING';
    this.tweens.add({ targets: who.o, v: 0, duration: quiet ? 120 : 200, ease: 'Quad.easeIn', onUpdate: () => (who.set ? who.set() : null), onComplete: () => who.sp.destroy() });
  }

  escape(h, who) {
    if (h.who !== who || this.state !== 'PLAYING') return;
    this.combo = 0;
    this.setScore(this.score, 0);
    this.retract(h);
    this.loseLife();
  }

  loseLife() {
    this.lives -= 1;
    this.setLives();
    this.cameras.main.shake(140, 0.006);
    if (this.lives <= 0) this.end(false);
  }

  // ---------- 点击 ----------
  tap(x, y) {
    if (this.state !== 'PLAYING' || this.card) return;
    if (x > 570) return;   // 右边是道具栏
    sfx(this, 'sfx_click');   // 每一下都「嗒」（12/19 vv）
    // 前排先判定（前排盖在后排上面）
    const hit = [...this.holes].reverse().find(h => {
      const w = h.who;
      if (!w || w.state === 'DISAPPEARING') return false;
      const top = w.sp.y, half = (w.type === 'kid' ? 32 : w.w / 2);
      return x >= h.cx - half && x <= h.cx + half && y >= top && y <= h.nian_feet_y + 4;
    });
    if (!hit) return;
    const w = hit.who;
    if (w.type === 'kid') return this.hitKid(hit);
    this.hitNian(hit, TOOLS[this.tool]);
  }

  fx(name, x, y) {
    const s = this.add.sprite(x, y, 'ni_fx_' + name).setDepth(3500);
    s.play('ni_fx_' + name);
    s.once('animationcomplete', () => s.destroy());
  }
  float(text, x, y, color = '#FCEBC8') {
    const t = this.T({ text, x, y, size: 12, color, anchor: 'mm', bold: true, depth: 3600 });
    this.tweens.add({ targets: t, y: y - 18, alpha: 0, duration: 700, onComplete: () => t.forEach(o => o.destroy()) });
  }

  // 用错道具的提示：深色底，停一下再消失
  hint(text, x, y) {
    if (this.hintObjs) this.hintObjs.forEach(o => o.destroy());
    const t = this.T({ text, x, y, size: 12, color: '#FCEBC8', anchor: 'mm', depth: 3601 })[0];
    const g = this.add.graphics().setDepth(3600);
    g.fillStyle(0x4A2414, 0.92).fillRoundedRect(x - t.width / 2 - 8, y - 11, t.width + 16, 22, 5);
    const mine = this.hintObjs = [g, t];
    this.tweens.add({ targets: mine, alpha: 0, delay: 1300, duration: 300, onComplete: () => { mine.forEach(o => o.destroy()); if (this.hintObjs === mine) this.hintObjs = null; } });
  }

  hitKid(h) {
    const w = h.who;
    sfx(this, 'sfx_kid_cry');   // 打到小朋友：小孩哭（12/20 C，原来是打错的声音）
    this.fx('oops', h.cx, w.sp.y + 30);
    this.score = Math.max(0, this.score - 200);
    this.combo = 0;
    this.setScore(this.score, 0);
    this.float('-200', h.cx, w.sp.y, '#F06A4A');
    this.retract(h);
    this.loseLife();
  }

  hitNian(h, tool) {
    const w = h.who;
    const top = w.sp.y;
    const ok = w.kind === 'big' ? !w.hits.has(tool) : (!WEAK[w.kind] || WEAK[w.kind] === tool);
    if (!ok) {
      // 用错道具：偷笑 + 哈哈 + 打错的声音
      sfx(this, 'sfx_wrong');
      this.combo = 0;
      this.setScore(this.score, 0);
      this.fx('haha', h.cx, top + 10);
      this.hint(HINT[w.kind], h.cx, h.nian_feet_y + 16);
      this.swap(w, 'smug');
      this.later(350, () => { if (h.who === w && w.state === 'ACTIVE') this.swap(w, 'idle'); });
      return;
    }
    this.fx(tool, h.cx, top + 10);
    sfx(this, 'sfx_nian_hit');   // 打中年兽「砰」（12/20 C）
    if (w.kind === 'big') {
      w.hits.add(tool);
      if (w.hits.size < 3) this.needIcons(h);
      if (w.hits.size < 3) { this.cameras.main.shake(80, 0.003); return; }
    }
    // 吓跑了：「嗖」一溜烟
    sfx(this, 'sfx_nian_flee', { delay: 180 });
    this.chased += 1;
    this.combo += 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const mult = this.combo >= 20 ? 3 : this.combo >= 10 ? 2 : this.combo >= 5 ? 1.5 : 1;
    const pts = Math.round(POINTS[w.kind] * mult * this.lv.score);
    this.score += pts;
    this.setScore(this.score, this.combo);
    this.float('+' + pts, h.cx, top);
    if (w.timer) w.timer.remove(false);
    w.state = 'DISAPPEARING';
    this.swap(w, 'scared');
    h.who = null;
    if (w.icons) w.icons.forEach(i => i.destroy());
    this.tweens.add({ targets: w.sp, angle: { from: -6, to: 6 }, duration: 60, yoyo: true, repeat: 2 });
    this.later(260, () => this.tweens.add({ targets: w.o, v: 0, duration: 180, ease: 'Quad.easeIn', onUpdate: () => w.set(), onComplete: () => w.sp.destroy() }));
  }

  end(cleared) {
    if (this.state === 'FINISHED') return;
    this.running = false;
    const ratio = this.spawned ? this.chased / this.spawned : 0;
    let grade = ratio >= 0.9 ? 'S' : ratio >= 0.75 ? 'A' : ratio >= 0.55 ? 'B' : 'C';
    if (!cleared && (grade === 'S' || grade === 'A')) grade = 'B';
    this.later(cleared ? 300 : 700, () => this.finish('nian', { score: this.score, grade, combo: this.bestCombo, cleared }));
  }
}
