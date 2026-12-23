import { logEvent } from '../playlog.js';
import { MG, MiniScene, loadRec } from './common.js';
import { sfx } from '../audio.js';
import { loadSave } from '../save.js';
import { playerFile, playerPortraitFile } from '../create.js';
import { openCameraBooth } from './camera_booth.js';

// 四宫格照相亭 Photo Booth（12/22 B、vv 的想法）：四张照片，每张自己选和谁拍、什么姿势、在哪里；整张选一个相框
//   从庙会大厅、结局的分享卡进来；盖在原来的场景上面，关掉就回去
//   全部用现成的图：玩家半身像、旅伴和老板夫妻的头像（三种表情）、咩咩头像、大家的全身小人、各城市的背景
//   玩家半身像只有一种表情：眯眼笑、眨眼、惊讶是照 FACE 的位置用程序改眼睛和嘴
//   画在一张 canvas 上（没有平滑），屏幕上按放大倍数画，下载时按 4 倍画；照片只存在玩家自己的电脑

const ZH = () => !!window.__NH_ZH;
const tr = p => (ZH() ? p[1] : p[0]);
const CODES = ['jp', 'us', 'gb', 'de', 'in', 'mx', 'id', 'br'];
const PW = 150, PH = 112, GAP = 8, PAD = 12, FOOT = 34;     // 一张照片 150×112；2×2；底下一条写字
const SW = PAD * 2 + PW * 2 + GAP, SH = PAD + PH * 2 + GAP + FOOT;
const SX = 12, SY = 58;                                      // 预览在屏幕上的位置
const RX = 356, RY = 58, RW = 272;                           // 右边的选单

// 玩家半身像上眼睛和嘴的位置（82×104 图里的像素，同一种发型都一样）：[左眼 x0, x1, 右眼 x0, x1, y0, y1]、[嘴 x0, x1, y0, y1]
const FACE = {
  bun: [[29, 31, 50, 52, 44, 50], [36, 45, 54, 57]], buzz: [[26, 30, 52, 56, 37, 45], [36, 46, 49, 54]],
  curly: [[27, 31, 50, 54, 41, 47], [36, 45, 51, 53]], hijab: [[28, 32, 50, 54, 29, 36], [36, 46, 41, 43]],
  locs: [[26, 30, 51, 55, 37, 45], [36, 45, 49, 54]], long: [[27, 32, 49, 54, 34, 40], [36, 45, 44, 47]],
  short: [[26, 30, 52, 56, 44, 52], [36, 45, 56, 60]], sidepart: [[28, 32, 50, 54, 34, 41], [36, 46, 46, 50]]
};

const PLACES = [   // [键, 图, 从 640×360 里截 300×224 的左上角, 名字]
  ['yuyuan', 'assets/scenes/bg/scene_sh_yuyuan_bg.png', 170, 0, ['Yuyuan', '豫园']],
  ['gate', 'assets/beijing_v2.2/scenes/scene_bj1_temple_gate_bg.png', 170, 20, ['Temple gate', '庙门']],
  ['bjst', 'assets/beijing_v2.2/scenes/scene_bj2_street_bg.png', 20, 0, ['Beijing street', '年货街']],
  ['fair', 'assets/chengdu_v1.1/scenes/scene_cd1_temple_fair_bg.png', 0, 70, ['Temple fair', '成都庙会']],
  ['panda', 'assets/chengdu_v1.1/scenes/scene_cd2_lantern_festival_bg.png', 0, 84, ['Panda lanterns', '熊猫灯会']],
  ['csst', 'assets/chaoshan_v1.2/scenes/scene_cs1_street_bg.png', 150, 0, ['Chaoshan', '潮汕老街']],
  ['dinner', 'assets/chaoshan_v1.2/scenes/shousui/scene_cs4_shousui_bg.png', 170, 0, ['Family room', '守岁客厅']],
  ['hall', 'assets/minigames_v2.2/hub/scene_fair_bg.png', 170, 40, ['New Year Fair', '年货庙会']],
  ['red', null, 0, 0, ['Red studio', '红色影棚']],
  ['gold', null, 0, 0, ['Lucky gold', '金色福气']],
  ['mint', null, 0, 0, ['Mint dots', '薄荷圆点']],
  ['night', null, 0, 0, ['Fireworks', '烟花夜']]
];
const POSES = [
  ['side', ['Side by side', '并肩']], ['heads', ['Heads together', '头碰头']], ['wow', ['Surprise!', '哇！']], ['peek', ['Peekaboo', '探头']],
  ['close', ['Close-up', '怼脸拍']], ['banner', ['Hold a banner', '举横幅']], ['jump', ['Jump!', '跳起来']], ['hongbao', ['Red envelopes', '拿红包']]
];
const FRAMES = [   // 底色、边线、字色、花样
  { id: 'lantern', n: ['Red lantern', '大红灯笼'], bg: '#B8322A', line: '#F0C04A', ink: '#FCE9B0', deco: 'lantern' },
  { id: 'goat', n: ['Year of the Goat', '羊年'], bg: '#FCEBC8', line: '#C8643A', ink: '#8A2E1C', deco: 'goat' },
  { id: 'film', n: ['Film strip', '胶片'], bg: '#221C1E', line: '#221C1E', ink: '#F6E3C8', deco: 'film' },
  { id: 'porcelain', n: ['Blue and white', '青花'], bg: '#F4F6F2', line: '#2F5C9A', ink: '#2F5C9A', deco: 'cloud' },
  { id: 'night', n: ['Firework night', '烟花夜空'], bg: '#23294F', line: '#E9B95E', ink: '#FCE9B0', deco: 'stars' },
  { id: 'peach', n: ['Peach blossom', '桃花'], bg: '#F7CFCB', line: '#C25A6A', ink: '#8C2F45', deco: 'flower' }
];
const pick = a => a[Math.floor(Math.random() * a.length)];

export class PhotoBoothScene extends MiniScene {
  constructor() { super('PhotoBooth'); }

  init(data) { this.from = (data && data.from) || null; }

  preload() {
    MiniScene.loadCommon(this);
    const im = (k, f) => { if (!this.textures.exists(k)) this.load.image(k, f); };
    const sh = (k, f) => { if (!this.textures.exists(k)) this.load.spritesheet(k, f, { frameWidth: 32, frameHeight: 48 }); };
    PLACES.forEach(([k, f]) => f && im('pb_bg_' + k, f));
    ['smile', 'laugh', 'surprised'].forEach(e => {
      CODES.forEach(c => im(`pb_${c}_${e}`, `assets/g20/portraits/portrait_g20_${c}_${e}.png`));
      im('pb_owner_' + e, `assets/chaoshan_v1.2/portraits/portrait_cs_owner_${e}.png`);
      im('pb_auntie_' + e, `assets/chaoshan_v1.2/portraits/portrait_cs_owner_wife_${e}.png`);
    });
    ['smile', 'wink', 'surprised'].forEach(e => im('pb_mimi_' + e, `assets/beijing_v2.2/portraits/portrait_mimi_${e}.png`));
    CODES.forEach(c => { sh('pb_full_' + c, `assets/npc/g20/npc_g20_${c}.png`); im('gd_h_' + c, `${MG}guandan/heads/head_g20_${c}.png`); });
    sh('pb_full_owner', 'assets/chaoshan_v1.2/npc/npc_cs_owner.png');
    sh('pb_full_auntie', 'assets/chaoshan_v1.2/npc/npc_cs_owner_wife_nodish.png');
    sh('mimi', 'assets/mimi/mimi_sheet.png');
    sh('mimi_newyear', MG + 'mimi/mimi_newyear_sheet.png');
    im('gd_h_mimi', MG + 'guandan/heads/head_mimi.png');
    im('gd_h_left', MG + 'guandan/heads/head_cs_owner.png');
    im('gd_h_right', MG + 'guandan/heads/head_cs_owner_wife.png');
    im('gd_seat_frame', MG + 'guandan/ui/seat_frame.png');
    if (!this.cache.json.exists('data/g20.json')) this.load.json('data/g20.json', 'data/g20.json');
    // 玩家：先用这一趟的，没有就读存档，再没有就用默认的样子
    const pf = this.registry.get('profile') || (loadSave() || {}).profile || {};
    this.look = pf.look && FACE[pf.look.hair] ? pf.look : { hair: 'short', hairColor: 'black', skin: 'medium', coat: 'coral' };
    this.pKey = 'pb_me:' + playerPortraitFile(this.look);
    this.fKey = 'pb_mefull:' + playerFile(this.look);
    im(this.pKey, playerPortraitFile(this.look));
    sh(this.fKey, playerFile(this.look));
  }

  create() {
    this.setup();
    this.scene.bringToTop();
    this.K = Math.max(1, Math.round(this.cfg().R));
    this.faces = {};
    this.outfit = loadRec().outfit;
    const st = this.registry.get('state') || {}, sv = (loadSave() || {}).state || {};
    const flags = { ...(sv.flags || {}), ...(st.flags || {}) };
    this.met = CODES.filter(c => flags['g20-' + c]);
    this.cur = 0;
    this.tab = 0;
    this.frame = 0;
    // 开始就给一组好看的：四种姿势、四座城市，帮过的旅伴排进去
    const g = this.met.slice().sort(() => Math.random() - 0.5);
    this.shots = [
      { who: ['mimi'], pose: 'side', place: 'yuyuan' },
      { who: [g[0] || 'mimi'], pose: 'heads', place: 'gate' },
      { who: [g[1] || 'mimi', ...(g[1] ? ['mimi'] : [])], pose: 'wow', place: 'panda' },
      { who: [g[2] || 'owner', 'mimi'], pose: 'jump', place: 'csst' }
    ];
    // 底：红幕布
    const b = this.add.graphics();
    b.fillStyle(0x6E1F1A, 1).fillRect(0, 0, 640, 360);
    for (let x = 0; x < 640; x += 32) { b.fillStyle(0x7E2821, 1).fillRect(x, 0, 14, 360); b.fillStyle(0x5E1814, 1).fillRect(x + 26, 0, 4, 360); }
    b.fillStyle(0x3E100E, 1).fillRect(0, 0, 640, 46);
    b.fillStyle(0xE9B95E, 1).fillRect(0, 44, 640, 2);
    this.add.rectangle(0, 0, 640, 360, 0, 0).setOrigin(0).setInteractive().setDepth(-1);   // 点击不漏到下面的场景
    this.label(tr(['Photo Booth', '四宫格照相亭']), 320, 23, 16, '#FCE9B0', 'mm', true);
    this.btn([10, 9, 66, 26], tr(['◀ Back', '◀ 返回']), () => this.pickMode(), 0xFCEBC8, '#4A2414');
    // 预览
    this.tex = this.canvasTex('pb_strip', SW, SH);
    this.add.rectangle(SX + 3, SY + 4, SW, SH, 0x2A0C0A, 0.6).setOrigin(0);
    this.preview = this.add.image(SX, SY, 'pb_strip').setOrigin(0).setScale(1 / this.K);
    this.mark = this.add.graphics();
    this.cells = [0, 1, 2, 3].map(i => this.hit([...this.cellXY(i, true), PW, PH], () => { this.cur = i; this.refresh(); }));
    this.panel = this.add.container(0, 0);
    this.key('ESC', () => { if (this.state === 'PICK') this.close(); else if (this.state === 'READY') this.pickMode(); else if (this.state === 'DONE') this.edit(); });
    this.state = 'READY';
    this.refresh();
    logEvent('photobooth', { id: 'open' });
    this.pickMode();
  }

  // ---------- 三种玩法（12/22 vv）：真人自拍 / 和年好人物合拍 / 游戏角色拍 ----------
  pickMode() {
    if (this.pick) return;
    this.state = 'PICK';
    const c = this.pick = this.add.container(0, 0).setDepth(8000);
    const b = this.add.graphics();
    b.fillStyle(0x6E1F1A, 1).fillRect(0, 0, 640, 360);
    for (let x = 0; x < 640; x += 32) { b.fillStyle(0x7E2821, 1).fillRect(x, 0, 14, 360); b.fillStyle(0x5E1814, 1).fillRect(x + 26, 0, 4, 360); }
    b.fillStyle(0x3E100E, 1).fillRect(0, 0, 640, 46).fillStyle(0xE9B95E, 1).fillRect(0, 44, 640, 2);
    c.add([b, this.add.rectangle(0, 0, 640, 360, 0, 0).setOrigin(0).setInteractive()]);
    this.label(tr(['Photo Booth', '年好照相亭']), 320, 23, 16, '#FCE9B0', 'mm', true, c);
    this.label(tr(['Pick how you want to take photos', '想怎么拍？']), 320, 66, 12, '#FCEBC8', 'mm', false, c);
    this.btn([10, 9, 66, 26], tr(['◀ Back', '◀ 返回']), () => this.close(), 0xFCEBC8, '#4A2414', c);
    const cards = [
      ['self', ['Me!', '真人自拍'], ['Use your camera', 'or upload photos.'], ['打开相机，', '或者上传照片']],
      ['friend', ['Me + Nian Hao friends', '和年好人物合拍'], ['Mimi and your buddies', 'pose right next to you.'], ['咩咩和旅伴摆好动作，', '你站在他们旁边']],
      ['game', ['Game characters', '游戏角色拍'], ['Your traveler and', 'friends. No camera.'], ['你的旅行者和朋友们，', '不用相机']]
    ];
    cards.forEach(([id, n, d, dz], i) => {
      const x = 26 + i * 200, w = 188, y = 88, h = 232;
      const g = this.add.graphics();
      g.fillStyle(0x3E100E, 1).fillRoundedRect(x, y + 3, w, h, 10).fillStyle(0xFCEBC8, 1).fillRoundedRect(x, y, w, h, 10).lineStyle(2, 0xC8963C, 1).strokeRoundedRect(x + 5, y + 5, w - 10, h - 10, 7);
      g.fillStyle(0x1C1211, 1).fillRect(x + 24, y + 20, 140, 118);
      c.add(g);
      const cx = x + 94, base = y + 138, me = k => { const p = this.add.image(cx + k, base, this.pKey).setOrigin(0.5, 1); c.add(p); return p; };
      const bg = this.add.graphics(); c.add(bg);
      if (id === 'self') {
        bg.fillStyle(0xBFD8E0, 1).fillRect(x + 27, y + 23, 134, 115).fillStyle(0x7E95A0, 1).fillCircle(cx, y + 74, 24).fillRoundedRect(cx - 38, y + 104, 76, 34, { tl: 18, tr: 18, bl: 0, br: 0 });
        bg.lineStyle(3, 0xFFFFFF, 0.95); [[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]].forEach(([a, e, sx, sy]) => { const px = x + 34 + a * 120, py = y + 30 + e * 100; bg.lineBetween(px, py, px + 12 * sx, py).lineBetween(px, py, px, py + 12 * sy); });
      } else if (id === 'friend') {
        bg.fillStyle(0xF2D9C2, 1).fillRect(x + 27, y + 23, 134, 115).fillStyle(0xA98C7C, 1).fillCircle(cx + 34, y + 78, 22).fillRoundedRect(cx + 1, y + 106, 66, 32, { tl: 16, tr: 0, bl: 0, br: 0 });
        c.add(this.add.image(cx - 26, base, 'pb_mimi_wink').setOrigin(0.5, 1).setScale(0.9));
      } else {
        const s = this.src('pb_bg_yuyuan'); void s;
        c.add(this.add.image(x + 27 - 100 * 0.5, y + 23, 'pb_bg_yuyuan').setOrigin(0).setScale(0.5).setCrop(100, 40, 268, 230).setY(y + 23 - 20));
        me(-28); c.add(this.add.image(cx + 30, base, 'pb_mimi_smile').setOrigin(0.5, 1).setScale(0.8));
      }
      this.label(tr(n), cx, y + 158, 12, '#8A2E1C', 'mm', true, c);
      (ZH() ? dz : d).forEach((t, k) => this.label(t, cx, y + 180 + k * 15, 10, '#7A4224', 'mm', false, c));
      this.hit([x, y, w, h], () => this.choose(id), c);
    });
    this.label(tr(['Photos stay on your own device. Nothing is uploaded.', '照片只留在你自己的设备上，不会上传。']), 320, 342, 10, '#F6D9A8', 'mm', false, c);
  }
  choose(id) {
    logEvent('photobooth', { id: 'mode', detail: id });
    if (id === 'game') { this.pick.destroy(); this.pick = null; this.state = 'READY'; return; }
    if (this.camOpen) return;
    this.camOpen = true;
    this.state = 'CAMERA';
    // 网页层上的点击 Phaser 也收得到（它听整个窗口），会按到底下的按钮：开着的时候先关掉游戏的输入
    const inp = this.game.input, kb = this.input.keyboard;
    inp.enabled = false; kb.enabled = false;
    const back = () => { this.camOpen = false; this.cam = null; this.state = 'PICK'; setTimeout(() => { inp.enabled = true; kb.enabled = true; }, 120); };
    openCameraBooth({ mode: id, met: this.met, play: n => sfx(this, n), log: d => logEvent('photobooth', { id: d, detail: id }), onClose: back })
      .then(h => { this.cam = h; }, () => { back(); this.toast(tr(['The booth didn\'t load. Please try again.', '照相亭没加载出来，请再试一次。'])); });
  }

  // ---------- 小零件 ----------
  canvasTex(key, w, h) {
    if (this.textures.exists(key)) this.textures.remove(key);
    return this.textures.createCanvas(key, w * this.K, h * this.K);
  }
  label(text, x, y, size, color, anchor = 'mm', bold = false, layer) {
    const o = this.T({ text, x, y, size, color, anchor, bold });
    if (layer) o.forEach(k => layer.add(k));
    return o;
  }
  btn(r, text, fn, col = 0xF0C04A, ink = '#4A2414', layer, size = 12) {
    const g = this.add.graphics();
    g.fillStyle(0x3E100E, 1).fillRoundedRect(r[0], r[1] + 2, r[2], r[3], 6);
    g.fillStyle(col, 1).fillRoundedRect(r[0], r[1], r[2], r[3], 6);
    if (layer) layer.add(g);
    this.label(text, r[0] + r[2] / 2, r[1] + r[3] / 2, size, ink, 'mm', true, layer);
    return this.hit(r, fn, layer);
  }
  toast(text) {
    if (this.tip) this.tip.destroy();
    const c = this.add.container(0, 0).setDepth(6000);
    const t = this.T({ text, x: 320, y: 344, size: 12, color: '#FCEBC8', anchor: 'mm', bold: true });
    const w = Math.ceil(t[0].width) + 24;
    const g = this.add.graphics();
    g.fillStyle(0x2A0C0A, 0.95).fillRoundedRect(320 - w / 2, 332, w, 24, 6);
    c.add(g); t.forEach(o => c.add(o));
    this.tip = c;
    this.later(1800, () => { if (this.tip === c) { c.destroy(); this.tip = null; } });
  }
  cellXY(i, screen) {
    const x = PAD + (i % 2) * (PW + GAP), y = PAD + (i > 1 ? PH + GAP : 0);
    return screen ? [SX + x, SY + y] : [x, y];
  }
  nameOf(w) {
    if (w === 'mimi') return tr(['Mimi', '咩咩']);
    if (w === 'owner') return tr(['Owner', '老板']);
    if (w === 'auntie') return tr(['Auntie', '老板娘']);
    const n = ((this.cache.json.get('data/g20.json') || {}).npcs || []).find(k => k.id === 'g20-' + w);
    return n ? tr([n.name.en, n.name.zh]) : w;
  }
  close() {
    this.scene.stop();
    if (this.from) this.scene.resume(this.from);
  }

  // ---------- 右边选单 ----------
  refresh() {
    this.drawStrip(this.tex.getContext(), this.K);
    this.tex.refresh();
    const [mx, my] = this.cellXY(this.cur, true);
    this.mark.clear().lineStyle(3, 0xFFE27A, 1).strokeRect(mx - 1, my - 1, PW + 2, PH + 2);
    const c = this.panel;
    c.removeAll(true);
    const g = this.add.graphics();
    g.fillStyle(0x3E100E, 1).fillRoundedRect(RX - 3, RY + 21, RW + 6, 216, 8);
    g.fillStyle(0xFCEBC8, 1).fillRoundedRect(RX, RY + 24, RW, 210, 6);
    c.add(g);
    [['Who', '和谁拍'], ['Pose', '姿势'], ['Place', '地点'], ['Frame', '相框']].forEach((t, i) => {
      const x = RX + 2 + i * 68, on = i === this.tab;
      const k = this.add.graphics();
      k.fillStyle(on ? 0xFCEBC8 : 0xC8963C, 1).fillRoundedRect(x, RY, 64, on ? 28 : 22, { tl: 6, tr: 6, bl: 0, br: 0 });
      c.add(k);
      this.label(tr(t), x + 32, RY + 12, 12, on ? '#8A2E1C' : '#4A2414', 'mm', true, c);
      this.hit([x, RY, 64, 24], () => { this.tab = i; this.refresh(); }, c);
    });
    const s = this.shots[this.cur];
    const head = this.tab === 3 ? tr(['One frame for all four', '整张共用一个相框'])
      : (ZH() ? `第 ${this.cur + 1} 张` : `Photo ${this.cur + 1}`) + (this.tab === 0 ? tr([': pick up to 2 friends', '：最多选两位']) : tr([' (tap a photo to switch)', '（点左边换一张）']));
    this.label(head, RX + 10, RY + 38, 10, '#7A4224', 'lm', false, c);
    if (this.tab === 0 || this.tab === 2) {
      this.btn([RX + RW - 78, RY + 29, 70, 18], tr(['Use for all', '四张都用']), () => {
        this.shots.forEach(k => { if (this.tab === 0) k.who = s.who.slice(); else k.place = s.place; });
        this.refresh();
      }, 0xE2C28C, '#4A2414', c, 10);
    }
    [this.whoTab, this.poseTab, this.placeTab, this.frameTab][this.tab].call(this, c, s);
    this.btn([RX, 302, 100, 30], tr(['Surprise me', '随便来一组']), () => this.shuffle(), 0xF6D9A8, '#4A2414', c);
    this.btn([RX + 110, 302, RW - 110, 30], tr(['Take photos!', '开拍！']), () => this.shoot(), 0xF0C04A, '#5A1A12', c, 14);
  }
  // 一格；on = 选中
  cell(c, x, y, w, h, on, fn) {
    const g = this.add.graphics();
    g.fillStyle(on ? 0xF7D58A : 0xF1DDBB, 1).fillRoundedRect(x, y, w, h, 5);
    g.lineStyle(2, on ? 0xB8322A : 0xD9B988, 1).strokeRoundedRect(x, y, w, h, 5);
    c.add(g);
    this.hit([x, y, w, h], fn, c);
  }
  whoTab(c, s) {
    const list = ['mimi', 'owner', 'auntie', 'solo', ...CODES];
    list.forEach((w, i) => {
      const x = RX + 6 + (i % 4) * 66, y = RY + 50 + Math.floor(i / 4) * 61, locked = CODES.includes(w) && !this.met.includes(w);
      const on = w === 'solo' ? !s.who.length : s.who.includes(w);
      this.cell(c, x, y, 62, 57, on, () => {
        if (locked) return this.toast(ZH() ? `旅途中先帮帮${this.nameOf(w)}，就能一起拍！` : `Help ${this.nameOf(w)} on your trip first!`);
        if (w === 'solo') s.who = [];
        else if (on) s.who = s.who.filter(k => k !== w);
        else s.who = [...s.who, w].slice(-2);
        this.refresh();
      });
      if (w === 'solo') {
        const hd = this.portrait('me', 'smile');
        const k = 'pb_solo';
        if (!this.textures.exists(k)) { const t = this.textures.createCanvas(k, 40, 40); const q = t.getContext(); q.imageSmoothingEnabled = false; const f = FACE[this.look.hair]; q.drawImage(hd, 11, Math.max(0, f[0][4] - 32), 60, 60, 0, 0, 40, 40); t.refresh(); }
        c.add(this.add.image(x + 11, y + 2, k).setOrigin(0));
      } else {
        const im = this.add.image(x + 11, y + 2, 'gd_h_' + ({ owner: 'left', auntie: 'right' }[w] || w)).setOrigin(0);
        if (locked) im.setTintFill(0xCDAA82);
        c.add(im);
      }
      this.label(w === 'solo' ? tr(['Just me', '我自己']) : locked ? '?' : this.nameOf(w), x + 31, y + 49, 10, locked ? '#9C8B74' : '#4A2414', 'mm', true, c);
    });
  }
  // 小预览图（按当前这张的设定，只换一样）
  thumb(c, i, x, y, w, h, shot) {
    const key = 'pb_th_' + i;
    if (!this.thumbs) this.thumbs = {};
    const t = this.canvasTex(key, w, h);
    const q = t.getContext();
    q.save(); q.scale(this.K * w / PW, this.K * h / PH);
    this.drawPhoto(q, shot);
    q.restore();
    t.refresh();
    c.add(this.add.image(x, y, key).setOrigin(0).setScale(1 / this.K));
  }
  poseTab(c, s) {
    POSES.forEach(([id, n], i) => {
      const x = RX + 6 + (i % 4) * 66, y = RY + 52 + Math.floor(i / 4) * 88;
      this.cell(c, x, y, 62, 82, s.pose === id, () => { s.pose = id; this.refresh(); });
      this.thumb(c, i, x + 3, y + 5, 56, 42, { ...s, pose: id });
      const w = ZH() ? [n[1]] : n[0].split(' ').reduce((a, k) => { const l = a[a.length - 1]; if (l && (l + ' ' + k).length <= 9) a[a.length - 1] = l + ' ' + k; else a.push(k); return a; }, []);
      w.forEach((k, j) => this.label(k, x + 31, y + 64 + (j - (w.length - 1) / 2) * 12, 10, '#4A2414', 'mm', true, c));
    });
  }
  placeTab(c, s) {
    PLACES.forEach(([id, , , , n], i) => {
      const x = RX + 6 + (i % 4) * 66, y = RY + 50 + Math.floor(i / 4) * 61;
      this.cell(c, x, y, 62, 57, s.place === id, () => { s.place = id; this.refresh(); });
      this.thumb(c, i, x + 5, y + 3, 52, 39, { who: null, place: id });
      const t = this.label(tr(n), x + 31, y + 49, 10, '#4A2414', 'mm', false, c)[0];
      if (t.width > 60) t.setScale(60 / t.width, 1);
    });
  }
  frameTab(c) {
    FRAMES.forEach((f, i) => {
      const x = RX + 6 + (i % 3) * 88, y = RY + 52 + Math.floor(i / 3) * 90;
      this.cell(c, x, y, 84, 84, this.frame === i, () => { this.frame = i; this.refresh(); });
      const key = 'pb_th_' + i, w = 72, h = Math.round(72 * SH / SW);
      const t = this.canvasTex(key, w, h), q = t.getContext();
      this.drawStrip(q, this.K * w / SW, i);
      t.refresh();
      c.add(this.add.image(x + 6, y + 5, key).setOrigin(0).setScale(1 / this.K));
      this.label(tr(f.n), x + 42, y + 74, 10, '#4A2414', 'mm', true, c);
    });
  }

  shuffle() {
    const all = ['mimi', 'owner', 'auntie', ...this.met];
    const mix = a => a.slice().sort(() => Math.random() - 0.5);
    const ps = mix(POSES), pl = mix(PLACES);
    this.shots = [0, 1, 2, 3].map(i => ({ who: mix(all).slice(0, Math.random() < 0.4 ? 2 : 1), pose: ps[i][0], place: pl[i][0] }));
    this.frame = Math.floor(Math.random() * FRAMES.length);
    sfx(this, 'sfx_card_flip');
    this.refresh();
  }

  // ---------- 开拍：3、2、1，闪四下，一张一张出来 ----------
  shoot() {
    if (this.state !== 'READY') return;
    this.state = 'SHOOTING';
    this.mark.clear();
    this.panel.setVisible(false);
    const cover = [0, 1, 2, 3].map(i => { const [x, y] = this.cellXY(i, true); return this.add.rectangle(x, y, PW, PH, 0x2A1C1A).setOrigin(0).setDepth(10); });
    const num = this.label('3', RX + RW / 2, 170, 48, '#FCE9B0', 'mm', true);
    const say = this.label(tr(['Look at the camera!', '看镜头！']), RX + RW / 2, 230, 14, '#FCEBC8', 'mm', true);
    ['3', '2', '1'].forEach((n, i) => this.later(650 * i, () => { num.forEach(o => o.setText(n)); sfx(this, 'sfx_countdown'); }));
    cover.forEach((r, i) => this.later(1950 + i * 700, () => {
      num.forEach(o => o.setText(`${i + 1} / 4`));
      say.forEach(o => o.setText(tr([['Cheese!', 'One more!', 'So cute!', 'Baa!'], ['茄子！', '再来一张！', '好可爱！', '咩！']])[i]));
      r.destroy();
      sfx(this, 'sfx_camera');
      const f = this.add.rectangle(0, 0, 640, 360, 0xFFFFFF, 0.85).setOrigin(0).setDepth(5000);
      this.tweens.add({ targets: f, alpha: 0, duration: 260, onComplete: () => f.destroy() });
    }));
    this.later(1950 + 4 * 700 + 200, () => { num.concat(say).forEach(o => o.destroy()); this.done(); });
  }
  done() {
    this.state = 'DONE';
    sfx(this, 'sfx_photo_print');
    logEvent('photobooth', { id: 'shot', detail: FRAMES[this.frame].id });
    const c = this.add.container(0, 0);
    this.doneUi = c;
    this.label(tr(['Your photos are ready!', '照片洗好啦！']), RX + RW / 2, 110, 16, '#FCE9B0', 'mm', true, c);
    this.label(tr(['They stay on your own device.', '照片只存在你自己的电脑里。']), RX + RW / 2, 134, 10, '#F6D9A8', 'mm', false, c);
    this.btn([RX + 46, 160, 180, 36], tr(['Save picture', '保存图片']), () => this.save(), 0xF0C04A, '#5A1A12', c, 14);
    this.btn([RX + 46, 208, 180, 30], tr(['Change something', '再改改']), () => this.edit(), 0xF6D9A8, '#4A2414', c);
    this.btn([RX + 46, 250, 180, 30], tr(['Done', '完成']), () => this.close(), 0xF6D9A8, '#4A2414', c);
  }
  edit() {
    if (this.doneUi) { this.doneUi.destroy(); this.doneUi = null; }
    this.panel.setVisible(true);
    this.state = 'READY';
    this.refresh();
  }
  save() {
    const cv = document.createElement('canvas');
    cv.width = SW * 4; cv.height = SH * 4;
    this.drawStrip(cv.getContext('2d'), 4);
    const a = document.createElement('a');
    a.href = cv.toDataURL('image/png');
    a.download = 'nianhao-photo-booth.png';
    document.body.appendChild(a); a.click(); a.remove();
    this.toast(tr(['Saved!', '已保存！']));
  }

  // =====================================================================
  // 画图（全部用 2D canvas；单位是游戏像素）
  // =====================================================================
  src(key, frame) {   // 贴图 → [img, sx, sy, w, h]
    const f = this.textures.get(key).get(frame);
    return [f.source.image, f.cutX, f.cutY, f.cutWidth, f.cutHeight];
  }
  // 一个人的半身像；face：smile / laugh / wink / wow
  portrait(who, face) {
    const id = who + face;
    if (this.faces[id]) return this.faces[id];
    let key;
    if (who === 'me') key = this.pKey;
    else if (who === 'mimi') key = 'pb_mimi_' + ({ wow: 'surprised', laugh: 'smile' }[face] || face);
    else key = `pb_${who}_` + ({ wow: 'surprised', wink: 'laugh' }[face] || face);
    const [im, sx, sy, w, h] = this.src(key);
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const q = cv.getContext('2d', { willReadFrequently: true });
    q.drawImage(im, sx, sy, w, h, 0, 0, w, h);
    if (who === 'me' && face !== 'smile') this.playerFace(q, face);
    return (this.faces[id] = cv);
  }
  playerFace(q, face) {
    const [[ax, bx, cx, dx, y0, y1], [mx, nx, m0, m1]] = FACE[this.look.hair];
    const at = (x, y) => { const p = q.getImageData(x, y, 1, 1).data; return `rgb(${p[0]},${p[1]},${p[2]})`; };
    const skin = at(41, y0 + 3), dark = at(bx, y1 - 1);
    const shut = (x0, x1) => {   // 眯眼笑：把眼睛盖掉，画一道「^」
      q.fillStyle = skin; q.fillRect(x0 - 1, y0, x1 - x0 + 3, y1 - y0 + 1);
      q.fillStyle = dark;
      const m = (x0 + x1) / 2, y = Math.round((y0 + y1) / 2) - 1;
      for (let x = x0 - 1; x <= x1 + 1; x++) q.fillRect(x, y + Math.max(0, Math.round((Math.abs(x - m) - 1) * 0.9)), 1, 2);
    };
    if (face === 'laugh') { shut(ax, bx); shut(cx, dx); }
    if (face === 'wink') shut(cx, dx);
    if (face === 'laugh' || face === 'wow') {
      const w = face === 'laugh' ? 10 : 6, h = face === 'laugh' ? 6 : 8, x = Math.round((mx + nx + 1 - w) / 2), y = m0 - (face === 'wow' ? 1 : 0);
      q.fillStyle = skin; q.fillRect(mx - 1, m0 - 1, nx - mx + 3, m1 - m0 + 2);
      q.fillStyle = dark; q.fillRect(x, y, w, h - 1); q.fillRect(x + 1, y + h - 1, w - 2, 1);
      if (face === 'wow') q.fillStyle = skin, q.fillRect(x, y, 1, 1), q.fillRect(x + w - 1, y, 1, 1);
      q.fillStyle = '#C8524A'; q.fillRect(x + 2, y + h - 4, w - 4, 3);
      if (face === 'laugh') { q.fillStyle = '#FFF6EC'; q.fillRect(x + 1, y + 1, w - 2, 1); }
    }
  }

  drawStrip(q, k, fi = this.frame) {
    const F = FRAMES[fi];
    q.save();
    q.setTransform(k, 0, 0, k, 0, 0);
    q.imageSmoothingEnabled = false;
    q.fillStyle = F.bg; q.fillRect(0, 0, SW, SH);
    this.drawDeco(q, F);
    [0, 1, 2, 3].forEach(i => {
      const [x, y] = this.cellXY(i);
      q.fillStyle = F.line; q.fillRect(x - 2, y - 2, PW + 4, PH + 4);
      q.save();
      q.beginPath(); q.rect(x, y, PW, PH); q.clip();
      q.translate(x, y);
      this.drawPhoto(q, this.shots[i]);
      q.restore();
    });
    // 底下一行字
    q.fillStyle = F.ink; q.textAlign = 'center'; q.textBaseline = 'middle';
    q.font = `16px ${this.FONT}`;
    q.fillText('年好！ Nian Hao!', SW / 2, SH - FOOT / 2 - 5);
    q.font = `10px ${this.FONT}`;
    q.fillText('Spring Festival 2027', SW / 2, SH - 9);
    q.restore();
  }

  // 相框花样（代码画的小图案）
  drawDeco(q, F) {
    const R = (c, x, y, w, h) => { q.fillStyle = c; q.fillRect(x, y, w, h); };
    const fy = SH - FOOT + 4;
    if (F.deco === 'lantern') {
      R('#8E2019', 0, 0, SW, 4); R('#8E2019', 0, SH - 4, SW, 4); R('#8E2019', 0, 0, 4, SH); R('#8E2019', SW - 4, 0, 4, SH);
      [26, 58, SW - 72, SW - 40].forEach(x => {
        R('#F0C04A', x + 5, fy - 2, 4, 3); R('#E8542F', x + 1, fy + 1, 12, 14); R('#E8542F', x - 1, fy + 4, 16, 8); R('#F98E4E', x + 3, fy + 3, 2, 10); R('#F0C04A', x + 4, fy + 15, 6, 2); R('#F0C04A', x + 6, fy + 17, 2, 6);
      });
    }
    if (F.deco === 'goat') {
      for (let y = 4; y < SH; y += 12) for (let x = 4 + (y / 12 % 2 | 0) * 6; x < SW; x += 12) R('#F3D9A6', x, y, 2, 2);
      [40, SW - 62].forEach(x => { const h = this.src('gd_h_mimi'); q.drawImage(h[0], h[1] + 2, h[2] + 2, 36, 30, x - 6, fy - 3, 36, 30); });
    }
    if (F.deco === 'film') {
      for (let x = 5; x < SW; x += 13) { R('#F6E3C8', x, 3, 7, 5); R('#F6E3C8', x, SH - 7, 7, 4); }
    }
    if (F.deco === 'cloud') {
      q.strokeStyle = '#2F5C9A'; q.lineWidth = 1; q.strokeRect(3.5, 3.5, SW - 7, SH - 7); q.strokeRect(5.5, 5.5, SW - 11, SH - 11);
      [34, SW - 74].forEach(x => { [[0, 8, 40, 3], [4, 4, 10, 4], [14, 0, 14, 4], [28, 4, 8, 4], [6, 13, 28, 2]].forEach(r => R('#6F97CC', x + r[0], fy + 4 + r[1], r[2], r[3])); });
    }
    if (F.deco === 'stars') {
      for (let i = 0; i < 90; i++) { const x = (i * 97) % SW, y = (i * 61) % SH; R(['#FCE9B0', '#9ED8FF', '#E98A6A'][i % 3], x, y, i % 4 ? 1 : 2, i % 4 ? 1 : 2); }
      [[48, fy + 11], [SW - 48, fy + 11]].forEach(([x, y], j) => this.burst(q, x, y, 11, j ? '#F0C04A' : '#F27C5A'));
    }
    if (F.deco === 'flower') {
      [[30, fy + 6], [58, fy + 15], [84, fy + 5], [SW - 34, fy + 6], [SW - 60, fy + 15], [SW - 86, fy + 5], [5, 5], [SW - 6, 5], [5, 126], [SW - 6, 126]].forEach(([x, y]) => {
        [[0, -3], [3, -1], [2, 3], [-2, 3], [-3, -1]].forEach(([a, b]) => R('#E98A9A', x + a - 1, y + b - 1, 3, 3)); R('#F0C04A', x - 1, y - 1, 2, 2);
      });
    }
  }
  burst(q, x, y, r, c) {
    q.fillStyle = c;
    for (let a = 0; a < 12; a++) for (let d = r * 0.35; d <= r; d += 3) q.fillRect(Math.round(x + Math.cos(a * Math.PI / 6) * d), Math.round(y + Math.sin(a * Math.PI / 6) * d), 1.5, 1.5);
  }

  drawPlace(q, id) {
    const p = PLACES.find(k => k[0] === id) || PLACES[0];
    if (p[1]) { const s = this.src('pb_bg_' + id); return q.drawImage(s[0], s[1] + p[2], s[2] + p[3], 300, 224, 0, 0, PW, PH); }
    const R = (c, x, y, w, h) => { q.fillStyle = c; q.fillRect(x, y, w, h); };
    if (id === 'red') { R('#C23A2E', 0, 0, PW, PH); for (let x = 0; x < PW; x += 15) { R('#CF4A3A', x, 0, 7, PH); R('#A82C24', x + 12, 0, 2, PH); } }
    if (id === 'gold') { R('#F2C75C', 0, 0, PW, PH); for (let a = 0; a < 16; a += 2) { q.fillStyle = '#F8D97E'; q.beginPath(); q.moveTo(75, 70); q.lineTo(75 + 200 * Math.cos(a * Math.PI / 8), 70 + 200 * Math.sin(a * Math.PI / 8)); q.lineTo(75 + 200 * Math.cos((a + 1) * Math.PI / 8), 70 + 200 * Math.sin((a + 1) * Math.PI / 8)); q.fill(); } }
    if (id === 'mint') { R('#A9D8C2', 0, 0, PW, PH); for (let y = 0; y < PH; y += 14) for (let x = (y / 14 % 2) * 7; x < PW; x += 14) R('#D8F0E2', x + 2, y + 2, 4, 4); }
    if (id === 'night') { R('#1E2448', 0, 0, PW, PH); for (let i = 0; i < 40; i++) R('#8E98C8', (i * 37) % PW, (i * 23) % PH, 1, 1); [[24, 24, 18, '#F27C5A'], [122, 20, 16, '#F0C04A'], [76, 14, 12, '#9ED8FF'], [136, 62, 10, '#F7A8B8'], [12, 66, 10, '#F0C04A']].forEach(b => this.burst(q, ...b)); }
  }

  // 一张照片
  drawPhoto(q, s) {
    q.save();
    q.imageSmoothingEnabled = false;
    q.beginPath(); q.rect(0, 0, PW, PH); q.clip();
    this.drawPlace(q, s.place);
    if (s.who) this['pose_' + s.pose](q, s.who);
    q.restore();
  }
  // 放一个半身像：cx 是中心、b 是底边（可以超出照片）；deg 倾斜（绕底边中心）、k 倍数
  put(q, who, face, cx, b, deg = 0, k = 1) {
    const im = this.portrait(who, face);
    q.save();
    q.translate(cx, b);
    if (deg) q.rotate(deg * Math.PI / 180);
    q.drawImage(im, Math.round(-im.width * k / 2), Math.round(-im.height * k), im.width * k, im.height * k);
    q.restore();
  }
  // 站位：一个人在中间；两个人左右；三个人玩家在前面中间
  spots(n) { return n === 1 ? [[75, 126]] : n === 2 ? [[42, 128], [108, 128]] : [[75, 134], [27, 118], [123, 118]]; }
  row(q, who, face, over = {}) {
    const p = ['me', ...who], sp = this.spots(p.length);
    p.map((w, i) => i).sort((a, b) => b - a).forEach(i => this.put(q, p[i], (i ? over.friend : over.me) || face, sp[i][0] + (over.dx ? over.dx(i, p.length) : 0), sp[i][1] + (over.dy || 0), over.deg ? over.deg(i, p.length) : 0));
  }
  heart(q, x, y, c = '#E8483C') {
    q.fillStyle = '#7A1E14'; [[1, -1, 4, 1], [7, -1, 4, 1], [-1, 1, 14, 4], [0, 0, 12, 6], [1, 6, 10, 2], [3, 8, 6, 2], [5, 10, 2, 1]].forEach(r => q.fillRect(x + r[0], y + r[1], r[2], r[3]));
    q.fillStyle = c; [[1, 0, 4, 2], [7, 0, 4, 2], [0, 2, 12, 3], [1, 5, 10, 1], [2, 6, 8, 1], [4, 7, 4, 1], [5, 8, 2, 1]].forEach(r => q.fillRect(x + r[0], y + r[1], r[2], r[3]));
    q.fillStyle = '#FFD9CF'; q.fillRect(x + 2, y + 2, 2, 1);
  }

  pose_side(q, who) { this.row(q, who, 'smile', { me: 'smile' }); }
  pose_heads(q, who) {
    this.row(q, who, 'laugh', { deg: (i, n) => (n === 1 ? 6 : i === 0 ? (n === 2 ? 9 : 0) : (i === 1 && n === 3 ? 10 : -9)), dx: (i, n) => (n === 2 ? (i ? 2 : -2) : 0) });
    this.heart(q, 69, 6); this.heart(q, 54, 14, '#F27C8A'); this.heart(q, 84, 14, '#F27C8A');
  }
  pose_wow(q, who) {
    q.fillStyle = '#FFF3C4';
    for (let a = 0; a < 18; a++) { const t = a * Math.PI / 9 + 0.1; q.beginPath(); q.moveTo(75 + Math.cos(t) * 58, 60 + Math.sin(t) * 46); q.lineTo(75 + Math.cos(t - 0.05) * 130, 60 + Math.sin(t - 0.05) * 130); q.lineTo(75 + Math.cos(t + 0.05) * 130, 60 + Math.sin(t + 0.05) * 130); q.fill(); }
    this.row(q, who, 'wow');
    [[70, 4], [78, 4]].forEach(([x, y]) => { q.fillStyle = '#7A1E14'; q.fillRect(x - 1, y - 1, 5, 14); q.fillStyle = '#F0C04A'; q.fillRect(x, y, 3, 8); q.fillRect(x, y + 10, 3, 2); });
  }
  pose_peek(q, who) {
    if (who[1]) this.put(q, who[1], 'wow', 12, 104, 24);
    this.put(q, 'me', who.length ? 'wink' : 'laugh', who.length ? 70 : 34, who.length ? 130 : 128, who.length ? 0 : 16);
    if (who[0]) this.put(q, who[0], 'laugh', 150, 126, -26);
  }
  pose_close(q, who) {
    if (who[1]) this.put(q, who[1], 'laugh', 74, 100);
    if (who[0]) this.put(q, who[0], 'laugh', 118, 122, 5);
    this.put(q, 'me', 'wink', who.length ? 40 : 75, who.length ? 168 : 172, who.length ? -5 : 0, 1.5);
  }
  pose_banner(q, who) {
    this.row(q, who, 'laugh', { dy: -14 });
    const R = (c, x, y, w, h) => { q.fillStyle = c; q.fillRect(x, y, w, h); };
    R('#5A1210', 9, 81, 132, 27); R('#D13A2C', 11, 83, 128, 23); q.strokeStyle = '#F0C04A'; q.lineWidth = 1; q.strokeRect(13.5, 85.5, 123, 18);
    R('#7A4A26', 6, 77, 4, 35); R('#7A4A26', 140, 77, 4, 35);
    q.fillStyle = '#FCE9B0'; q.font = `16px ${this.FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle';
    q.fillText('新 年 快 乐', 75, 95);
  }
  pose_jump(q, who) {
    const p = ['me', ...who], xs = p.length === 1 ? [75] : p.length === 2 ? [46, 104] : [75, 28, 122];
    const hop = [0, 12, 6];
    const cols = ['#F0C04A', '#E8483C', '#FCEBC8', '#7FC8A9'];
    for (let i = 0; i < 34; i++) { q.fillStyle = cols[i % 4]; q.fillRect((i * 47) % PW, (i * 29) % 70, i % 3 ? 2 : 3, i % 3 ? 3 : 2); }
    p.forEach((w, i) => {
      const key = w === 'me' ? this.fKey : w === 'mimi' ? (this.outfit ? 'mimi_newyear' : 'mimi') : 'pb_full_' + w;
      const f = this.src(key, 0), y = 2 + hop[i];
      q.fillStyle = 'rgba(30,14,10,0.35)'; q.fillRect(xs[i] - 16, 105, 32, 3); q.fillRect(xs[i] - 12, 104, 24, 5);
      q.save();
      q.translate(xs[i], y + 48);
      q.rotate((i === 0 ? -5 : i === 1 ? 6 : -7) * Math.PI / 180);
      q.drawImage(f[0], f[1], f[2], 32, 48, -32, -48, 64, 96);
      q.restore();
      q.fillStyle = '#FFF6DC'; [-14, 0, 12].forEach((dx, j) => q.fillRect(xs[i] + dx, y + 98 - (j % 2) * 2, 2, 5));
    });
  }
  pose_hongbao(q, who) {
    this.row(q, who, 'laugh', { dy: -14 });
    const n = who.length + 1, xs = n === 1 ? [75] : n === 2 ? [42, 108] : [75, 26, 124];
    xs.forEach((x, i) => {
      const R = (c, a, b, w, h) => { q.fillStyle = c; q.fillRect(x - 10 + a, 83 + b, w, h); };
      R('#5A1210', -1, -1, 22, 30); R('#D8392B', 0, 0, 20, 28); R('#B82A20', 0, 0, 20, 7); R('#F0C04A', 0, 7, 20, 1); R('#F0C04A', 6, 10, 8, 8); R('#D8392B', 9, 13, 2, 2); R('#F0C04A', 5, 21, 10, 1); R('#F0C04A', 7, 23, 6, 1);
    });
  }
}
