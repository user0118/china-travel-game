import { logEvent, downloadLog, clearLog, logCount } from './playlog.js';
import { music, TITLE_BGM } from './audio.js';
// 开始界面（B 的 title_v1）
//   放在哪：序章空姐叫醒之后、进第 1 章上海之前（B 12/14 定）；有存档时，打开网页也先到这里
//   按钮：Start Journey（开始旅程）/ Continue（读存档，没有就变灰）/ Settings（声音、中文字幕）/ EN·中文
//   坐标、图层顺序、可点范围全照 title_v1_layout.json；字由代码用 Fusion Pixel 写

import { loadSave, clearSave, loadSettings, saveSettings, applySettings } from './save.js';

const DIR = 'assets/title_v1/';

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  init(data) {
    this.mode = (data && data.mode) || 'boot';      // new：第一次打开；boot：有存档时打开；prologue：（旧）序章刚结束
    if (this.mode !== 'prologue') this.registry.set('titleMode', this.mode);   // 从庙会回开始界面时用
    this.next = (data && data.next) || 'sh-border';
    this.busy = false;
    this.panel = null;
  }

  preload() {
    if (!this.cache.json.exists('title_layout')) this.load.json('title_layout', DIR + 'title_v1_layout.json');
    if (!this.textures.exists('ttl_fair_icon')) this.load.image('ttl_fair_icon', 'assets/minigames_v2.2/nian/tools/icon_lantern.png');
    ['title_bg', 'logo_200', 'btn_main_normal', 'btn_main_hover', 'btn_main_pressed', 'btn_small_normal', 'btn_small_hover', 'btn_small_pressed', 'chip_lang', 'bottom_ornament_ends']
      .forEach(n => { if (!this.textures.exists('ttl_' + n)) this.load.image('ttl_' + n, DIR + 'ui/' + n + '.png'); });
  }

  create() {
    const cfg = this.registry.get('cfg');
    this.R = cfg.R; this.FONT = cfg.font;
    music(this, TITLE_BGM);   // 开始界面：笛子新年曲（C 12/19）
    this.cameras.main.setZoom(this.R).centerOn(320, 180);
    this.L = this.cache.json.get('title_layout');
    if (!this.registry.get('state')) this.registry.set('state', { flags: {}, guesses: {}, badges: [], cards: [], hud: { date: '', goal: '' }, lang: 'en', showZh: false });
    this.set = loadSettings();
    applySettings(this.game, this.set);
    this.save = loadSave();
    const canContinue = this.mode === 'boot' && !!this.save;

    const lay = this.L.layers;
    const img = k => this.add.image(lay[k].xy[0], lay[k].xy[1], 'ttl_' + lay[k].file.replace(/^ui\//, '').replace(/\.png$/, '')).setOrigin(0);
    this.L.draw_order.forEach(k => { this['im_' + k] = img(k); });
    this.texts = this.L.text.map(t => this.label(t));

    // 徽章轻轻上下浮动
    this.tweens.add({ targets: this.im_logo, y: lay.logo.xy[1] + 3, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    this.button('main', () => this.start());
    this.button('cont', () => this.cont(), !canContinue);
    this.button('sett', () => this.openSettings());
    const chip = this.L.hitboxes.chip;
    this.add.rectangle(chip[0], chip[1], chip[2], chip[3], 0, 0).setOrigin(0).setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.toggleLang());
    this.updateChip();
    this.fairButton();

    if (!canContinue) this.texts[1].forEach(o => o.setAlpha(0.45));
    this.input.keyboard.on('keydown-ENTER', () => { if (!this.panel) this.start(); });
    this.input.keyboard.on('keydown-SPACE', () => { if (!this.panel) this.start(); });
    this.cameras.main.fadeIn(400, 64, 51, 46);
  }

  // 一行字：有 outline 先 8 个方向各偏 1 px 画描边色；bold 画两次（第二次 x + 1）
  label(t) {
    const out = [];
    const mk = (x, y, color) => {
      const o = this.add.text(x, y, t.text, { fontFamily: this.FONT, fontSize: t.size + 'px', color, resolution: this.R }).setOrigin(0.5);
      out.push(o);
      return o;
    };
    const xs = t.bold ? [0, 1] : [0];
    if (t.outline) for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) if (dx || dy) xs.forEach(b => mk(t.x + dx + b, t.y + dy, t.outline));
    xs.forEach(b => mk(t.x + b, t.y, t.color));
    return out;
  }
  relabel(i, text) { this.texts[i].forEach(o => o.setText(text)); }

  // 按钮：指上去换 hover，按下换 pressed，位置不变
  button(k, fn, disabled = false) {
    const im = this['im_' + k], st = this.L.states[k], hb = this.L.hitboxes[k];
    const key = s => 'ttl_' + st[s].replace(/^ui\//, '').replace(/\.png$/, '');
    if (disabled) { im.setAlpha(0.55); return; }
    const z = this.add.rectangle(hb[0], hb[1], hb[2], hb[3], 0, 0).setOrigin(0).setInteractive({ useHandCursor: true });
    z.on('pointerover', () => { if (!this.panel) im.setTexture(key('hover')); });
    z.on('pointerout', () => im.setTexture(key('normal')));
    z.on('pointerdown', () => { if (!this.panel) im.setTexture(key('pressed')); });
    z.on('pointerup', () => { im.setTexture(key('hover')); if (!this.panel) fn(); });
  }

  // 左上角：直接进庙会小游戏（12/17 vv：试玩、答辩时不用整趟走完也能玩）。样子跟右上角语言牌一样
  fairButton() {
    const x = 10, y = 10, h = 26;
    const t = this.add.text(0, 0, this.set.zh ? '庙会小游戏' : 'Mini-games', { fontFamily: this.FONT, fontSize: '12px', color: '#4A2414', resolution: this.R }).setOrigin(0, 0.5);
    const w = 8 + 13 + 5 + Math.ceil(t.width) + 10;
    const g = this.add.graphics();
    const draw = hover => {
      g.clear();
      g.fillStyle(0x3B1E14, 1).fillRoundedRect(x, y, w, h, 5);
      g.fillStyle(0xE9B95E, 1).fillRoundedRect(x + 2, y + 2, w - 4, h - 4, 4);
      g.fillStyle(hover ? 0xFFF4DC : 0xFCEBC8, 1).fillRoundedRect(x + 4, y + 4, w - 8, h - 8, 3);
    };
    draw(false);
    this.add.image(x + 8, y + h / 2, 'ttl_fair_icon').setOrigin(0, 0.5).setScale(0.5);
    t.setPosition(x + 8 + 13 + 5, y + h / 2).setDepth(1);
    this.fairLabel = t;
    this.add.rectangle(x, y, w, h, 0, 0).setOrigin(0).setInteractive({ useHandCursor: true })
      .on('pointerover', () => draw(true)).on('pointerout', () => draw(false))
      .on('pointerup', () => { if (this.panel) return; logEvent('fair_from_title'); this.leave(() => this.scene.start('Fair', { fromTitle: true })); });
  }

  leave(fn) {
    if (this.busy) return;
    this.busy = true;
    this.cameras.main.fadeOut(400, 64, 51, 46);
    this.cameras.main.once('camerafadeoutcomplete', fn);
  }

  start() {
    if (this.mode === 'prologue') return this.leave(() => this.scene.start('Zone', { zone: this.next }));
    // 第一次打开（没有存档）：直接开始序章
    if (this.mode === 'new') { logEvent('new_game'); return this.leave(() => this.scene.start('Reels')); }
    // 打开网页时按 Start Journey：从头开始（序章刷视频 → 捏人 → 机舱）
    if (this.save && !window.confirm('Start a new journey? Your saved trip will be replaced.')) return;
    clearSave();
    this.leave(() => { location.href = location.pathname; });
  }

  cont() {
    const s = this.save;
    if (!s) return;
    const st = this.registry.get('state');
    Object.assign(st, s.state || {});
    applySettings(this.game, this.set);
    this.leave(() => this.scene.start(s.fair ? 'Fair' : 'Zone', s.fair ? {} : { zone: s.zone }));
  }

  toggleLang() {
    this.set.zh = !this.set.zh;
    saveSettings(this.set);
    applySettings(this.game, this.set);
    this.updateChip();
    if (this.panel) this.drawPanel();
  }
  updateChip() { this.relabel(3, this.set.zh ? '中文 / EN' : 'EN / 中文'); if (this.fairLabel) this.fairLabel.setText(this.set.zh ? '庙会小游戏' : 'Mini-games'); }

  // 设置：声音、中文字幕（卡片用代码画，跟游戏里的米色卡同色）
  openSettings() {
    if (this.panel) return;
    this.drawPanel();
    this.escH = () => this.closeSettings();
    this.input.keyboard.on('keydown-ESC', this.escH);
  }
  closeSettings() {
    if (this.panel) this.panel.destroy();
    this.panel = null;
    if (this.escH) this.input.keyboard.off('keydown-ESC', this.escH);
  }
  drawPanel() {
    if (this.panel) this.panel.destroy();
    const c = this.add.container(0, 0).setDepth(100);
    this.panel = c;
    c.add(this.add.rectangle(0, 0, 640, 360, 0x180E0A, 0.55).setOrigin(0).setInteractive());
    const g = this.add.graphics();
    g.fillStyle(0x5A1A12, 1).fillRoundedRect(196, 96, 248, 200, 8);
    g.fillStyle(0xFCEBC8, 1).fillRoundedRect(199, 99, 242, 194, 6);
    g.lineStyle(1, 0xC8963C, 1).strokeRoundedRect(205, 105, 230, 182, 4);
    c.add(g);
    const T = (text, x, y, size, color, bold) => { const o = this.label({ text, x, y, size, color, bold }); o.forEach(t => c.add(t)); return o; };
    T('Settings', 320, 122, 16, '#5A1A12', true);
    const row = (y, name, on, fn) => {
      T(name, 270, y, 12, '#4A2414');
      const bg = this.add.graphics();
      bg.fillStyle(on ? 0x3E7A4A : 0x9A8A78, 1).fillRoundedRect(350, y - 10, 64, 20, 6);
      c.add(bg);
      T(on ? 'ON' : 'OFF', 382, y, 12, '#FCEBC8', true);
      c.add(this.add.rectangle(212, y - 13, 216, 26, 0, 0).setOrigin(0).setInteractive({ useHandCursor: true }).on('pointerdown', fn));
    };
    row(160, 'Sound', this.set.sound, () => { this.set.sound = !this.set.sound; saveSettings(this.set); applySettings(this.game, this.set); this.drawPanel(); });
    row(194, 'Chinese subtitles', this.set.zh, () => this.toggleLang());
    const btn = (x, y, w, label, color, fn) => {
      const b = this.add.graphics();
      b.fillStyle(color, 1).fillRoundedRect(x, y, w, 22, 6);
      c.add(b);
      T(label, x + w / 2, y + 11, 12, '#FCEBC8', true);
      c.add(this.add.rectangle(x, y, w, 22, 0, 0).setOrigin(0).setInteractive({ useHandCursor: true }).on('pointerdown', fn));
    };
    // 试玩记录：用户测试时下载，换下一位测试者前清空（只存在这台电脑，不记名字）
    T('Test log', 254, 226, 12, '#4A2414');
    T(String(logCount()), 302, 226, 10, '#8A7A68');
    btn(322, 215, 52, 'Save', 0x3E7A4A, () => downloadLog());
    btn(380, 215, 48, 'Clear', 0x9A8A78, () => { clearLog(); this.drawPanel(); });
    btn(232, 254, 80, 'Credits', 0x6A4C9C, () => this.drawCredits());
    btn(328, 254, 80, 'Close', 0xA0461F, () => this.closeSettings());
  }

  // 版权页：素材来源（CC BY 的鞭炮声必须署名）
  drawCredits() {
    if (this.panel) this.panel.destroy();
    const c = this.add.container(0, 0).setDepth(100);
    this.panel = c;
    c.add(this.add.rectangle(0, 0, 640, 360, 0x180E0A, 0.55).setOrigin(0).setInteractive());
    const g = this.add.graphics();
    g.fillStyle(0x5A1A12, 1).fillRoundedRect(130, 56, 380, 248, 8);
    g.fillStyle(0xFCEBC8, 1).fillRoundedRect(133, 59, 374, 242, 6);
    g.lineStyle(1, 0xC8963C, 1).strokeRoundedRect(139, 65, 362, 230, 4);
    c.add(g);
    const T = (text, x, y, size, color, bold) => { this.label({ text, x, y, size, color, bold }).forEach(t => c.add(t)); };
    T('Credits', 320, 82, 16, '#5A1A12', true);
    [
      'Music and sounds: see Music credits below',
      'Yingge drum songs: synthesized in code with AI help',
      'Font: Fusion Pixel Font (SIL OFL 1.1)',
      'Map: standard map GS(2016)2923',
      'Gala images on the TV: CMG 2027 Spring Festival Gala promo',
      'Art, story and code: our three-person team'
    ].forEach((line, i) => T(line, 320, 108 + i * 17, 11, '#4A2414'));
    this.panelBtn(c, T, 182, 266, 84, 'Music credits', 0x3F6B55, () => this.drawMusicCredits());
    this.panelBtn(c, T, 274, 266, 96, 'Fact sources', 0x6A4C9C, () => this.drawFactSources());
    this.panelBtn(c, T, 378, 266, 80, 'Back', 0xA0461F, () => this.drawPanel());
  }

  // 音乐和音效的来源（12/19、12/20 照 C 的 assets/audio/README.md「来源」）。Carefree 是 CC BY 4.0，必须照这个格式署名
  drawMusicCredits() {
    if (this.panel) this.panel.destroy();
    const c = this.add.container(0, 0).setDepth(100);
    this.panel = c;
    c.add(this.add.rectangle(0, 0, 640, 360, 0x180E0A, 0.55).setOrigin(0).setInteractive());
    const g = this.add.graphics();
    g.fillStyle(0x5A1A12, 1).fillRoundedRect(130, 56, 380, 248, 8);
    g.fillStyle(0xFCEBC8, 1).fillRoundedRect(133, 59, 374, 242, 6);
    g.lineStyle(1, 0xC8963C, 1).strokeRoundedRect(139, 65, 362, 230, 4);
    c.add(g);
    const T = (text, x, y, size, color, bold) => { this.label({ text, x, y, size, color, bold }).forEach(t => c.add(t)); };
    T('Music credits', 320, 80, 15, '#5A1A12', true);
    [
      'Title, ending music and some sound effects: Pixabay',
      '"Carefree" Kevin MacLeod (incompetech.com)',
      'Licensed under Creative Commons: By Attribution 4.0',
      'CapCut music library, used for this course project only:',
      '一笑江湖 DJ版（闻人听書）  I Wanna Go To China（Ki哩哩）',
      '大展鸿图、八方来财（揽佬）  熊猫（李不言）',
      '舌尖美食音乐-中华美食（洪尘）  China-除夕（HoWiggin）',
      '瞳瞳日NEW YEAR（莼夏）  China-E（徐梦圆）  鞭炮声（吴健培）',
      '金蛇狂舞（广东民族乐团）  胡同大爷-惬意北京味儿（原调音乐）',
      '喜气洋洋、新年 春节 喜庆中国风（HD235）  欢快轻快可爱（Mr.music）',
      'Footsteps, game sounds: CapCut   Voices: CapCut text-to-speech',
      'Firecrackers: designerschoice (Freesound), CC BY 4.0',
      '8-bit sounds: OpenGameArt, CC0'
    ].forEach((line, i) => T(line, 320, 99 + i * 12.5, 10, '#4A2414'));
    this.panelBtn(c, T, 280, 266, 80, 'Back', 0xA0461F, () => this.drawCredits());
  }

  panelBtn(c, T, x, y, w, label, color, fn) {
    const b = this.add.graphics();
    b.fillStyle(color, 1).fillRoundedRect(x, y, w, 24, 6);
    c.add(b);
    T(label, x + w / 2, y + 12, 12, '#FCEBC8', true);
    c.add(this.add.rectangle(x, y, w, 24, 0, 0).setOrigin(0).setInteractive({ useHandCursor: true }).on('pointerdown', fn));
  }

  // 新年小知识的出处（12/18 vv：资料来源放进游戏）。完整链接在 docs/新年小知识_来源.md
  drawFactSources() {
    if (this.panel) this.panel.destroy();
    const c = this.add.container(0, 0).setDepth(100);
    this.panel = c;
    c.add(this.add.rectangle(0, 0, 640, 360, 0x180E0A, 0.55).setOrigin(0).setInteractive());
    const g = this.add.graphics();
    g.fillStyle(0x5A1A12, 1).fillRoundedRect(130, 56, 380, 248, 8);
    g.fillStyle(0xFCEBC8, 1).fillRoundedRect(133, 59, 374, 242, 6);
    g.lineStyle(1, 0xC8963C, 1).strokeRoundedRect(139, 65, 362, 230, 4);
    c.add(g);
    const T = (text, x, y, size, color, bold) => { this.label({ text, x, y, size, color, bold }).forEach(t => c.add(t)); };
    T('New Year fact sources', 320, 80, 15, '#5A1A12', true);
    [
      '1 Chunyun 40 days: Xinhua, gov.cn (2026)',
      '2 UNESCO listing: gov.cn (Dec 2024)',
      '3 Eve holiday: State Council decision (Nov 2024)',
      '4 Upside-down fu: Huanqiu, China News Service',
      '5 Niangao: Xinhua (2019)',
      '6 Phone red envelopes: WeChat, since 2014',
      '7 Shousui: China News Service (2016)',
      '8 Lantern Festival: ihchina.cn, China Daily',
      '9 Gala since 1983: Huanqiu, Xinhua (2023)',
      '10 Dumplings and niangao: Xinhua (2019)'
    ].forEach((line, i) => T(line, 320, 101 + i * 15, 11, '#4A2414'));
    T('Full links: docs folder of our GitHub repo', 320, 254, 10, '#8A7A68');
    this.panelBtn(c, T, 280, 266, 80, 'Back', 0xA0461F, () => this.drawCredits());
  }
}
