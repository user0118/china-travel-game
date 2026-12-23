import { music, sfx, FAIR_BGM } from '../audio.js';
// 小游戏大厅「New Year Fair」（B 的 hub/）：庙会街景、五块摊位木牌（12/21 加掼蛋桌）、横批、玩家和咩咩背对镜头
//   ← → 选摊位，Space / 点木牌进去；木牌上写游戏名、最高分 ★，拿到印章就盖在圆槽里
//   集齐 5 枚印章（12/21 从 4 枚改成 5 枚；已经换过新年装的老存档不收回）：咩咩转一圈换上新年装（mimi_newyear_sheet），放烟花，横批换成「新 年 好」

import { MG, GAMES, MiniScene, loadRec, saveRec, fmtTime } from './common.js';

// 12/21：五个摊位（加了掼蛋桌）。木牌宽 127，五块排满 640 宽，位置照 B 的 guandan_v1_layout.json
const STALLS = [
  { key: 'nian', name: 'Chase Away Nian', cx: 64 },
  { key: 'lantern', name: 'Lantern Riddles', cx: 191 },
  { key: 'guandan', name: 'Guandan Table', cx: 320 },
  { key: 'yingge', name: 'Yingge Beats', cx: 449 },
  { key: 'mahjong', name: 'Mahjong Match', cx: 576 }
];
const N = STALLS.length;
import { loadJournalHud, journalButton } from '../journal.js';

export class FairScene extends MiniScene {
  constructor() { super('Fair'); }

  preload() {
    MiniScene.loadCommon(this);
    loadJournalHud(this);
    ['scene_fair_bg', 'stall_sign', 'stall_sign_lit', 'icon_star', 'banner_red_150x34', 'mimi_bubble_176x42', 'mimi_excl'].forEach(n => this.img('fair_' + n, 'hub/' + n + '.png'));
    ['nian', 'lantern', 'yingge', 'mahjong', 'guandan'].forEach(k => this.img('fair_st24_' + k, `hub/stamps/stamp_${k}_24.png`));
    ['left', 'mid', 'right'].forEach(k => { if (!this.textures.exists('uf_bub_' + k)) this.load.image('uf_bub_' + k, `assets/ui_fix_1222/hub/bubble_${k}.png`); });
    if (!this.textures.exists('uf_bub_head')) this.load.image('uf_bub_head', 'assets/ui_fix_1222/hub/bubble_mimi_head.png');
    if (!this.textures.exists('fair_burst')) this.load.spritesheet('fair_burst', MG + 'hub/burst_sheet_9x128.png', { frameWidth: 128, frameHeight: 128 });
    if (!this.textures.exists('mimi')) this.load.spritesheet('mimi', 'assets/mimi/mimi_sheet.png', { frameWidth: 32, frameHeight: 48 });
    if (!this.textures.exists('mimi_newyear')) this.load.spritesheet('mimi_newyear', MG + 'mimi/mimi_newyear_sheet.png', { frameWidth: 32, frameHeight: 48 });
  }

  create(data) {
    this.setup();
    music(this, FAIR_BGM);   // 庙会背景音乐
    const H = this.L.hub;
    const rec = loadRec();
    this.add.image(0, 0, 'fair_scene_fair_bg').setOrigin(0);

    // 横批：两根绳 + 金字
    const g = this.add.graphics();
    g.fillStyle(0xB0783C, 1).fillRect(259, 0, 2, H.banner.xy[1]).fillRect(381, 0, 2, H.banner.xy[1]);
    this.add.image(H.banner.xy[0], H.banner.xy[1], 'fair_banner_red_150x34').setOrigin(0);
    this.bannerT = this.T({ ...H.banner.text, anchor: 'mm', color: H.banner.text.color });

    // 五块木牌
    this.signs = STALLS.map((s, i) => {
      const w = 127, left = s.cx - w / 2, top = H.sign_y;
      const ropes = this.add.graphics();
      [17, 108].forEach(dx => { ropes.fillStyle(0x784A28, 1).fillRect(left + dx, 0, 2, top + 4); ropes.fillStyle(0xA06838, 1).fillRect(left + dx, 0, 1, top + 4); });
      const img = this.add.image(left, top, 'fair_stall_sign').setOrigin(0);
      const st = H.sign_text;
      this.T({ ...st.name, x: left + st.name.dx, y: top + st.name.dy, text: s.name });
      this.add.image(left + st.star.dx, top + st.star.dy, 'fair_icon_star').setOrigin(0);
      const r = rec.games[s.key];
      const best = r && r.best != null ? (s.key === 'mahjong' ? fmtTime(r.best) : String(r.best)) : '—';
      this.T({ ...st.best, x: left + st.best.dx, y: top + st.best.dy, text: best });
      if (rec.stamps[s.key]) this.add.image(left + H.stamp.slot_center[0], top + H.stamp.slot_center[1], 'fair_st24_' + s.key);
      this.hit([left, top, w, 92], () => this.enter(i)).on('pointerover', () => this.select(i));
      return { ...s, img, left };
    });

    // 玩家、咩咩背对镜头（3 倍）
    const P = H.player, M = H.mimi;
    if (this.textures.exists('player')) this.add.sprite(P.top_left[0], P.top_left[1], 'player', 12).setOrigin(0).setScale(P.scale);
    this.mimi = this.add.sprite(M.top_left[0], M.top_left[1], rec.outfit ? 'mimi_newyear' : 'mimi', 16).setOrigin(0).setScale(M.scale);

    this.T({ text: '← →  choose     Space  play     J  journal', x: 320, y: 350, size: 10, color: '#FCEBC8', anchor: 'mm' });
    // 右上角：旅行手册
    const jh = journalButton(this, () => this.openJournal());
    jh.btn.setDepth(4000); jh.dot.setDepth(4001);
    this.journalHud = jh;
    this.key('J', () => this.openJournal());
    this.sel = STALLS.findIndex(s => GAMES[s.key].scene === (data && data.from));
    if (this.sel < 0) this.sel = 1;   // 默认选猜灯谜
    this.select(this.sel);
    this.key('LEFT', () => this.select((this.sel + N - 1) % N));
    this.key('RIGHT', () => this.select((this.sel + 1) % N));
    this.key('SPACE', () => this.enter(this.sel));
    this.key('ENTER', () => this.enter(this.sel));
    this.clickButton(560, 6);   // 旅行手册左边：「嗒」开关
    // 左上角退出键（12/19 vv：从结局进来的也要能出去）：回开始界面，Esc 也行
    if (data && data.fromTitle) this.registry.set('fairFromTitle', true);
    {
      const label = window.__NH_ZH ? '◀ 退出' : '◀ Exit';
      const t = this.T({ text: label, x: 22, y: 25, size: 12, color: '#4A2414', anchor: 'lm', bold: true });
      const b = t[0].getBounds();
      const r = [12, 8, Math.ceil(b.width) + 22, 34];
      const g = this.add.graphics();
      g.fillStyle(0x7A3A1C, 1).fillRoundedRect(r[0], r[1], r[2], r[3], 7);
      g.fillStyle(0xFCEBC8, 1).fillRoundedRect(r[0] + 3, r[1] + 3, r[2] - 6, r[3] - 6, 5);
      t.forEach(o => o.setDepth(1));
      this.hit(r, () => this.toTitle());
      this.key('ESC', () => this.toTitle());
    }

    // 左下角：照相亭
    {
      const t = this.T({ text: window.__NH_ZH ? '四宫格照相亭' : 'Photo Booth', x: 44, y: 333, size: 12, color: '#4A2414', anchor: 'lm', bold: true });
      const w = Math.ceil(t[0].width) + 44, g = this.add.graphics();
      g.fillStyle(0x7A3A1C, 1).fillRoundedRect(12, 318, w, 30, 7);
      g.fillStyle(0xF0C04A, 1).fillRoundedRect(15, 321, w - 6, 24, 5);
      g.fillStyle(0x4A2414, 1).fillRect(21, 328, 18, 12).fillRect(26, 325, 8, 3);
      g.fillStyle(0xFCEBC8, 1).fillRect(27, 331, 6, 6); g.fillStyle(0x4A2414, 1).fillRect(29, 333, 2, 2);
      t.forEach(o => o.setDepth(1));
      this.hit([12, 318, w, 30], () => this.openBooth());
      this.key('P', () => this.openBooth());
    }

    const n = STALLS.filter(s => rec.stamps[s.key]).length;
    if (n >= N && !rec.outfit) this.later(400, () => this.allFour());
    else this.say(n >= N || rec.outfit ? ['Happy New Year!', 'Play again any time. Baa.'] : ['Pick a stall!', 'Win stamps! Baa.']);
  }

  toTitle() {
    this.registry.set('fairFromTitle', false);
    this.cameras.main.fadeOut(300, 64, 51, 46);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Title', { mode: this.registry.get('titleMode') || 'boot' }));
  }

  // 四宫格照相亭（12/22）：盖在大厅上面，关掉就回来
  openBooth() {
    if (this.scene.isActive('PhotoBooth') || this.scene.isActive('Journal')) return;
    this.scene.pause();
    this.scene.launch('PhotoBooth', { from: 'Fair' });
  }

  openJournal() {
    if (this.scene.isActive('Journal')) return;
    if (Date.now() - (this.registry.get('journalClosedAt') || 0) < 300) return;
    this.scene.pause();
    this.scene.launch('Journal', { from: 'Fair' });
  }

  select(i) {
    this.sel = i;
    const off = this.L.hub.sign.lit_offset;
    this.signs.forEach((s, k) => {
      s.img.setTexture(k === i ? 'fair_stall_sign_lit' : 'fair_stall_sign');
      s.img.x = s.left + (k === i ? off[0] : 0);
    });
  }

  enter(i) {
    const s = this.signs[i];
    const scene = GAMES[s.key].scene;
    if (!scene) return this.say([`${s.name}:`, 'coming soon! Baa.']);
    this.cleanup();
    this.scene.start(scene);
  }

  // 咩咩的泡泡（两行小字），过一会儿自己消失
  say(lines, ms = 2600) {
    if (this.bubble) this.bubble.destroy();
    // B 12/22 ui_fix_1222：左段、右段原样，中段横向拉满，宽度照字的长度算；尾巴指着咩咩
    const c = this.add.container(0, 0).setDepth(3000);
    const ts = lines.map((l, k) => this.T({ text: l, x: 68, y: [23, 37][k], size: 12, color: '#4A2414', anchor: 'lm' })[0]);
    const w = Math.max(160, Math.ceil(68 + Math.max(...ts.map(t => t.width)) + 34));
    c.add(this.add.image(0, 0, 'uf_bub_left').setOrigin(0));
    c.add(this.add.image(64, 0, 'uf_bub_mid').setOrigin(0).setScale(w - 104, 1));
    c.add(this.add.image(w - 40, 0, 'uf_bub_right').setOrigin(0));
    c.add(this.add.image(0, 0, 'uf_bub_head').setOrigin(0));
    c.add(ts);
    c.setPosition(372, 152);
    this.bubble = c;
    if (ms) this.later(ms, () => { if (this.bubble === c) { c.destroy(); this.bubble = null; } });
  }

  // 集齐 4 枚：咩咩转身、冒「!」、转圈、换新年装、烟花、横批换字（照 hub.all4 的顺序）
  allFour() {
    const m = this.mimi;
    const A = this.L.hub.all4;
    const burst = this.add.sprite(A.burst.top_left[0], A.burst.top_left[1], 'fair_burst', 0).setOrigin(0).setVisible(false).setDepth(2000);
    const seq = [];
    seq.push([250, () => m.setFrame(0)]);
    seq.push([600, () => { this.excl = this.add.image(399, 197, 'fair_mimi_excl').setOrigin(0); }]);
    let d = 140, f = 0;
    [8, 16, 12, 0, 8, 16, 12].forEach(fr => { const k = f++; seq.push([d, () => { if (this.excl) { this.excl.destroy(); this.excl = null; } m.setFrame(fr); burst.setVisible(true).setFrame(Math.min(k, 6)); }]); d = Math.max(60, d - 14); });
    seq.push([90, () => { m.setTexture('mimi_newyear', 0); burst.setFrame(7); sfx(this, 'sfx_outfit'); }]);
    seq.push([90, () => burst.setFrame(8)]);
    seq.push([1500, () => { burst.destroy(); this.say(['New Year outfit', 'unlocked! Baa.'], 1500); }]);
    seq.push([10, () => {
      const r = loadRec(); r.outfit = true; saveRec(r);
      this.bannerT.forEach(o => o.setText('新 年 好'));
      this.fireworks();
      this.say(["Fireworks only where", "it's allowed! Baa."], 3000);
    }]);
    let t = 0;
    seq.forEach(([wait, fn]) => { this.later(t, fn); t += wait; });
  }

  fireworks() {
    sfx(this, 'sfx_firework');
    const cols = [0xFFD86A, 0xF06A4A, 0xFCEBC8, 0x9ED8FF];
    for (let i = 0; i < 7; i++) {
      this.later(i * 220, () => {
        const x = 80 + Math.random() * 480, y = 40 + Math.random() * 80, c = cols[i % 4];
        const line = this.add.rectangle(x, 200, 1, 8, c).setOrigin(0.5).setDepth(1500);
        this.tweens.add({ targets: line, y, duration: 420, onComplete: () => {
          line.destroy();
          for (let k = 0; k < 14; k++) {
            const a = k / 14 * Math.PI * 2;
            const dot = this.add.rectangle(x, y, 2, 2, c).setDepth(1500);
            this.tweens.add({ targets: dot, x: x + Math.cos(a) * 26, y: y + Math.sin(a) * 26 + 6, alpha: 0, duration: 980, onComplete: () => dot.destroy() });
          }
        } });
      });
    }
  }
}
