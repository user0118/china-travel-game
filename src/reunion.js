// 初一圆桌会议（12/22 vv）：看完英歌舞，旅途中帮过的 G20 旅伴都来了，围着一张圆桌
//   { "reunion": true }：一个一个用自己的语言说新年好 → 玩家当主持人，点一位听一个想法，把最多 3 个放到桌上
//   → 主持人从桌上的点子里选一个最重要的（没有对错；它决定计划的名字，摊位摆在中间）→ 下一个春节，想法变成庙会上的摊位，可以存成图片 → 接着进结局
//   只有帮过的人会来；一个都没帮过：咩咩说一句就继续。议题和台词在 data/g20.json 的 reunion
import { logEvent } from './playlog.js';
import { sfx } from './audio.js';

const ZH = () => !!window.__NH_ZH;
const L = v => (v ? (ZH() ? v.zh || v.en : v.en) : '');
export const REUNION_CODES = ['jp', 'us', 'gb', 'de', 'in', 'mx', 'id', 'br'];

export function preloadReunion(scene) {
  const im = (k, f) => { if (!scene.textures.exists(k)) scene.load.image(k, f); };
  ['scene_round_table', 'round_table_front', 'scene_fair_next_year', 'stall'].forEach(k => im('re_' + k, `assets/reunion/${k}.png`));   // vv 12/22 生成
  im('re_p_mimi', 'assets/beijing_v2.2/portraits/portrait_mimi_smile.png');
  REUNION_CODES.forEach(c => {
    im('re_p_' + c, `assets/g20/portraits/portrait_g20_${c}_smile.png`);
    im('re_prop_' + c, `assets/reunion/prop_${c}.png`);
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
    const only = met.length === 1;
    say(D.call, () => {
      this.tableStage(met);
      sfx(this, 'sfx_firecracker');
      this.reunionGreet(met, D, () => say(only ? D.ask_one : D.ask, () => this.tableTalk(met, D)));
    });
  },

  // ---------- 圆桌 ----------
  // 背景 + 旅伴的半身像坐成一圈（中间是咩咩）+ 前面的圆桌；坐标都在 this.reunionAt
  tableStage(met) {
    this.clearUI();
    this.mode = 'anim2';
    if (this.hud) this.hud.setVisible(false);   // 语言按钮、手册按钮会挡住画面
    if (this.mimi) this.mimi.setVisible(false);
    const add = o => { this.ui.add(o); return o; };
    add(this.add.image(0, 0, 're_scene_round_table').setOrigin(0));
    const half = Math.ceil(met.length / 2), row = [...met.slice(0, half), 'mimi', ...met.slice(half)];
    const step = Math.min(92, 484 / Math.max(1, row.length - 1)), at = this.reunionAt = {};
    // 身体下缘跟着桌子后面那条弧线走，旁边的人也不会露出裁平的底
    const seats = row.map((who, i) => { const dx = (i - (row.length - 1) / 2) * step, k = Math.min(1, (Math.abs(dx) + 34) / 295); return { who, x: Math.round(320 + dx), feet: Math.round(259 - 46 * Math.sqrt(1 - k * k)) + 3 }; });
    seats.sort((a, b) => a.feet - b.feet).forEach(({ who, x, feet }) => {
      const s = add(this.add.image(x, feet, who === 'mimi' ? 're_p_mimi' : 're_p_' + who).setOrigin(0.5, 1));
      at[who] = { x, feet, s };
    });
    add(this.add.image(0, 0, 're_round_table_front').setOrigin(0));
  },

  hop(who, h = 8) {
    const a = this.reunionAt[who];
    if (a) { this.tweens.killTweensOf(a.s); a.s.y = a.feet; this.tweens.add({ targets: a.s, y: a.feet - h, duration: 130, yoyo: true, ease: 'Quad.easeOut' }); }
  },

  // 一个一个说新年好；点一下快进
  reunionGreet(met, D, done) {
    let i = -1, bub = null, timer = null, over = false;
    const one = () => {
      if (over) return;
      if (timer) timer.remove(false);
      if (bub) bub.destroy();
      if (++i >= met.length) { over = true; z.destroy(); this.primary = null; return done(); }
      const c = met[i], a = this.reunionAt[c];
      this.hop(c);
      sfx(this, 'sfx_card_flip');
      const n = this.W.npcs['g20-' + c] || {};
      const t = [this.t2({ text: D.greet[c], x: 0, y: 0, size: 12, color: '#4A2414', anchor: 'mm', bold: true }), this.t2({ text: L(n.name), x: 0, y: -15, size: 10, color: '#A0461F', anchor: 'mm' })].flat();
      const w = Math.max(70, Math.ceil(t[0].width) + 20), x = Phaser.Math.Clamp(a.x, w / 2 + 6, 634 - w / 2), y = a.feet - a.s.height - 24;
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

  // 圆桌上面的框：借用平时对话的金边框，移到画面上方（框在 40,14，560×64）；tail = 小尖角指着谁
  tableBox(tail) {
    if (tail != null) {
      const g = this.add.graphics(); this.ui.add(g);
      g.fillStyle(0x2A1410, 1).fillTriangle(tail - 10, 76, tail + 10, 76, tail, 91);
    }
    this.ui.add(this.add.image(0, 14 - 290, this.bk('ui/layers/dialog_box_bottom.png')).setOrigin(0));
    if (tail != null) {
      const g = this.add.graphics(); this.ui.add(g);
      g.fillStyle(0xFCE2B8, 1).fillTriangle(tail - 7, 74, tail + 7, 74, tail, 86);
    }
  },
  // 压在框上边的深绿名牌：给了 x 就从 x 开始，没给就居中；返回右边缘
  tablePlate(text, x, flag) {
    const t = this.t2({ text, x: 0, y: 15, size: 12, color: '#FCEBC8', anchor: 'lm', bold: !ZH() }), f = flag && this.textures.exists(flag) ? 24 : 0;
    const w = Math.max(96, Math.ceil(t[0].width) + 28 + f), x0 = x == null ? 320 - w / 2 : x, tx = Math.round(x0 + (w - t[0].width - f) / 2) + f;
    this.ui.add(this.add.nineslice(x0, 4, this.bk('ui/layers/name_plate_9slice.png'), null, w, 22, 6, 6, 6, 6).setOrigin(0));
    if (f) this.ui.add(this.add.image(tx - f, 15, flag).setOrigin(0, 0.5));
    t.forEach((o, i) => { o.x = tx + i; this.ui.add(o); });
    return x0 + w;
  },
  // 按钮：深色外框、一圈金线，和游戏里其他按钮一样
  tableBtn([x, y, w, h], label, look, fn) {
    const [base, hi] = { red: [0xA83226, 0xC8473A], green: [0x40534B, 0x5A7266], off: [0x8A7A64, 0x9C8D78] }[look];
    const g = this.add.graphics(); this.ui.add(g);
    g.fillStyle(0x2A1410, 1).fillRoundedRect(x, y, w, h, 5).fillStyle(look === 'off' ? 0xC8B48C : 0xE9B95E, 1).fillRoundedRect(x + 1, y + 1, w - 2, h - 2, 4);
    g.fillStyle(base, 1).fillRoundedRect(x + 3, y + 3, w - 6, h - 6, 3).fillStyle(hi, 1).fillRect(x + 5, y + 4, w - 10, 2);
    this.t2({ text: label, x: x + w / 2, y: y + h / 2, size: 12, color: '#FCEBC8', anchor: 'mm', bold: !ZH() }).forEach(o => this.ui.add(o));
    this.hot([x, y, w, h], fn, 0);
  },

  // 主持圆桌：点一位旅伴听他的想法，喜欢就放到桌上；放满就一起决定
  tableTalk(met, D) {
    const max = Math.min(3, met.length), picked = [], heard = new Set();
    let cur = null;
    const draw = () => {
      this.tableStage(met);
      this.mode = 'screen';
      const add = o => { this.ui.add(o); return o; };
      const T = (text, x, y, size, color, anchor = 'mm', bold = false) => add(this.t2({ text, x, y, size, color, anchor, bold: bold && !ZH() }));   // 中文小字加粗会糊
      const g = add(this.add.graphics());
      const btn = (r, label, fn, on = true, main = false) => {
        const [x, y, w, h] = r;
        g.fillStyle(on ? 0x7A2A1C : 0x8A7A64, 1).fillRoundedRect(x, y, w, h, 6).fillStyle(on ? (main ? 0xF0C04A : 0xB8322A) : 0xBFB09A, 1).fillRoundedRect(x, y, w, h - 3, 6);
        T(label, x + w / 2, y + h / 2 - 1, 12, on && main ? '#5A1A12' : '#FCEBC8', 'mm', true);
        if (main) this.primary2(r, fn); else this.hot(r, fn, 0);
      };
      // 旅伴：没听过的头上有「…」，已经放到桌上的头上有号码
      met.forEach(c => {
        const a = this.reunionAt[c];
        const on = picked.includes(c), by = a.feet - a.s.height - 7;
        if (c !== cur) {
          if (on) { g.fillStyle(0x3A5E38, 1).fillCircle(a.x, by, 8); T(String(picked.indexOf(c) + 1), a.x, by, 10, '#FCEBC8', 'mm', true); }
          else if (!heard.has(c)) { g.fillStyle(0x7A3A1C, 1).fillRoundedRect(a.x - 12, by - 8, 24, 15, 6).fillStyle(0xFCEBC8, 1).fillRoundedRect(a.x - 11, by - 7, 22, 13, 5).fillStyle(0xA0461F, 1).fillRect(a.x - 6, by - 1, 2, 2).fillRect(a.x - 1, by - 1, 2, 2).fillRect(a.x + 4, by - 1, 2, 2); }
        }
        this.hot([a.x - 32, a.feet - a.s.height + 4, 64, a.s.height - 6], () => { cur = c; heard.add(c); draw(); this.hop(c); }, 0);
      });
      // 上面：正在说的话；还没点人时写怎么玩。框和平时对话同一个（12/25 vv：原来用程序画的框不好看）
      if (cur) {
        const I = D.ideas[cur], n = this.W.npcs['g20-' + cur] || {}, a = this.reunionAt[cur], on = picked.includes(cur);
        this.tableBox(a.x);
        const px = this.tablePlate(L(n.name), 100, 'jr_flag_' + cur);
        // 话题：名牌旁边的金色小牌
        const tt = T(L(I.topic), px + 15, 15, 10, '#5A1A12', 'lm', true)[0], w = Math.ceil(tt.width) + 18;
        const p = this.add.graphics(); p.fillStyle(0x2A1410, 1).fillRect(px + 6, 6, w, 18).fillStyle(0xB9791E, 1).fillRect(px + 7, 7, w - 2, 16).fillStyle(0xF6CF6E, 1).fillRect(px + 8, 8, w - 4, 14); this.ui.addAt(p, this.ui.getIndex(tt));
        T(L(I.why), 104, 39, 12, '#4A2414', 'lm');
        T(L(I.plan), 104, 59, 12, '#8A2E1C', 'lm', true);
        const full = !on && picked.length >= max;
        this.tableBtn([482, 50, 104, 22], on ? (ZH() ? '拿下来' : 'Take back') : full ? (ZH() ? '桌上满了' : 'Table is full') : (ZH() ? '放到桌上' : 'Put on table'), full ? 'off' : on ? 'green' : 'red', () => {
          if (full) return;
          if (on) picked.splice(picked.indexOf(cur), 1); else picked.push(cur);
          sfx(this, 'sfx_stamp');
          draw();
        });
      } else {
        this.tableBox();
        this.tablePlate(ZH() ? '圆桌会议' : 'Round Table');
        T(ZH() ? `点一位朋友，听听他的点子。${max > 1 ? '最多选 ' + max + ' 个' : '选一个'}放到桌上。` : `Tap a friend to hear an idea. Put ${max > 1 ? 'up to ' + max : 'it'} on the table.`, 320, 48, 12, '#4A2414');
      }
      // 桌上的卡片
      const w = 156;
      for (let i = 0; i < max; i++) {
        const x = 320 + (i - (max - 1) / 2) * (w + 8) - w / 2, c = picked[i];
        if (!c) { g.fillStyle(0x8E2A1E, 1).fillRoundedRect(x, 232, w, 46, 6).lineStyle(1, 0xF0C04A, 0.7).strokeRoundedRect(x, 232, w, 46, 6); T(String(i + 1), x + w / 2, 255, 16, '#E0897A', 'mm', true); continue; }
        const I = D.ideas[c];
        g.fillStyle(0x4A120C, 1).fillRoundedRect(x + 1, 235, w, 46, 6).fillStyle(0xFCEBC8, 1).fillRoundedRect(x, 232, w, 46, 6);
        add(this.add.image(x + 5, 235, 're_h_' + c).setOrigin(0));
        T(L(I.topic), x + 50, 246, 10, '#3A5E38', 'lm', true);
        T(L(I.name), x + 50, 263, 10, '#4A2414', 'lm', true);
      }
      const ok = picked.length > 0;   // 最多 max 个，少选也行
      btn([240, 312, 160, 26], ok ? (ZH() ? `就这么办！ ${picked.length} / ${max}` : `Let's do it!  ${picked.length} / ${max}`) : `0 / ${max}`, () => {
        if (!ok) return;
        this.S.plan = picked.slice();
        logEvent('plan', { detail: picked.join(' ') });
        this.tableAim(met, D);
      }, ok, true);
      this.needButton = () => {};
    };
    draw();
  },

  // 主持人从桌上的点子里选一个最重要的：没有对错，它决定计划的名字，摊位摆在中间。只有一个点子就不用选
  tableAim(met, D) {
    const P = this.S.plan;
    const pick = c => { this.S.planAim = c; logEvent('plan-aim', { detail: c }); this.planResult(met, D, c); };
    if (P.length === 1) return pick(P[0]);
    this.tableStage(met);
    P.forEach((c, i) => this.time.delayedCall(i * 120, () => { if (this.reunionAt[c].s.scene) this.hop(c); }));
    this.say2(D.aim_ask, () => {
      this.tableStage(met);
      this.mode = 'screen';
      const g = this.add.graphics(); this.ui.add(g);
      const T = (text, x, y, size, color, anchor = 'mm') => this.ui.add(this.t2({ text, x, y, size, color, anchor, bold: !ZH() }));
      this.tableBox();
      this.tablePlate(ZH() ? '圆桌会议' : 'Round Table');
      T(ZH() ? '你觉得哪个点子最重要？没有标准答案。' : 'Which idea matters most? No wrong answer.', 320, 48, 12, '#4A2414');
      const w = 156;
      P.forEach((c, i) => {
        const x = 320 + (i - (P.length - 1) / 2) * (w + 8) - w / 2, r = [x, 232, w, 46], I = D.ideas[c];
        g.fillStyle(0x4A120C, 1).fillRoundedRect(x, 236, w, 46, 6).fillStyle(0xF0C04A, 1).fillRoundedRect(...r, 6);
        this.ui.add(this.add.image(x + 5, 235, 're_h_' + c).setOrigin(0));
        T(L(I.topic), x + 50, 246, 10, '#3A5E38', 'lm');
        T(L(I.name), x + 50, 263, 10, '#5A1A12', 'lm');
        this.hot(r, () => { sfx(this, 'sfx_stamp'); pick(c); }, 0);
      });
      this.needButton = () => {};
    });
  },

  // 成果：下一个春节，想法变成庙会上的摊位；最重要的那个摆中间，挂「最重要」的牌子
  planResult(met, D, aim) {
    this.clearUI();
    this.mode = 'screen';
    if (this.hud) this.hud.setVisible(false);
    if (this.mimi) this.mimi.setVisible(false);
    const add = o => { this.ui.add(o); return o; };
    const T = (text, x, y, size, color, anchor = 'mm', bold = false) => add(this.t2({ text, x, y, size, color, anchor, bold }));
    add(this.add.image(0, -56, 're_scene_fair_next_year').setOrigin(0));
    const rest = this.S.plan.filter(c => c !== aim), P = rest.length === 2 ? [rest[0], aim, rest[1]] : [aim, ...rest], n = P.length, g = add(this.add.graphics()), top = add(this.add.container(0, 0)), hops = [];
    g.fillStyle(0x7A1E14, 1).fillRect(0, 0, 640, 52).fillStyle(0xC23A2E, 1).fillRect(0, 0, 640, 48).fillStyle(0xF0C04A, 1).fillRect(0, 48, 640, 2);
    T(L(D.ideas[aim].title), 320, 17, 16, '#FCE9B0', 'mm', true);
    T(L(D.result), 320, 37, 12, '#FCEBC8', 'mm');
    const front = [];
    const from = [];   // 每个摊位的第一个物件，后面一个一个搭起来
    P.forEach((c, i) => {   // 从后往前：影子、人、摊子（柜台挡住身体下半截）、柜台上的小物件
      const cx = 320 + (i - (n - 1) / 2) * 212, I = D.ideas[c];
      from.push(this.ui.length);
      add(this.add.ellipse(cx, 254, 176, 12, 0x3A1A10, 0.35));
      hops.push(add(this.add.image(cx - 28, 207, 're_p_' + c).setOrigin(0.5, 1)));
      add(this.add.image(cx, 52, 're_stall').setOrigin(0.5, 0));
      add(this.add.image(cx + 35, 207, 're_prop_' + c).setOrigin(0.5, 1));
      T(L(I.topic), cx, 230, 10, '#FCEBC8', 'mm', true);
      if (c === aim && n > 1) {
        const t = this.t2({ text: ZH() ? '最重要' : 'Top idea', x: cx, y: 64, size: 12, color: '#5A1A12', anchor: 'mm', bold: !ZH() })[0], w = Math.ceil(t.width) + 18, k = add(this.add.graphics());
        k.fillStyle(0x7A3A1C, 1).fillRoundedRect(cx - w / 2 - 2, 53, w + 4, 22, 6).fillStyle(0xF0C04A, 1).fillRoundedRect(cx - w / 2, 55, w, 18, 5);
        add(t);
      }
      front.push([cx, I]);
    });
    const stalls = from.map((f, i) => this.ui.list.slice(f, from[i + 1]));
    // 玩家和咩咩来逛
    const walk = (key, x) => { add(this.add.ellipse(x, 256, 44, 8, 0x1E0E0A, 0.32)); hops.push(add(this.add.image(x, 258, key, 0).setOrigin(0.5, 1).setScale(2))); };
    if (n === 3) { walk('player', 214); walk('mimi', 426); } else if (n === 2) { walk('player', 60); walk('mimi', 320); } else { walk('player', 176); walk('mimi', 464); }
    const d = add(this.add.graphics());
    d.fillStyle(0x7A3A1C, 1).fillRect(0, 262, 640, 98).fillStyle(0xFCEBC8, 1).fillRect(0, 264, 640, 96);
    front.forEach(([cx, I], i) => {
      const f = this.ui.length;
      T(L(I.name), cx, 276, 12, '#B8322A', 'mm', true);
      L(I.result).split('\n').forEach((ln, k) => T(ln, cx, 292 + k * 14, 10, '#4A2414'));
      // 摊位从上面落下来，字跟着出现
      const words = this.ui.list.slice(f), at = 350 + i * 650;
      stalls[i].forEach(o => { const y = o.y; o.setAlpha(0); o.y = y - 16; this.tweens.add({ targets: o, alpha: 1, y, delay: at, duration: 260, ease: 'Back.easeOut' }); });
      words.forEach(o => { o.setAlpha(0); this.tweens.add({ targets: o, alpha: 1, delay: at + 200, duration: 200 }); });
      this.time.delayedCall(at, () => { if (stalls[i][0].scene) sfx(this, 'sfx_stamp'); });
    });
    const COL = [0xF0C04A, 0xE8483C, 0xFCEBC8, 0x7FC8A9];
    for (let i = 0; i < 48; i++) { const c = add(this.add.rectangle((i * 97) % 640, 58 + (i * 41) % 120, 3, 5, COL[i % 4]).setAngle(i * 31)); this.tweens.add({ targets: c, y: c.y + 14, angle: c.angle + 90, duration: 1400 + (i % 5) * 200, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); }
    // 按钮：存图时先藏起来
    const b = this.add.graphics();
    b.fillStyle(0x3E100E, 1).fillRoundedRect(196, 322, 116, 23, 6).fillRoundedRect(328, 322, 116, 23, 6).fillStyle(0xF6D9A8, 1).fillRoundedRect(196, 322, 116, 20, 6).fillStyle(0xF0C04A, 1).fillRoundedRect(328, 322, 116, 20, 6);
    this.ui.bringToTop(top);
    top.add([b, ...this.t2({ text: ZH() ? '保存计划' : 'Save our plan', x: 254, y: 332, size: 12, color: '#4A2414', anchor: 'mm', bold: true }), ...this.t2({ text: ZH() ? '继续' : 'Continue', x: 386, y: 332, size: 12, color: '#5A1A12', anchor: 'mm', bold: true })]);
    let ready = false;   // 摊位还没搭完先不给存图
    this.time.delayedCall(700 + n * 650, () => { ready = true; });
    this.hot([196, 322, 116, 21], () => {
      if (!ready) return;
      top.setVisible(false);
      this.game.renderer.snapshot(img => {
        if (top.scene) top.setVisible(true);
        const a = document.createElement('a');
        a.href = img.src; a.download = 'nianhao-spring-festival-connects-the-world.png';
        document.body.appendChild(a); a.click(); a.remove();
      });
    }, 0);
    this.primary2([328, 322, 116, 21], () => this.next());
    this.needButton = () => {};
    this.time.delayedCall(400 + n * 650, () => { if (top.scene) sfx(this, 'sfx_firework'); });
    hops.forEach((s, i) => this.time.delayedCall(500 + n * 650 + i * 110, () => { if (s.scene) this.tweens.add({ targets: s, y: '-=8', duration: 130, yoyo: true }); }));
  }
};
