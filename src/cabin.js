// 《年好！》  序章最后一段：机舱醒来（B 的 prologue_v1）
//
// 区域写 { "cabin": true, "enter": "对话 id" }。对话步骤里可以用：
//   { "announce": {en, zh} }   顶部广播字幕条：逐字打出来，停 1.8 秒收起
//   { "attendant": true }      空乘从布帘那里沿过道走过来，停在玩家旁边
//   { "arrival": true }        入境卡：填姓、名、生日（名字和生日在这里输入，只存在浏览器里）
//   { "zodiacCard": true }     生肖卡：按生日（以春节为界）算生肖
// 坐标都在 assets/prologue_v1.2/prologue_v1.2_layout.json。
import { zodiacOf, SPRING_FESTIVAL } from './cny.js';
import { sfx } from './audio.js';

const PRO = 'assets/prologue_v1.2/';
const P = 'u2:';
const C = { text: '#4A2414', grey: '#8C7A68', cream: '#FCEBC8', red: 0xC0392B };
// 入境卡上的输入框（量自 B 的预览图）
const NATIONS = ['Malaysia', 'Singapore', 'Indonesia', 'Thailand', 'Vietnam', 'Philippines', 'Japan', 'South Korea',
  'India', 'Australia', 'New Zealand', 'United Kingdom', 'Ireland', 'France', 'Germany', 'Italy', 'Spain',
  'Netherlands', 'Russia', 'United States', 'Canada', 'Mexico', 'Brazil', 'Other'];
const FIELD = {
  family: [268, 91, 194, 22], given: [268, 137, 194, 22],
  dd: [268, 182, 58, 20], mm: [335, 182, 58, 20], yyyy: [402, 182, 60, 20],
  nationality: [268, 227, 194, 18], flight: [268, 268, 194, 16]
};
const DONE = [382, 292, 84, 22];
const GOT_IT = [268, 288, 106, 22];

export function sitFile(look) {
  const color = look.hair === 'hijab' ? 'none' : look.hairColor;
  return `${PRO}sprites/player_sit/player_sit_${look.hair}_${color}_${look.skin}_${look.coat}.png`;
}

// BootScene 调用：机舱、入境卡、生肖卡要用的图
export function loadCabin(scene, layout, world) {
  const img = (k, f) => { if (!scene.textures.exists(k)) scene.load.image(k, f); };
  ['cabin_bg', 'cabin_fg_armrests', 'belt_player', 'belt_mimi', 'icon_speaker', 'announce_bar_9slice'].forEach(n => img('pr_' + n, PRO + 'cabin/' + n + '.png'));
  img('pr_mimi_sit', PRO + 'sprites/mimi_sit.png');
  img('pr_att_stop', PRO + 'sprites/npc/npc_cabin_attendant_idle_stop.png');
  if (!scene.textures.exists('pr_att_walk')) scene.load.spritesheet('pr_att_walk', PRO + 'sprites/npc/npc_cabin_attendant_walk_down.png', { frameWidth: 32, frameHeight: 48 });
  img('pr_arrival', 'assets/shanghai_v1.2/ui/arrival_card.png');   // 12/14：入境卡搬进上海包（SH-0 边检填）
  img('pr_zodiac', PRO + 'ui/zodiac_card.png');
  img('pr_mimi_body', PRO + 'ui/layers/mimi_happy_body_clean.png');
  img('pr_mimi_hooves', PRO + 'ui/layers/mimi_happy_hooves.png');
  // 羊年叫 Goat：彩带是 B 12/14 的 zodiac_ribbon_Goat.png；生肖小图的文件名还是 zodiac_sheep.png
  (layout.ui.zodiac_card.animals || []).forEach(a0 => {
    const a = a0 === 'Sheep' ? 'Goat' : a0;
    img('pr_ribbon_' + a, `${PRO}ui/zodiac_ribbon/zodiac_ribbon_${a}.png`);
    img('pr_zodiac_' + a, `assets/ui/zodiac/zodiac_${a === 'Goat' ? 'sheep' : a.toLowerCase()}.png`);
  });
  // 空乘的大头像：对话框按 portraitDir 找
  world.portraitDir = world.portraitDir || {};
  world.portraitDir.pr_cabin_attendant = PRO;
  ['smile', 'laugh', 'surprised'].forEach(e => {
    const f = `portraits/portrait_pr_cabin_attendant_${e}.png`;
    if (!scene.textures.exists(P + PRO + f)) scene.load.image(P + PRO + f, PRO + f);
  });
}

export const CabinMixin = {
  cabinBuild() {
    const L = this.W.prologue.cabin;
    this.cabin = L;
    this.mapW = 640; this.mapH = 360;
    this.w(this.add.image(0, 0, 'pr_cabin_bg').setOrigin(0).setDepth(0));
    // 玩家、咩咩坐着：完整画一次 → 扶手 → 只画上半身再画一次（手臂和头回到扶手前面）
    const ps = this.textures.exists('player_sit') ? this.textures.get('player_sit').getSourceImage() : null;
    if (ps) {
      const x = Math.floor(428 - ps.width / 2), y = 342 - ps.height;
      this.w(this.add.image(x, y, 'player_sit').setOrigin(0).setDepth(1));
      this.player = this.w(this.add.sprite(x, y, 'player_sit').setOrigin(0).setDepth(3).setCrop(0, 0, ps.width, L.player_sit.keep_rows));
    }
    const [mx, my] = L.mimi_sit.top_left;
    const m1 = this.w(this.add.image(mx, my, 'pr_mimi_sit').setOrigin(0).setDepth(1));
    const m2 = this.w(this.add.image(mx, my, 'pr_mimi_sit').setOrigin(0).setDepth(3).setCrop(0, 0, 80, L.mimi_sit.keep_rows));
    this.mimi = { setVisible: v => { m1.setVisible(v); m2.setVisible(v); return this.mimi; } };
    this.w(this.add.image(0, 0, 'pr_cabin_fg_armrests').setOrigin(0).setDepth(2));
    this.w(this.add.image(0, 0, 'pr_belt_player').setOrigin(0).setDepth(4));
    this.w(this.add.image(0, 0, 'pr_belt_mimi').setOrigin(0).setDepth(4));
    this.npcs = [];
    this.trail = [];
    if (!this.anims.exists('pr-att-walk')) this.anims.create({ key: 'pr-att-walk', repeat: -1, frameRate: 1000 / L.attendant.ms_per_frame, frames: this.anims.generateFrameNumbers('pr_att_walk', { start: 0, end: 3 }) });
  },

  // 12/14：一开始玩家在座位上睡着（头上飘 z），空乘过来叫醒他收小桌板
  cabinSleep() {
    const L = this.cabin.player_sit || {};
    const x0 = 446, y0 = 196;
    this.zzz = [];
    const spawn = i => {
      if (!this.zzz) return;
      const t = this.w(this.add.text(x0, y0, i % 2 ? 'Z' : 'z', { fontFamily: this.FONT, fontSize: (i % 2 ? 24 : 16) + 'px', color: '#FCEBC8', stroke: '#40332E', strokeThickness: 3, resolution: this.res() }).setDepth(8).setAlpha(0));
      this.zzz.push(t);
      this.tweens.add({ targets: t, x: x0 + 18 + (i % 3) * 4, y: y0 - 34, alpha: { from: 1, to: 0 }, duration: 1600, onComplete: () => t.destroy() });
    };
    let i = 0;
    this.zzzEv = this.time.addEvent({ delay: 550, loop: true, callback: () => spawn(i++) });
    this.sleepDim = this.w(this.add.rectangle(0, 0, 640, 360, 0x0E142C, 0.5).setOrigin(0).setDepth(7));
    this.closeEyes();
    if (this.mimi) this.mimi.setVisible(true);
    this.next();
  },

  // 睡着时闭眼：坐姿图每种发型宽度不同，眼睛位置也跟着变，所以在图上现场找——
  // 头部那几行里，浅色高光点下面接着深色瞳孔的就是眼睛。用旁边的肤色盖住，再画一条下弯的短线
  closeEyes() {
    if (!this.player || !this.textures.exists('player_sit')) return;
    const T = this.textures, key = 'player_sit';
    const src = T.get(key).getSourceImage();
    const px = (x, y) => T.getPixel(x, y, key);
    const isHi = c => c && c.alpha > 200 && c.red > 240 && c.green > 215 && c.blue > 190;
    const isDark = c => c && c.alpha > 200 && c.red < 110 && c.green < 60 && c.blue < 60;
    const eyes = [];
    for (let y = 28; y < 64 && eyes.length < 2; y++) {
      for (let x = 2; x < src.width - 2; x++) {
        if (isHi(px(x, y)) && isDark(px(x, y + 2)) && !eyes.some(e => Math.abs(e.x - x) < 6)) eyes.push({ x, y });
      }
    }
    if (eyes.length !== 2) return;
    const g = this.add.graphics().setDepth(this.player.depth + 0.5);
    const ox = this.player.x, oy = this.player.y;
    eyes.forEach(e => {
      // 眼睛范围：高光往左右各扩一格，往下到瞳孔结束
      let x0 = e.x - 1, x1 = e.x + 1;
      while (x0 > 0 && isDark(px(x0, e.y + 2))) x0--;
      while (x1 < src.width - 1 && isDark(px(x1, e.y + 2))) x1++;
      // 眼睛顶上那一排（高光最上面一行）也要盖住：往上找到不是眼睛的颜色为止（12/15：之前漏了一排，看起来像两只眼）
      let y0 = e.y;
      while (y0 > e.y - 3 && (isHi(px(e.x, y0 - 1)) || isDark(px(e.x + 2, y0 - 1)))) y0--;
      let y1 = e.y + 2;
      while (isDark(px(e.x, y1 + 1))) y1++;
      const skin = px(x0, e.y + 1);
      g.fillStyle(Phaser.Display.Color.GetColor(skin.red, skin.green, skin.blue), 1).fillRect(ox + x0 + 1, oy + y0, x1 - x0 - 1, y1 - y0 + 1);
      const mid = oy + e.y + Math.floor((y1 - e.y) / 2) + 1;   // 12/15 修：之前漏了 oy，闭眼的线画到画面外面去了
      // 闭着的眼：深色皮肤用更深的线，不然在暗的机舱里看不见
      const lum = 0.3 * skin.red + 0.59 * skin.green + 0.11 * skin.blue;
      g.fillStyle(lum < 170 ? 0x1A0806 : 0x58251F, 1).fillRect(ox + x0 + 1, mid, x1 - x0 - 1, 1);
      g.fillRect(ox + x0, mid - 1, 1, 1).fillRect(ox + x1, mid - 1, 1, 1);  // 两头往上翘一点
    });
    this.eyesClosed = this.w(g);
  },

  cabinWake() {
    if (this.eyesClosed) { this.eyesClosed.destroy(); this.eyesClosed = null; }
    if (this.zzzEv) this.zzzEv.remove();
    (this.zzz || []).forEach(t => t.destroy());
    this.zzz = null;
    if (this.sleepDim) this.tweens.add({ targets: this.sleepDim, alpha: 0, duration: 400, onComplete: () => this.sleepDim.destroy() });
    this.cameras.main.flash(250, 255, 246, 236);
    // 头上冒问号（emotes 第 0 帧）：刚醒，迷迷糊糊
    const ex = this.w(this.add.sprite(452, 214, 'emotes', 0).setOrigin(0.5, 1).setDepth(8));
    this.time.delayedCall(700, () => ex.destroy());
    this.time.delayedCall(450, () => this.next());
  },

  // 序章可以跳过：机舱右上角的 Skip 直接进上海（入境卡、生肖卡在上海边检，不会漏掉）
  cabinSkipButton() {
    const t = this.u(this.add.text(628, 10, 'Skip  ▶▶', { fontFamily: this.FONT, fontSize: '12px', color: '#FCEBC8', backgroundColor: '#40332E', padding: { x: 6, y: 3 }, resolution: this.res() }).setOrigin(1, 0).setDepth(9000).setInteractive({ useHandCursor: true }));
    const go = () => { if (this.leaving) return; t.destroy(); this.clearDom && this.clearDom(); this.goto('sh-border'); };
    t.on('pointerdown', go);
  },

  // 顶部广播字幕条
  showAnnounce(s) {
    this.clearUI();
    this.mode = 'anim2';
    const A = this.cabin.announce;
    sfx(this, 'sfx_cabin_chime');
    const text = this.fill(this.Lx(s.announce));
    if (/降落/.test((s.announce && s.announce.zh) || '')) sfx(this, 'vo_cabin_announce', { delay: 1400 });   // 「叮咚」之后的降落广播（C 12/19）
    const probe = this.add.text(0, 0, text, { fontFamily: this.FONT, fontSize: A.text.size + 'px' });
    const w = Math.ceil(24 + probe.width + 12);
    probe.destroy();
    const x = Math.round(A.centre_x - w / 2);
    const c = this.add.container(0, -30);
    c.add(this.add.nineslice(x, A.y, 'pr_announce_bar_9slice', null, w, A.h, 12, 12, 12, 12).setOrigin(0));
    c.add(this.add.image(x + A.icon.dx, A.y + A.icon.dy, 'pr_icon_speaker').setOrigin(0));
    const t = this.add.text(x + A.text.dx, A.text.cy, '', { fontFamily: this.FONT, fontSize: A.text.size + 'px', color: A.text.color, resolution: this.res() }).setOrigin(0, 0.5);
    c.add(t);
    this.ui.add(c);
    this.tweens.add({ targets: c, y: 0, duration: A.in_out_ms });
    let n = 0;
    const ev = this.time.addEvent({ delay: A.text.type_ms_per_char, repeat: text.length - 1, callback: () => { n += 1; t.setText(text.slice(0, n)); } });
    this.time.delayedCall(A.in_out_ms + text.length * A.text.type_ms_per_char + A.show_ms, () => {
      ev.remove();
      this.tweens.add({ targets: c, y: -30, duration: A.in_out_ms, onComplete: () => { c.destroy(); this.mode = null; this.next(); } });
    });
  },

  // 空乘沿过道走过来：边走边放大，走完换成停下的图
  attendantWalk() {
    this.clearUI();
    this.mode = 'anim2';
    const A = this.cabin.attendant;
    this.footSnd = sfx(this, 'sfx_footsteps');
    const scaleAt = f => 3.5 * (f - 135) / (354 - 135);
    const spr = this.w(this.add.sprite(A.from.x, A.from.feet, 'pr_att_walk', 0).setOrigin(0.5, 46 / 48).setDepth(5).play('pr-att-walk'));
    spr.setScale(scaleAt(A.from.feet));
    const o = { t: 0 };
    this.tweens.add({
      targets: o, t: 1, duration: A.ms,
      onUpdate: () => {
        const t = o.t, e = 0.65 * t + 0.35 * t * t * (3 - 2 * t);
        const f = A.from.feet + (A.to.feet - A.from.feet) * e;
        spr.setPosition(A.from.x + (A.to.x - A.from.x) * e, f).setScale(scaleAt(f));
      },
      onComplete: () => {
        spr.destroy();
        if (this.footSnd) this.footSnd.stop();
        const [sx, sy] = A.stop_frame.top_left;
        this.attendant = this.w(this.add.image(sx, sy, 'pr_att_stop').setOrigin(0).setDepth(5));
        this.mode = null;
        this.next();
      }
    });
  },

  // 卡片后面压暗 35%
  cabinDim() {
    if (this.hud) this.hud.setVisible(false);
    this.ui.add(this.add.rectangle(0, 0, 640, 360, 0x000000, this.W.prologue.ui.dim.alpha).setOrigin(0));
  },

  // 透明的网页输入框盖在卡上的格子上：手机上点格子也会弹出键盘
  domOver(r, el) {
    const place = () => {
      const c = this.game.canvas.getBoundingClientRect();
      const k = c.width / 640;
      Object.assign(el.style, { position: 'fixed', left: c.left + r[0] * k + 'px', top: c.top + r[1] * k + 'px', width: r[2] * k + 'px', height: r[3] * k + 'px' });
    };
    Object.assign(el.style, { opacity: 0, zIndex: 4, border: 0, padding: 0, margin: 0, cursor: 'text', fontSize: '16px' });
    place();
    document.body.appendChild(el);
    window.addEventListener('resize', place);
    const kb = this.input.keyboard.manager;
    el.addEventListener('focus', () => { kb.enabled = false; this.focusField = el.dataset.f; });
    el.addEventListener('blur', () => { kb.enabled = true; if (this.focusField === el.dataset.f) this.focusField = null; });
    this.domEls = this.domEls || [];
    this.domEls.push({ el, place });
    return el;
  },

  clearDom() {
    (this.domEls || []).forEach(({ el, place }) => { el.remove(); window.removeEventListener('resize', place); });
    this.domEls = [];
    if (this.input.keyboard) this.input.keyboard.manager.enabled = true;
  },

  // 入境卡
  showArrival() {
    this.clearUI();
    this.mode = 'screen';
    // 12/14：入境卡的版式搬进上海包了（序章包里没有了）
    const U = this.W.prologue.ui.arrival_card || this.W.arrivalCard;
    this.cabinDim();
    const m = U.slots.mimi;
    this.ui.add(this.add.image(m.x, m.y, 'pr_mimi_body').setOrigin(0));
    this.ui.add(this.add.image(0, 0, 'pr_arrival').setOrigin(0));
    this.ui.add(this.add.image(m.x, m.y, 'pr_mimi_hooves').setOrigin(0));
    const val = { family: '', given: '', dd: '', mm: '', yyyy: '', nationality: '' };
    const vt = {};
    U.texts.forEach(t => {
      const objs = this.t2({ ...t, bold: t.text === 'Done' });
      this.ui.add(objs);
      if (t.text === 'DD') vt.dd = objs[0]; if (t.text === 'MM') vt.mm = objs[0]; if (t.text === 'YYYY') vt.yyyy = objs[0];
    });
    const line = (k, s, color = C.text) => {
      const r = FIELD[k];
      const o = this.add.text(r[0] + 7, r[1] + r[3] / 2, s, { fontFamily: this.FONT, fontSize: '12px', color, resolution: this.res() }).setOrigin(0, 0.5);
      this.ui.add(o);
      return o;
    };
    vt.family = line('family', '');
    vt.given = line('given', '');
    vt.nationality = line('nationality', 'Choose ▾', C.grey);
    line('flight', 'FL 0201', C.grey);
    // 闪烁的光标
    const cur = this.add.rectangle(0, 0, 2, 14, 0x4A2414).setOrigin(0, 0.5).setVisible(false);
    this.ui.add(cur);
    this.time.addEvent({ delay: 500, loop: true, callback: () => {
      const f = this.focusField;
      if (f !== 'family' && f !== 'given') return cur.setVisible(false);
      const r = FIELD[f];
      cur.setPosition(r[0] + 7 + caretX(f) + 1, r[1] + r[3] / 2).setVisible(!cur.visible);
    } });
    // 光标跟着输入框真正的插入点走（← → 可以回到前面改字）
    const probe = this.add.text(-999, -999, '', { fontFamily: this.FONT, fontSize: '12px', resolution: this.res() }).setVisible(false);
    this.ui.add(probe);
    const caretX = f => {
      const d = (this.domEls || []).find(o => o.el.dataset.f === f);
      const pos = d && d.el.selectionStart != null ? d.el.selectionStart : val[f].length;
      return probe.setText(val[f].slice(0, pos)).width;
    };
    const showCaret = f => { const r = FIELD[f]; cur.setPosition(r[0] + 7 + caretX(f) + 1, r[1] + r[3] / 2).setVisible(true); };
    // 姓、名：文字输入框
    ['family', 'given'].forEach((k, i) => {
      const el = document.createElement('input');
      el.type = 'text'; el.maxLength = 16; el.autocomplete = 'off'; el.dataset.f = k;
      el.setAttribute('aria-label', k === 'family' ? 'Family name' : 'Given name');
      this.domOver(FIELD[k], el);
      el.addEventListener('input', () => { val[k] = el.value.replace(/[\r\n]/g, ''); vt[k].setText(val[k]); showCaret(k); });
      ['keyup', 'click', 'select'].forEach(ev => el.addEventListener(ev, () => showCaret(k)));
      el.addEventListener('keydown', ev => {
        ev.stopPropagation();   // 方向键、空格只给输入框，不传给游戏
        if (ev.key === 'Enter' || ev.key === 'Tab') { ev.preventDefault(); (i === 0 ? this.domEls[1].el : this.domEls[2].el).focus(); }
      });
      if (i === 0) this.time.delayedCall(100, () => el.focus());
    });
    // 生日：三个下拉框（日 / 月 / 年）
    const years = Object.keys(SPRING_FESTIVAL).map(Number).filter(y => y <= 2015).sort((a, b) => b - a);
    const opts = { dd: Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0')), mm: Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')), yyyy: years.map(String) };
    ['dd', 'mm', 'yyyy'].forEach(k => {
      const el = document.createElement('select');
      el.dataset.f = k;
      el.setAttribute('aria-label', { dd: 'Day', mm: 'Month', yyyy: 'Year' }[k]);
      el.innerHTML = `<option value="">${k.toUpperCase()}</option>` + opts[k].map(v => `<option>${v}</option>`).join('');
      this.domOver(FIELD[k], el);
      el.style.cursor = 'pointer';
      el.addEventListener('change', () => { val[k] = el.value; vt[k].setText(el.value || k.toUpperCase()); });
    });
    // 国籍：下拉框（常见来华游客的国家 + Other），不再写死 Malaysia
    {
      const el = document.createElement('select');
      el.dataset.f = 'nationality';
      el.setAttribute('aria-label', 'Nationality');
      el.innerHTML = '<option value="">Choose</option>' + NATIONS.map(v => `<option>${v}</option>`).join('');
      this.domOver(FIELD.nationality, el);
      el.style.cursor = 'pointer';
      el.addEventListener('change', () => {
        val.nationality = el.value;
        vt.nationality.setText(el.value || 'Choose ▾').setColor(el.value ? C.text : C.grey);
      });
    }
    const outline = (r) => {
      const g = this.add.rectangle(r[0], r[1], r[2], r[3], 0, 0).setOrigin(0).setStrokeStyle(2, C.red);
      this.ui.add(g);
      this.tweens.add({ targets: g, alpha: 0, delay: 900, duration: 300, onComplete: () => g.destroy() });
    };
    const done = () => {
      const date = `${val.yyyy}-${val.mm}-${val.dd}`;
      // 按年、月、日直接比（不经过时区换算），排除 2 月 30 日这种日子
      const ok = () => { const t = new Date(+val.yyyy, +val.mm - 1, +val.dd); return t.getFullYear() === +val.yyyy && t.getMonth() === +val.mm - 1 && t.getDate() === +val.dd; };
      const z = val.yyyy && val.mm && val.dd && ok(date) ? zodiacOf(date) : null;
      if (!val.given.trim() || !z || !val.nationality) {
        if (!val.given.trim()) outline(FIELD.given);
        if (!val.nationality) outline(FIELD.nationality);
        if (!z) ['dd', 'mm', 'yyyy'].forEach(k => outline(FIELD[k]));
        return;
      }
      // 名字和生日只放在这次游戏的内存里，不上传、不保存
      this.profile.name = val.given.trim();
      this.profile.family = val.family.trim();
      this.profile.zodiac = z;
      this.profile.nationality = val.nationality;
      this.registry.set('profile', this.profile);
      if (z.en === 'Goat' || z.en === 'Sheep') this.S.flags.benming = true;   // 2027 是羊年：本命年
      // 入境那天（2027-02-01）满 14 岁、不到 70 岁的才要按指纹（只记要不要按，不存生日）
      const age = 2027 - +val.yyyy - ((+val.mm > 2 || (+val.mm === 2 && +val.dd > 1)) ? 1 : 0);
      this.S.flags.fingerprint = age >= 14 && age <= 70;   // 公安部：14 周岁（含）至 70 周岁（含）都要录（C 12/16 核实）
      this.S.flags.nofingerprint = !this.S.flags.fingerprint;
      this.clearDom();
      this.next();
    };
    this.hot(DONE, done);
    this.primary = null;   // 空格是在打字，不当作「Done」
    this.events.once('shutdown', () => this.clearDom());
  },

  // 生肖卡
  showZodiacCard() {
    this.clearUI();
    this.mode = 'screen';
    const U = this.W.prologue.ui.zodiac_card;
    let z = this.profile.zodiac || { en: 'Goat', zh: '羊' };
    if (z.en === 'Sheep') z = { ...z, en: 'Goat' };   // 12/14 以前存档里写的是 Sheep
    if (z.en === 'Goat') this.S.flags.benming = true;
    this.cabinDim();
    sfx(this, 'sfx_card_flip', { delay: 100 });
    this.ui.add(this.add.image(0, 0, 'pr_zodiac').setOrigin(0));
    const zc = U.slots.zodiac_circle;
    if (this.textures.exists('pr_zodiac_' + z.en)) this.ui.add(this.add.image(zc.cx, zc.cy, 'pr_zodiac_' + z.en).setOrigin(0.5).setScale(4));
    const rb = U.slots.ribbon;
    if (this.textures.exists('pr_ribbon_' + z.en)) this.ui.add(this.add.image(rb.x, rb.y, 'pr_ribbon_' + z.en).setOrigin(0));
    U.texts.forEach(t => this.ui.add(this.t2(t)));
    this.primary2(GOT_IT, () => this.next());
  }
};
