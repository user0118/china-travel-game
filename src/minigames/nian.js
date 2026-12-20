// 驱赶年兽 Chase Away Nian（玩法说明 v2 第 1 节 + B 的 nian/：俯视角 9 口缸，打地鼠）
//   先选道具（1 / 2 / 3 或点右边的格子），再点冒出来的年兽
//   小年兽：什么道具都怕，100；怕光年兽：只怕灯笼，200；怕吵年兽：只怕锣，200（第 2 关起）
//   大年兽：每关最后出来，三种道具各用一次才吓得跑，500
//   用错道具：年兽偷笑，连击断；点到邻居小孩：−200、连击断、少一条命；年兽溜掉：少一条命。共 3 条命
//   连击倍数：5 连 ×1.5，10 连 ×2，20 连 ×3
//   三关：小年、除夕、元宵（时长、同时最多几只、停留时间越来越紧）
//   评级：吓跑的年兽占全部出现的比例 ≥90% S，≥75% A，≥55% B；三条命用完最多 B

import { MiniScene, loadRec } from './common.js';
import { sfx } from '../audio.js';

const TOOLS = ['couplet', 'lantern', 'gong'];
const STAGES = [
  { name: 'Little New Year', secs: 30, max: 2, stay: 1600, gap: 900, kinds: ['small'], kid: 0.12 },
  { name: "New Year's Eve", secs: 35, max: 3, stay: 1250, gap: 700, kinds: ['small', 'light', 'noise'], kid: 0.14 },
  { name: 'Lantern Festival', secs: 35, max: 4, stay: 950, gap: 520, kinds: ['small', 'light', 'noise', 'light', 'noise'], kid: 0.16 }
];
const POINTS = { small: 100, light: 200, noise: 200, big: 500 };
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
    this.spawned = 0; this.chased = 0; this.lives = 3; this.stage = -1; this.tool = 0;
    this.holes = this.N.holes.map((h, i) => ({ ...h, i, row: this.N.hole_rows.findIndex(r => r.includes(i)), who: null }));
    this.input.on('pointerdown', p => this.tap(p.worldX, p.worldY));
    const start = () => { this.state = 'PLAYING'; this.nextStage(); };
    if (loadRec().tutorial.nian) start();
    else this.howto('nian', this.N.howto, start);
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
    this.running = false;
    this.later(1300, () => {
      banner.forEach(o => o.destroy()); sh.destroy();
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
    // 最后 6 秒：大年兽出来
    if (this.left === 6 && !this.bigDone) this.spawnBig();
    if (this.left <= 0) {
      this.tick.remove(false);
      this.running = false;
      // 等场上的都退场再进下一关
      this.later(1400, () => { this.holes.forEach(h => this.retract(h, true)); this.later(500, () => this.nextStage()); });
    }
  }

  spawnLoop() {
    if (!this.running || this.state === 'FINISHED') return;
    const st = STAGES[this.stage];
    const busy = this.holes.filter(h => h.who).length;
    if (busy < st.max && this.left > 1) {
      const free = this.holes.filter(h => !h.who);
      const h = Phaser.Utils.Array.GetRandom(free);
      if (Math.random() < st.kid) this.spawnKid(h);
      else this.spawnNian(h, Phaser.Utils.Array.GetRandom(st.kinds));
    }
    this.later(st.gap * (0.7 + Math.random() * 0.6), () => this.spawnLoop());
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
    const st = STAGES[this.stage];
    r.tw(0.9 + Math.random() * 0.1, 220, () => {
      if (h.who !== who) return;
      who.state = 'ACTIVE';
      this.swap(who, 'idle');
      who.timer = this.later(kind === 'big' ? 4200 : st.stay, () => this.escape(h, who));
    });
  }
  spawnBig() {
    this.bigDone = true;
    const free = this.holes.filter(h => !h.who);
    const mid = free.find(h => h.i === 4) || Phaser.Utils.Array.GetRandom(free);
    if (!mid) return;
    this.spawnNian(mid, 'big');
    this.bigIcons(mid);
  }
  // 大年兽头上：还差哪几样道具
  bigIcons(h) {
    const who = h.who;
    if (!who) return;
    if (who.icons) who.icons.forEach(i => i.destroy());
    const need = TOOLS.filter(t => !who.hits.has(t));
    who.icons = need.map((t, k) => this.add.image(h.cx + (k - (need.length - 1) / 2) * 18, h.nian_feet_y - 76, 'ni_icon_' + t).setScale(0.55).setDepth(3000));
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
      this.swap(w, 'smug');
      this.later(350, () => { if (h.who === w && w.state === 'ACTIVE') this.swap(w, 'idle'); });
      return;
    }
    this.fx(tool, h.cx, top + 10);
    sfx(this, 'sfx_nian_hit');   // 打中年兽「砰」（12/20 C）
    if (w.kind === 'big') {
      w.hits.add(tool);
      this.bigIcons(h);
      if (w.hits.size < 3) { this.cameras.main.shake(80, 0.003); return; }
    }
    // 吓跑了：「嗖」一溜烟
    sfx(this, 'sfx_nian_flee', { delay: 180 });
    this.chased += 1;
    this.combo += 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const mult = this.combo >= 20 ? 3 : this.combo >= 10 ? 2 : this.combo >= 5 ? 1.5 : 1;
    const pts = Math.round(POINTS[w.kind] * mult);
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
