// 麻将接龙 Mahjong Match（玩法说明 v2 第 4 节 + B 的 mahjong/）：守岁夜阿嬷的麻将桌，配对消除，不是四人麻将
//   一样的两张、两张都「自由」就能消：上一层没有压着，同一层同一行左右至少一边是空的
//   花牌（梅兰竹菊）之间、季牌（春夏秋冬）之间任意互配
//   一定有解：开局按「成对倒推」发牌（已放的牌在同一段里要连成一段）；洗牌也用同样的方法
//   道具：Hint 2 次（−50）、Undo 2 次、Shuffle 1 次（−100）；每对 +100，10 秒内连续配对有连击加分
//   三关：灯笼 72 张、金字塔 144 张、羊头 144 张；纪录记最快时间。时间到、或没路可走又不能洗牌就结束（不算通关）
//   评级：没用 Hint / Shuffle 且用时 ≤ 一半 S；用时 ≤ 70% A；清空 B；没清空 C

import { sfx } from '../audio.js';
import { MG, MiniScene, loadRec, fmtTime } from './common.js';

const STD = [
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap(n => ['dots_' + n, 'bams_' + n, 'chars_' + n]),
  ...['east', 'south', 'west', 'north', 'red', 'green', 'white'].map(h => 'honor_' + h)
];
const FLOWERS = ['flower_plum', 'flower_orchid', 'flower_bamboo', 'flower_chrysanthemum'];
const SEASONS = ['flower_spring', 'flower_summer', 'flower_autumn', 'flower_winter'];
const LEVELS = [
  { key: 'lantern', name: 'Lantern', secs: 300 },
  { key: 'pyramid', name: 'Pyramid', secs: 480 },
  { key: 'goat', name: 'Goat Head', secs: 480 }
];
const TOOLS = ['hint', 'undo', 'shuffle'];

const group = f => (FLOWERS.includes(f) ? 'F' : SEASONS.includes(f) ? 'S' : f);

export class MahjongScene extends MiniScene {
  constructor() { super('Mahjong'); }

  preload() {
    MiniScene.loadCommon(this);
    const M = 'mahjong/';
    this.img('mj_bg', M + 'scene_mahjong_table_bg.png');
    this.img('mj_base', M + 'tile_base.png');
    [...STD, ...FLOWERS, ...SEASONS].forEach(f => this.img('mj_f_' + f, M + `faces/${f}.png`));
    TOOLS.forEach(t => this.img('mj_tool_' + t, M + `tool_${t}.png`));
    [1, 2, 3].forEach(i => this.img('mg_howto_mahjong' + (i - 1), M + `howto_mahjong_step${i}.png`));
    if (!this.textures.exists('mj_pop')) this.load.spritesheet('mj_pop', MG + M + 'fx_match_pop_sheet.png', { frameWidth: 64, frameHeight: 64 });
  }

  create(data) {
    this.setup();
    this.M = this.L.mahjong;
    this.add.image(0, 0, 'mj_bg').setOrigin(0);
    if (!this.anims.exists('mj_pop')) this.anims.create({ key: 'mj_pop', frameRate: 16, frames: this.anims.generateFrameNumbers('mj_pop') });
    this.scoreHud();
    this.pauseButton();
    this.drawHud();
    this.score = 0; this.combo = 0; this.bestCombo = 0;
    this.uses = { hint: 2, undo: 2, shuffle: 1 };
    this.used = { hint: 0, shuffle: 0 };
    this.history = [];
    this.sel = null;
    this.setUses();
    if (data && data.level != null) return this.startLevel(data.level);
    const pick = () => this.chooseLevel();
    if (loadRec().tutorial.mahjong) pick();
    else this.howto('mahjong', this.M.howto, pick);
  }

  drawHud() {
    const H = this.L.nian.hud;
    const sp = H.stage_plate, tp = H.timer_plate;
    this.add.image(sp.xy[0], sp.xy[1], 'mg_stage_plate_30').setOrigin(0).setDepth(4000);
    this.stageT = this.T({ ...sp.text, x: sp.xy[0] + sp.text.dx, y: sp.xy[1] + sp.text.dy, anchor: 'mm', text: '' }).map(o => o.setDepth(4001));
    this.add.image(tp.xy[0], tp.xy[1], 'mg_timer_plate').setOrigin(0).setDepth(4000);
    this.timeT = this.T({ ...tp.text, x: tp.xy[0] + tp.text.dx, y: tp.xy[1] + tp.text.dy, anchor: 'mm', text: '' }).map(o => o.setDepth(4001));
    const S = this.M.hud.tool_slots, ic = H.tool_slots.icon_center, kl = H.tool_slots.key_label;
    this.toolLabels = S.xy.map(([x, y], i) => {
      this.add.image(x, y, 'mg_tool_slot').setOrigin(0).setDepth(4000);
      this.add.image(x + ic.dx, y + ic.dy, 'mj_tool_' + TOOLS[i]).setDepth(4001);
      this.hit([x, y, 50, 54], () => this.tool(TOOLS[i])).setDepth(4002);
      return this.T({ ...kl, x: x + kl.dx, y: y + kl.dy, anchor: 'mm', text: '' }).map(o => o.setDepth(4001));
    });
    this.key('ONE', () => this.tool('hint')); this.key('H', () => this.tool('hint'));
    this.key('TWO', () => this.tool('undo')); this.key('Z', () => this.tool('undo')); this.key('U', () => this.tool('undo'));
    this.key('THREE', () => this.tool('shuffle')); this.key('S', () => this.tool('shuffle'));
  }
  setUses() {
    const names = { hint: 'Hint', undo: 'Undo', shuffle: 'Mix' };
    TOOLS.forEach((t, i) => this.toolLabels[i].forEach(o => o.setText('x' + this.uses[t]).setAlpha(this.uses[t] ? 1 : 0.45)));
  }

  // ---------- 选关 ----------
  chooseLevel() {
    const c = this.openCard(null);
    const g = this.add.graphics();
    g.fillStyle(0x5A1A12, 1).fillRoundedRect(150, 60, 340, 240, 8);
    g.fillStyle(0xFCEBC8, 1).fillRoundedRect(153, 63, 334, 234, 6);
    g.lineStyle(1, 0xC8963C, 1).strokeRoundedRect(159, 69, 322, 222, 4);
    c.add(g);
    this.T({ text: 'Choose a table', x: 320, y: 88, size: 16, color: '#5A1A12', anchor: 'mm', bold: true }).forEach(o => c.add(o));
    const info = ['72 tiles', '144 tiles', '144 tiles, Year of the Goat'];
    this.lvSel = 0;
    this.lvRows = LEVELS.map((lv, i) => {
      const y = 126 + i * 50;
      const bg = this.add.graphics();
      c.add(bg);
      this.T({ text: lv.name, x: 182, y: y - 6, size: 12, color: '#4A2414', anchor: 'lm', bold: true }).forEach(o => c.add(o));
      this.T({ text: `${info[i]}  ${fmtTime(lv.secs)}`, x: 182, y: y + 9, size: 10, color: '#7A4224', anchor: 'lm' }).forEach(o => c.add(o));
      this.hit([168, y - 20, 304, 42], () => { if (this.lvSel === i) this.go(i); else this.selLv(i); }, c).on('pointerover', () => this.selLv(i));
      return { bg, y };
    });
    this.T({ text: '↑ ↓ choose   Space play   Esc back', x: 320, y: 280, size: 10, color: '#7A4224', anchor: 'mm' }).forEach(o => c.add(o));
    this.selLv(0);
    this.cardKey('UP', () => this.selLv((this.lvSel + 2) % 3));
    this.cardKey('DOWN', () => this.selLv((this.lvSel + 1) % 3));
    this.cardKey('SPACE', () => this.go(this.lvSel));
    this.cardKey('ENTER', () => this.go(this.lvSel));
    this.cardKey('ESC', () => this.toFair());
  }
  selLv(i) {
    this.lvSel = i;
    this.lvRows.forEach((r, k) => {
      r.bg.clear();
      r.bg.fillStyle(k === i ? 0xF6C85A : 0xF3DDB0, 1).fillRoundedRect(168, r.y - 20, 304, 42, 6);
      if (k === i) r.bg.lineStyle(2, 0xA0461F, 1).strokeRoundedRect(168, r.y - 20, 304, 42, 6);
    });
  }
  go(i) { this.closeCard(); this.startLevel(i); }

  // ---------- 开局 ----------
  startLevel(i) {
    this.level = i;
    const lv = LEVELS[i];
    this.stageT.forEach(o => o.setText(lv.name));
    const lay = this.M.layouts[lv.key];
    this.tiles = lay.tiles.map((t, k) => ({ ...t, k, alive: true, face: null, img: null }));
    this.link();
    this.deal(this.tiles, this.facesFor(lv.key));
    this.tiles.forEach(t => this.drawTile(t));
    this.left = lv.secs;
    this.total = lv.secs;
    this.setClock();
    this.lastMatch = -99;
    this.input.on('gameobjectdown', (p, o) => { if (o.tile) this.click(o.tile); });
    this.state = 'PLAYING';
    this.tick = this.time.addEvent({ delay: 1000, loop: true, callback: () => {
      if (this.state !== 'PLAYING') return;
      this.left -= 1;
      this.setClock();
      if (this.left <= 0) this.end(false, "Time's up!");
    } });
    this.timers.push(this.tick);
  }
  setClock() { this.timeT.forEach(o => o.setText(fmtTime(Math.max(0, this.left)))); }

  // 每张牌的邻居：压在上面的、同一行左右紧挨的、压在下面的
  link() {
    const T = this.tiles;
    T.forEach(a => {
      a.above = T.filter(b => b.layer > a.layer && Math.abs(b.col - a.col) < 1 && Math.abs(b.row - a.row) < 1);
      a.below = T.filter(b => b.layer < a.layer && Math.abs(b.col - a.col) < 1 && Math.abs(b.row - a.row) < 1);
      const same = T.filter(b => b !== a && b.layer === a.layer && Math.abs(b.row - a.row) < 1);
      a.left = same.filter(b => a.col - b.col >= 0.5 && a.col - b.col <= 1.01);
      a.right = same.filter(b => b.col - a.col >= 0.5 && b.col - a.col <= 1.01);
    });
  }

  facesFor(key) {
    // 一对一对给：普通牌每种 4 张 = 2 对；花、季各 4 张 = 2 对
    const pairs = [];
    if (key === 'lantern') {
      Phaser.Utils.Array.Shuffle([...STD]).slice(0, 18).forEach(f => pairs.push([f, f], [f, f]));
    } else {
      STD.forEach(f => pairs.push([f, f], [f, f]));
      pairs.push([FLOWERS[0], FLOWERS[1]], [FLOWERS[2], FLOWERS[3]], [SEASONS[0], SEASONS[1]], [SEASONS[2], SEASONS[3]]);
    }
    return pairs;
  }

  // 成对倒推：从空桌开始，每次挑两个「现在能放」的位置放一对。能放 = 下面的牌都放好了，
  //   而且放下去后同一段里已放的牌还是连成一段（所以它左右至少一边是空的）。照放的倒序拿，一定能清空
  deal(tiles, pairs, tries = 200) {
    const inSet = new Set(tiles);
    const segOf = new Map(tiles.map(t => [t, this.segment(t, inSet)]));
    for (let attempt = 0; attempt < tries; attempt++) {
      const placed = new Set();
      const canPlace = t => {
        if (placed.has(t)) return false;
        if (t.below.some(b => inSet.has(b) && !placed.has(b))) return false;
        const l = t.left.some(b => placed.has(b)), r = t.right.some(b => placed.has(b));
        if (l && r) return false;
        if (!l && !r) {
          // 这一段里已经有放好的牌，就只能接在两头
          if (segOf.get(t).some(b => placed.has(b))) return false;
        }
        return true;
      };
      const order = Phaser.Utils.Array.Shuffle([...pairs]);
      let ok = true;
      const assign = [];
      for (const [f1, f2] of order) {
        const c1 = tiles.filter(canPlace);
        if (!c1.length) { ok = false; break; }
        const a = Phaser.Utils.Array.GetRandom(c1);
        placed.add(a);
        // 同一对的第二张：不能压在第一张上，也不能把第一张两边都堵住（不然拿的时候两张不会同时自由）
        const c2 = tiles.filter(t => canPlace(t) && !a.above.includes(t) && !((a.left.includes(t) && a.right.some(x => placed.has(x))) || (a.right.includes(t) && a.left.some(x => placed.has(x)))));
        if (!c2.length) { ok = false; break; }
        const b = Phaser.Utils.Array.GetRandom(c2);
        placed.add(b);
        assign.push([a, f1], [b, f2]);
      }
      if (ok && placed.size === tiles.length) { assign.forEach(([t, f]) => { t.face = f; }); this.dealOrder = assign.map(x => x[0]); return true; }
    }
    return false;
  }
  // 同一层同一行里，左右一张接一张连起来的那一段
  segment(t, tiles) {
    const seen = new Set([t]);
    const stack = [t];
    while (stack.length) {
      const a = stack.pop();
      [...a.left, ...a.right].forEach(b => { if (tiles.has(b) && !seen.has(b)) { seen.add(b); stack.push(b); } });
    }
    return [...seen];
  }

  free(t) {
    if (!t.alive) return false;
    if (t.above.some(b => b.alive)) return false;
    return !t.left.some(b => b.alive) || !t.right.some(b => b.alive);
  }

  // ---------- 画牌 ----------
  drawTile(t) {
    const d = t.layer * 1000 + t.row * 30 + t.col;
    t.base = this.add.image(t.x, t.y, 'mj_base').setOrigin(0).setDepth(d).setInteractive({ useHandCursor: true });
    t.base.tile = t;
    t.img = this.add.image(t.x, t.y, 'mj_f_' + t.face).setOrigin(0).setDepth(d + 0.1);
  }
  paint(t, mode) {
    const c = mode === 'sel' ? 0xFFD65A : mode === 'hint' ? 0x8CDCFF : null;
    [t.base, t.img].forEach(o => { if (!o) return; if (c) o.setTint(c); else o.clearTint(); });
  }

  // ---------- 点牌 ----------
  click(t) {
    if (this.state !== 'PLAYING' || this.card || !t.alive) return;
    if (!this.free(t)) { this.tweens.add({ targets: [t.base, t.img], x: '+=1', duration: 40, yoyo: true, repeat: 1 }); return; }
    this.clearHint();
    if (!this.sel) { this.sel = t; this.paint(t, 'sel'); return; }
    if (this.sel === t) { this.paint(t, null); this.sel = null; return; }
    const a = this.sel;
    if (group(a.face) === group(t.face)) {
      this.sel = null;
      this.match(a, t);
    } else {
      sfx(this, 'sfx_mj_wrong');
      this.paint(a, null);
      this.sel = t;
      this.paint(t, 'sel');
    }
  }

  match(a, b, fromHistory) {
    sfx(this, 'sfx_mj_match');
    a.alive = false; b.alive = false;
    this.history.push([a, b]);
    const now = this.total - this.left;
    this.combo = now - this.lastMatch <= 10 ? this.combo + 1 : 1;
    this.lastMatch = now;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.score += 100 + (this.combo >= 2 ? (this.combo - 1) * 20 : 0);
    this.setScore(this.score, this.combo);
    const mx = (a.x + b.x) / 2 + 12, my = (a.y + b.y) / 2 + 15;
    [a, b].forEach(t => {
      this.paint(t, 'sel');
      t.base.disableInteractive();
      this.tweens.add({ targets: [t.base, t.img], x: mx - 12, y: my - 15, duration: 180, ease: 'Quad.easeIn', onComplete: () => { t.base.setVisible(false); t.img.setVisible(false); } });
    });
    this.later(180, () => { const p = this.add.sprite(mx, my, 'mj_pop').setDepth(9000); p.play('mj_pop'); p.once('animationcomplete', () => p.destroy()); });
    this.later(220, () => this.check());
  }

  check() {
    if (this.state !== 'PLAYING') return;
    if (this.tiles.every(t => !t.alive)) return this.end(true);
    if (!this.findPair()) {
      // 剩下的牌叠在一起、怎么洗都解不开（例：最后两张同一张上下叠着）：自动散开平铺，不扣分、不用洗牌次数（12/17 vv 测出来的）
      const alive = this.tiles.filter(t => t.alive);
      if (!this.canRedeal(alive)) {
        this.say('Stuck! Spreading the tiles out.');
        this.spread(alive);
        return;
      }
      if (this.uses.shuffle > 0) this.say('No moves left! Press Mix (3) to shuffle.');
      else if (this.uses.undo > 0) this.say('No moves left! Try Undo (2).');
      else this.end(false, 'No moves left!');
    }
  }
  findPair() {
    const free = this.tiles.filter(t => this.free(t));
    for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) if (group(free[i].face) === group(free[j].face)) return [free[i], free[j]];
    return null;
  }

  say(text) {
    if (this.msg) this.msg.forEach(o => o.destroy());
    this.msg = this.T({ text, x: 290, y: 340, size: 12, color: '#FCEBC8', anchor: 'mm', bold: true, depth: 4500 });
    const m = this.msg;
    this.later(2600, () => { if (this.msg === m) { m.forEach(o => o.destroy()); this.msg = null; } });
  }

  // ---------- 道具 ----------
  tool(name) {
    if (this.state !== 'PLAYING' || this.card || !this.tiles || this.uses[name] <= 0) return;
    if (name === 'hint') {
      const p = this.findPair();
      if (!p) return this.say('No pairs! Try Mix.');
      this.uses.hint -= 1; this.used.hint += 1;
      this.score = Math.max(0, this.score - 50);
      this.clearHint();
      if (this.sel) { this.paint(this.sel, null); this.sel = null; }
      this.hinted = p;
      p.forEach(t => this.paint(t, 'hint'));
      this.hintTw = this.tweens.add({ targets: p.flatMap(t => [t.base, t.img]), alpha: 0.55, duration: 260, yoyo: true, repeat: 5, onComplete: () => this.clearHint() });
    } else if (name === 'undo') {
      const last = this.history.pop();
      if (!last) return this.say('Nothing to undo.');
      this.uses.undo -= 1;
      last.forEach(t => {
        t.alive = true;
        t.base.setPosition(t.x, t.y).setVisible(true).setInteractive({ useHandCursor: true });
        t.img.setPosition(t.x, t.y).setVisible(true);
        this.paint(t, null);
      });
      this.score = Math.max(0, this.score - 100);
      this.combo = 0;
    } else if (name === 'shuffle') {
      this.uses.shuffle -= 1; this.used.shuffle += 1;
      this.score = Math.max(0, this.score - 100);
      if (this.sel) { this.paint(this.sel, null); this.sel = null; }
      this.clearHint();
      const alive = this.tiles.filter(t => t.alive);
      // 剩下的牌面先配成对，再用成对倒推重新发（一定还有解）
      const faces = alive.map(t => t.face);
      const pairs = [];
      const byG = {};
      faces.forEach(f => { (byG[group(f)] = byG[group(f)] || []).push(f); });
      Object.values(byG).forEach(list => { for (let i = 0; i + 1 < list.length; i += 2) pairs.push([list[i], list[i + 1]]); });
      // 原地发不出（叠着的牌解不开）就先散开再发
      if (this.deal(alive, pairs)) alive.forEach(t => t.img.setTexture('mj_f_' + t.face));
      else this.spread(alive);
      this.cameras.main.shake(120, 0.003);
      this.history = [];   // 洗牌后不能再撤回之前的
    }
    this.setScore(this.score, this.combo);
    this.setUses();
  }
  // 剩下的牌原地重发有没有解（试发一次，不改牌面）
  canRedeal(alive) {
    const keep = alive.map(t => t.face), order = this.dealOrder;
    const pairs = this.pairsOf(alive);
    const ok = this.deal(alive, pairs, 40);
    alive.forEach((t, i) => { t.face = keep[i]; });
    this.dealOrder = order;
    return ok;
  }
  pairsOf(alive) {
    const pairs = [], byG = {};
    alive.forEach(t => { (byG[group(t.face)] = byG[group(t.face)] || []).push(t.face); });
    Object.values(byG).forEach(list => { for (let i = 0; i + 1 < list.length; i += 2) pairs.push([list[i], list[i + 1]]); });
    return pairs;
  }
  // 散开：剩下的牌全放到最底层，一张一张隔开排在桌子中间（左右都空，张张能点），再重新配牌面
  spread(alive) {
    const n = alive.length, per = Math.min(10, Math.max(2, Math.ceil(Math.sqrt(n * 2))));
    const rows = Math.ceil(n / per), SX = 34, SY = 40;
    alive.forEach((t, i) => {
      const r = Math.floor(i / per), inRow = Math.min(per, n - r * per), c = i - r * per;
      t.layer = 0; t.col = 1000 + c * 2; t.row = 1000 + r * 3;   // 远离原来的坐标，跟已经拿掉的牌不会互相压
      t.x = Math.round(275 - (inRow * SX) / 2 + c * SX + (SX - 25) / 2);
      t.y = Math.round(185 - (rows * SY) / 2 + r * SY);
    });
    this.link();
    this.deal(alive, this.pairsOf(alive));
    alive.forEach(t => {
      const d = t.row * 30 + t.col;
      t.base.setDepth(d); t.img.setDepth(d + 0.1).setTexture('mj_f_' + t.face);
      this.paint(t, null);
      this.tweens.add({ targets: [t.base, t.img], x: t.x, y: t.y, duration: 420, ease: 'Back.easeOut' });
    });
    this.history = [];
  }
  clearHint() {
    if (this.hintTw) { this.hintTw.stop(); this.hintTw = null; }
    if (this.hinted) { this.hinted.forEach(t => { if (t.alive) { this.paint(t, null); t.base.setAlpha(1); t.img.setAlpha(1); } }); this.hinted = null; }
  }

  end(cleared, why) {
    if (this.state !== 'PLAYING') return;
    this.state = 'ENDING';
    const spent = this.total - Math.max(0, this.left);
    if (cleared) this.score += Math.max(0, this.left) * 5;
    const r = spent / this.total;
    let grade = !cleared ? 'C' : (r <= 0.5 && !this.used.hint && !this.used.shuffle) ? 'S' : r <= 0.7 ? 'A' : 'B';
    if (why) this.say(why);
    this.time.delayedCall(cleared ? 700 : 1400, () => {
      this.state = 'PLAYING';
      // 结算卡上写用时（纪录记最快时间）；没清空的话「最快」不更新，所以用很大的数
      this.finish('mahjong', { score: cleared ? spent : 99 * 60 + 59, grade, combo: this.bestCombo, cleared });
    });
  }
}
