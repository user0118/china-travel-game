// 初一团聚（12/22 vv）：看完英歌舞，旅途中帮过的 G20 旅伴都来了
//   { "reunion": true }：一个一个用自己的语言说新年好 → 每人带来一个点子（对应一个合作议题）→ 玩家选最多 3 个
//   → 「春节连接世界」计划：大合照 + 选中的点子，可以存成图片 → 接着进结局
//   只有帮过的人会来；一个都没帮过：咩咩说一句就继续。议题和台词在 data/g20.json 的 reunion
//   计划是游戏里虚构的，画面上写明不是 G20 官方活动
import { logEvent } from './playlog.js';
import { sfx } from './audio.js';

const ZH = () => !!window.__NH_ZH;
const L = v => (v ? (ZH() ? v.zh || v.en : v.en) : '');
export const REUNION_CODES = ['jp', 'us', 'gb', 'de', 'in', 'mx', 'id', 'br'];

export function preloadReunion(scene) {
  const im = (k, f) => { if (!scene.textures.exists(k)) scene.load.image(k, f); };
  im('re_bg', 'assets/chaoshan_v1.2/scenes/scene_ep1_street_bg.png');
  REUNION_CODES.forEach(c => {
    if (!scene.textures.exists('re_' + c)) scene.load.spritesheet('re_' + c, `assets/npc/g20/npc_g20_${c}.png`, { frameWidth: 32, frameHeight: 48 });
    im('re_h_' + c, `assets/minigames_v2.2/guandan/heads/head_g20_${c}.png`);
  });
}

export const ReunionMixin = {
  showReunion() {
    const D = (this.W.g20 && this.W.g20.reunion) || null;
    if (!D) return this.next();
    const met = REUNION_CODES.filter(c => this.S.flags['g20-' + c]);
    this.clearUI();
    this.mode = 'screen';
    if (this.hud) this.hud.setVisible(false);
    if (this.mimi) this.mimi.setVisible(false);
    const say = (lines, done) => { const q = lines.slice(); const go = () => (q.length ? this.say2(q.shift(), go) : done()); go(); };
    if (!met.length) return say(D.none, () => this.next());
    logEvent('reunion', { detail: met.join(' ') });
    say(D.call, () => {
      this.reunionStage(met);
      sfx(this, 'sfx_firecracker');
      this.reunionGreet(met, D, () => say(met.length > 1 ? D.ask : D.ask_one, () => this.reunionIdeas(met, D)));
    });
  },

  // 街上的背景 + 两排人；返回每个人的图，合照也用它
  reunionStage(met) {
    this.clearUI();
    this.mode = 'anim2';
    if (this.hud) this.hud.setVisible(false);   // 语言按钮、手册按钮会挡住标题
    if (this.mimi) this.mimi.setVisible(false);
    this.ui.add(this.add.image(0, 0, 're_bg').setOrigin(0));
    const back = met.length > 4 ? met.slice(0, Math.floor(met.length / 2)) : [], front = met.filter(c => !back.includes(c));
    const half = Math.ceil(front.length / 2), row = [...front.slice(0, half), 'me', 'mimi', ...front.slice(half)];
    const at = this.reunionAt = {};
    const put = (who, x, feet) => {
      const sh = this.add.ellipse(x, feet - 2, 50, 10, 0x1E0E0A, 0.32);
      const key = who === 'me' ? 'player' : who === 'mimi' ? 'mimi' : 're_' + who;
      const s = this.add.image(x, feet, key, 0).setOrigin(0.5, 1).setScale(2);
      this.ui.add([sh, s]);
      at[who] = { x, feet, s };
    };
    back.forEach((c, i) => put(c, 320 + (i - (back.length - 1) / 2) * 104, 236));
    const step = Math.min(92, 560 / row.length);
    row.forEach((c, i) => put(c, 320 + (i - (row.length - 1) / 2) * step, 288));
  },

  hop(who, h = 12) {
    const a = this.reunionAt[who];
    if (a) this.tweens.add({ targets: a.s, y: a.feet - h, duration: 130, yoyo: true, ease: 'Quad.easeOut' });
  },

  // 一个一个说新年好；点一下快进
  reunionGreet(met, D, done) {
    let i = -1, bub = null, timer = null, over = false;
    const one = () => {
      if (timer) timer.remove(false);
      if (bub) bub.destroy();
      if (++i >= met.length) { if (over) return; over = true; z.destroy(); this.primary = null; return done(); }
      const c = met[i], a = this.reunionAt[c];
      this.hop(c);
      sfx(this, 'sfx_card_flip');
      const n = this.W.npcs['g20-' + c] || {};
      const t = [this.t2({ text: D.greet[c], x: 0, y: 0, size: 12, color: '#4A2414', anchor: 'mm', bold: true }), this.t2({ text: L(n.name), x: 0, y: -15, size: 10, color: '#A0461F', anchor: 'mm' })].flat();
      const w = Math.max(70, Math.ceil(t[0].width) + 20), x = Phaser.Math.Clamp(a.x, w / 2 + 6, 634 - w / 2), y = a.feet - 118;
      const g = this.add.graphics();
      g.fillStyle(0x7A3A1C, 1).fillRoundedRect(-w / 2 - 2, -25, w + 4, 38, 8).fillTriangle(a.x - x - 7, 12, a.x - x + 7, 12, a.x - x, 22);
      g.fillStyle(0xFCEBC8, 1).fillRoundedRect(-w / 2, -23, w, 34, 7).fillTriangle(a.x - x - 5, 10, a.x - x + 5, 10, a.x - x, 18);
      bub = this.add.container(x, y, [g, ...t]);
      this.ui.add(bub);
      timer = this.time.delayedCall(1500, one);
    };
    const z = this.add.rectangle(0, 0, 640, 360, 0, 0).setOrigin(0).setInteractive();
    z.on('pointerdown', (p, x, y, ev) => { if (ev) ev.stopPropagation(); one(); });
    this.ui.add(z);
    this.primary = one;
    this.mode = 'screen';
    one();
  },

  // 点子板：每位旅伴一张，选最多 3 张
  reunionIdeas(met, D) {
    const max = Math.min(3, met.length), picked = [];
    const draw = () => {
      this.reunionStage(met);
      this.mode = 'screen';
      const add = o => { this.ui.add(o); return o; };
      const T = (text, x, y, size, color, anchor = 'mm', bold = false) => add(this.t2({ text, x, y, size, color, anchor, bold }));
      add(this.add.rectangle(0, 0, 640, 360, 0x180E0A, 0.62).setOrigin(0).setInteractive());
      const g = add(this.add.graphics());
      g.fillStyle(0x5A1A12, 1).fillRoundedRect(24, 10, 592, 340, 10).fillStyle(0xFCEBC8, 1).fillRoundedRect(28, 14, 584, 332, 8).lineStyle(1, 0xC8963C, 1).strokeRoundedRect(34, 20, 572, 320, 6);
      T(L(D.board), 320, 36, 16, '#5A1A12', 'mm', true);
      T(ZH() ? `选 ${max} 个点子，放进你们的计划（${picked.length} / ${max}）` : `Pick ${max} idea${max > 1 ? 's' : ''} for your plan (${picked.length} / ${max})`, 320, 54, 10, '#7A4224');
      const rows = Math.ceil(met.length / 2), H = 58, y0 = 66 + (4 - rows) * 15;
      met.forEach((c, i) => {
        const x = 42 + (i % 2) * 282, y = y0 + Math.floor(i / 2) * (H + 4), on = picked.includes(c), I = D.ideas[c];
        g.fillStyle(on ? 0xF7D58A : 0xF4E0BE, 1).fillRoundedRect(x, y, 274, H, 6).lineStyle(2, on ? 0xB8322A : 0xD9B988, 1).strokeRoundedRect(x, y, 274, H, 6);
        add(this.add.image(x + 6, y + 9, 're_h_' + c).setOrigin(0));
        const n = this.W.npcs['g20-' + c] || {};
        T(L(n.name), x + 54, y + 13, 10, '#7A4224', 'lm');
        const tp = T(L(I.topic), x + 262, y + 13, 10, '#3A5E38', 'rm', true); void tp;
        L(I).split('\n').forEach((ln, k) => T(ln, x + 54, y + 30 + k * 14, 10, '#4A2414', 'lm'));
        if (on) { g.fillStyle(0xB8322A, 1).fillCircle(x + 262, y + 44, 8); T(String(picked.indexOf(c) + 1), x + 262, y + 44, 10, '#FCEBC8', 'mm', true); }
        this.hot([x, y, 274, H], () => { if (on) picked.splice(picked.indexOf(c), 1); else if (picked.length < max) picked.push(c); draw(); }, 0);
      });
      const ok = picked.length === max;
      g.fillStyle(ok ? 0x7A2A1C : 0xA89A84, 1).fillRoundedRect(240, 316, 160, 24, 7).fillStyle(ok ? 0xB8322A : 0xBFB09A, 1).fillRoundedRect(240, 316, 160, 21, 7);
      T(ZH() ? '就这么办！' : "Let's do it!", 320, 327, 12, '#FCEBC8', 'mm', true);
      const go = () => { if (!ok) return this.shake(this.ui.list.filter(o => o.type === 'Text').slice(-2), 2); this.S.plan = picked.slice(); logEvent('plan', { detail: picked.join(' ') }); this.reunionPoster(met, D); };
      this.primary2([240, 316, 160, 22], go);
      this.needButton = () => {};
    };
    draw();
  },

  // 计划海报：大合照 + 选中的点子
  reunionPoster(met, D) {
    this.reunionStage(met);
    this.mode = 'screen';
    const add = o => { this.ui.add(o); return o; };
    const T = (text, x, y, size, color, anchor = 'mm', bold = false) => add(this.t2({ text, x, y, size, color, anchor, bold }));
    // 合照往上挪一点，底下放点子
    Object.values(this.reunionAt).forEach(a => { a.s.y -= 38; });
    this.ui.list.filter(o => o.type === 'Ellipse').forEach(o => { o.y -= 38; });
    const g = add(this.add.graphics());
    g.fillStyle(0x7A1E14, 1).fillRect(0, 0, 640, 50).fillStyle(0xC23A2E, 1).fillRect(0, 0, 640, 46).fillStyle(0xF0C04A, 1).fillRect(0, 46, 640, 2);
    T('春节连接世界', 320, 16, 16, '#FCE9B0', 'mm', true);
    T('Spring Festival Connects the World', 320, 34, 12, '#FCEBC8', 'mm', true);
    const COL = ['#F0C04A', '#E8483C', '#FCEBC8', '#7FC8A9'];
    for (let i = 0; i < 60; i++) { const c = add(this.add.rectangle((i * 97) % 640, 54 + (i * 41) % 90, 3, 5, parseInt(COL[i % 4].slice(1), 16)).setAngle(i * 31)); this.tweens.add({ targets: c, y: c.y + 14, angle: c.angle + 90, duration: 1400 + (i % 5) * 200, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); }
    g.fillStyle(0x7A3A1C, 1).fillRect(0, 254, 640, 106).fillStyle(0xFCEBC8, 1).fillRect(0, 257, 640, 103);
    const P = this.S.plan, n = P.length, w = Math.min(204, 612 / n);
    P.forEach((c, i) => {
      const cx = 320 + (i - (n - 1) / 2) * (w + 4), I = D.ideas[c];
      g.fillStyle(0xF4E0BE, 1).fillRoundedRect(cx - w / 2, 262, w, 56, 6).lineStyle(1, 0xC8963C, 1).strokeRoundedRect(cx - w / 2, 262, w, 56, 6);
      T(L(I.topic), cx, 273, 10, '#3A5E38', 'mm', true);
      L(I).split('\n').forEach((ln, k) => T(ln, cx, 289 + k * 14, 10, '#4A2414'));
    });
    T(ZH() ? '游戏里虚构的计划，不是 G20 官方活动' : 'A made-up plan in this game, not an official G20 event', 320, 351, 10, '#8A6A50');
    // 按钮：存图时先藏起来
    const box = add(this.add.container(0, 0)), b = this.add.graphics();
    b.fillStyle(0x3E100E, 1).fillRoundedRect(196, 322, 116, 23, 6).fillRoundedRect(328, 322, 116, 23, 6).fillStyle(0xF6D9A8, 1).fillRoundedRect(196, 322, 116, 20, 6).fillStyle(0xF0C04A, 1).fillRoundedRect(328, 322, 116, 20, 6);
    box.add([b, ...this.t2({ text: ZH() ? '保存合照' : 'Save photo', x: 254, y: 332, size: 12, color: '#4A2414', anchor: 'mm', bold: true }), ...this.t2({ text: ZH() ? '继续' : 'Continue', x: 386, y: 332, size: 12, color: '#5A1A12', anchor: 'mm', bold: true })]);
    this.hot([196, 322, 116, 21], () => {
      box.setVisible(false);
      this.game.renderer.snapshot(img => {
        if (box.scene) box.setVisible(true);
        const a = document.createElement('a');
        a.href = img.src; a.download = 'nianhao-spring-festival-connects-the-world.png';
        document.body.appendChild(a); a.click(); a.remove();
      });
    }, 0);
    this.primary2([328, 322, 116, 21], () => this.next());
    this.needButton = () => {};
    sfx(this, 'sfx_camera');
    const f = add(this.add.rectangle(0, 0, 640, 360, 0xFFFFFF, 0.9).setOrigin(0));
    this.tweens.add({ targets: f, alpha: 0, duration: 350, onComplete: () => f.destroy() });
    ['me', 'mimi', ...met].forEach((c, i) => this.time.delayedCall(400 + i * 90, () => { if (this.reunionAt[c].s.scene) this.tweens.add({ targets: this.reunionAt[c].s, y: '-=12', duration: 130, yoyo: true }); }));
  }
};
