// 《年好！Nian Hao!》 · 主程序（D04 试跑版：读取 shanghai.json）
// 规范见 B 的《已定决策清单》：画布 640×360，地块 32×32，只按整数倍放大

const GAME_W = 640;
const GAME_H = 360;
const TILE = 32;

// ===== B 调好以后，只改这两个数字 =====
const WALK_SPEED = 28;     // 移动速度：每秒多少像素
const WALK_FRAME_MS = 200; // 走路动画：每帧多少毫秒
// =======================================

// 色板（决策清单第 3 节）
const C = {
  brick: 0xA8443B, gold: 0xD5AE72, ivory: 0xE8D8B9, green: 0x40534B, coffee: 0x40332E,
  beige: 0xC8BCA5, cream: 0xF1E8D8
};
const CSS = { brick: '#A8443B', coffee: '#40332E', cream: '#F1E8D8', green: '#40534B' };
const FONT = '"Noto Sans SC", "Microsoft YaHei", "PingFang SC", sans-serif';

const STAND = { left: 9, right: 13, up: 17 };

// ---------- 读数据的小工具：兼容「字符串」和「{en, zh}」两种写法 ----------
const en = v => (v == null ? '' : typeof v === 'string' ? v : (v.en ?? v.zh ?? ''));
const zh = v => (v && typeof v === 'object' ? (v.zh ?? '') : '');
const isTrue = a => a === true || a === 'true' || a === '对' || a === 'T';

// ---------- 清晰度：画布按屏幕真实像素来画 ----------
// 世界坐标仍是 640×360；画布 = 640×360 × R（R 为整数倍），镜头放大 R 倍。
// 这样像素画按整数倍放大保持锐利，文字直接画在大画布上，不会糊。
const DPR = window.devicePixelRatio || 1;
function bestScale() {
  const r = Math.floor(Math.min(window.innerWidth * DPR / GAME_W, window.innerHeight * DPR / GAME_H));
  return Math.max(1, r);
}
let R = bestScale();
const TEXT_RES = () => R;

class CityScene extends Phaser.Scene {
  constructor() {
    super('CityScene');
  }

  preload() {
    this.load.spritesheet('mimi', 'assets/mimi_sheet.png', { frameWidth: 32, frameHeight: 48 });
    this.load.json('city', 'data/shanghai.json');
    this.loadFailed = null;
    this.load.on('loaderror', file => { this.loadFailed = file.key; });
  }

  create() {
    this.cameras.main.setZoom(R).centerOn(GAME_W / 2, GAME_H / 2);
    this.drawGround();
    this.makeAnims();

    this.mimi = this.add.sprite(GAME_W / 2, 200, 'mimi', 0).setOrigin(0.5, 1);
    this.mimi.play('idle');
    this.facing = 'down';
    this.keys = this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,SPACE,ENTER');

    this.ui = this.add.container(0, 0).setDepth(10);
    this.busy = false;

    // 读文件失败或格式不对：直接在画面上说清楚，方便排查
    const data = this.cache.json.get('city');
    if (this.loadFailed || !data) {
      return this.showError('读不到 data/shanghai.json', '检查：文件名、位置（data 文件夹）、JSON 格式（少逗号 / 引号）。按 F12 看 Console。');
    }
    this.data_ = data;
    this.placeNpcs();
    const npc = (data.npcs || [])[0];
    const dialogues = data.dialogues || {};
    const startId = (npc && npc.dialogue) || Object.keys(dialogues)[0];
    const lines = dialogues[startId];
    if (!Array.isArray(lines)) {
      return this.showError('找不到开场对话', `npcs[0].dialogue 指向的「${startId}」不在 dialogues 里。`);
    }
    this.startDialogue(lines);

    // 点击空白处 / 空格 / 回车 = 下一句（点在按钮上不算）；不在对话时，空格 = 和身边的 NPC 说话
    this.input.on('pointerdown', (pointer, over) => { if (!over.length) this.advance(); });
    this.input.keyboard.on('keydown-SPACE', () => (this.busy ? this.advance() : this.talkToNearby()));
    this.input.keyboard.on('keydown-ENTER', () => this.advance());
  }

  // ---------- NPC：按格子坐标摆放（x、y 从 0 开始，一格 32 px） ----------
  gridToPx(x, y) {
    return { px: x * TILE + TILE / 2, py: y * TILE + TILE };
  }

  placeNpcs() {
    this.npcSprites = [];
    (this.data_.npcs || []).forEach(n => {
      const { px, py } = this.gridToPx(n.x ?? 10, n.y ?? 6);
      if (n.id === 'mimi') {           // 咩咩用 B 画的素材
        this.mimi.setPosition(px, py);
        return;
      }
      // 其他 NPC 还没有素材：先用占位方块 + 名字
      const box = this.add.rectangle(px, py, 24, 40, C.green).setOrigin(0.5, 1).setStrokeStyle(2, C.coffee);
      const label = this.text(px, py - 46, en(n.name), 10, CSS.coffee).setOrigin(0.5, 1);
      this.npcSprites.push({ npc: n, box, label });
    });
  }

  talkToNearby() {
    const m = this.mimi;
    const near = (this.npcSprites || []).find(s => Phaser.Math.Distance.Between(m.x, m.y, s.box.x, s.box.y) < 48);
    if (!near) return;
    const lines = (this.data_.dialogues || {})[near.npc.dialogue];
    if (!Array.isArray(lines)) return this.showError('找不到对话', `「${near.npc.dialogue}」不在 dialogues 里。`);
    this.startDialogue(lines);
  }

  // ---------- 场景 ----------
  drawGround() {
    const g = this.add.graphics();
    for (let y = 0; y < GAME_H; y += TILE) {
      for (let x = 0; x < GAME_W; x += TILE) {
        g.fillStyle(((x + y) / TILE) % 2 === 0 ? 0xe8d8b9 : 0xdccaa6, 1).fillRect(x, y, TILE, TILE);
      }
    }
  }

  makeAnims() {
    const a = this.anims;
    a.create({
      key: 'idle', repeat: -1, frames: [
        { key: 'mimi', frame: 0, duration: 500 }, { key: 'mimi', frame: 1, duration: 400 },
        { key: 'mimi', frame: 2, duration: 150 }, { key: 'mimi', frame: 3, duration: 400 }
      ]
    });
    [['walk-down', 4], ['walk-left', 8], ['walk-right', 12], ['walk-up', 16]].forEach(([key, start]) =>
      a.create({ key, frameRate: 1000 / WALK_FRAME_MS, repeat: -1,
        frames: a.generateFrameNumbers('mimi', { start, end: start + 3 }) }));
  }

  // ---------- 通用绘图 ----------
  text(x, y, str, size, color, opts = {}) {
    return this.add.text(x, y, str, {
      fontFamily: FONT, fontSize: size + 'px', color, resolution: TEXT_RES(), ...opts
    });
  }

  panel(x, y, w, h, fill, line) {
    const g = this.add.graphics();
    g.fillStyle(line, 1).fillRect(x, y, w, h);
    g.fillStyle(fill, 1).fillRect(x + 2, y + 2, w - 4, h - 4);
    return g;
  }

  // 手账风边框：咖啡棕外框 → 米白边带 → 砖红细线 → 浅奶油纸面（与截图中的对话框一致）
  frame(x, y, w, h) {
    const g = this.add.graphics();
    g.fillStyle(C.coffee, 1).fillRect(x, y, w, h);
    g.fillStyle(C.ivory, 1).fillRect(x + 2, y + 2, w - 4, h - 4);
    g.fillStyle(C.brick, 1).fillRect(x + 6, y + 6, w - 12, h - 12);
    g.fillStyle(C.cream, 1).fillRect(x + 7, y + 7, w - 14, h - 14);
    return g;
  }

  // 头像：咩咩用 B 画的精灵图第 0 帧，放大 2 倍，只取上半身（头 + 马甲）
  portrait(x, y, speakerId) {
    const items = [];
    const isMimi = speakerId === 'mimi';
    const w = isMimi ? 68 : 52, h = isMimi ? 76 : 56;
    const g = this.add.graphics();
    g.fillStyle(C.coffee, 1).fillRect(x, y, w, h);
    g.fillStyle(0x82959A, 1).fillRect(x + 2, y + 2, w - 4, h - 4);
    items.push(g);
    if (isMimi) {
      const sp = this.add.sprite(x + 2, y + 4, 'mimi', 0).setOrigin(0, 0).setScale(2).setCrop(0, 0, 32, 35);
      items.push(sp);
    } else {
      // 其他 NPC 还没有头像素材：先用小占位
      items.push(this.add.rectangle(x + w / 2, y + h - 2, 24, 34, C.green).setOrigin(0.5, 1).setStrokeStyle(2, C.coffee));
    }
    return { items, w };
  }

  clearUI() {
    this.ui.removeAll(true);
  }

  showError(title, detail) {
    this.clearUI();
    this.ui.add(this.panel(80, 120, 480, 120, C.cream, C.brick));
    this.ui.add(this.text(100, 140, '⚠ ' + title, 16, CSS.brick, { fontStyle: 'bold' }));
    this.ui.add(this.text(100, 172, detail, 12, CSS.coffee, { wordWrap: { width: 440, useAdvancedWrap: true } }));
    console.error('[年好] ' + title + ' — ' + detail);
  }

  // ---------- 对话 ----------
  startDialogue(lines) {
    this.lines = lines;
    this.lineIndex = 0;
    this.busy = true;
    this.showLine();
  }

  speakerName(id) {
    const npc = (this.data_.npcs || []).find(n => n.id === id);
    return npc ? en(npc.name) : (id || '');
  }

  showLine() {
    const line = this.lines[this.lineIndex];
    if (!line) return this.endDialogue();
    if (line.quiz) return this.showQuiz(line.quiz);
    if (line.card) return this.showCard(line.card);

    this.clearUI();
    const x = 16, y = 256, w = 608, h = 92;
    this.ui.add(this.frame(x, y, w, h));
    // 左侧头像（咩咩大头像，其他 NPC 小头像），不挡文字
    const pic = this.portrait(x + 11, y + 10, line.speaker);
    this.ui.add(pic.items);
    const tx = x + 11 + pic.w + 10;
    // 名牌：英文 • 中文
    const npc = (this.data_.npcs || []).find(n => n.id === line.speaker);
    const nameEn = npc ? en(npc.name) : (line.speaker || '');
    const nameZh = npc ? zh(npc.name) : '';
    const tag = this.text(tx + 8, y + 18, nameZh ? `${nameEn} • ${nameZh}` : nameEn, 11, CSS.cream, { fontStyle: 'bold' });
    const tagBg = this.add.rectangle(tx, y + 16, tag.width + 16, 16, C.brick).setOrigin(0);
    this.ui.add([tagBg, tag]);
    // 正文：英文为主，中文小字
    const body = this.text(tx, y + 38, en(line.text), 13, CSS.coffee, { wordWrap: { width: x + w - 24 - tx, useAdvancedWrap: true } });
    this.ui.add(body);
    const sub = zh(line.text);
    if (sub) this.ui.add(this.text(tx, y + 40 + body.height + 2, sub, 10, '#5E4B43', { wordWrap: { width: x + w - 24 - tx, useAdvancedWrap: true } }));
    // 继续提示
    const hint = this.text(x + w - 18, y + h - 12, '▼ Space', 9, CSS.brick).setOrigin(1, 1).setAlpha(0.7);
    this.tweens.add({ targets: hint, alpha: 0.3, duration: 600, yoyo: true, repeat: -1 });
    this.ui.add(hint);
    this.mode = 'line';
  }

  advance() {
    if (!this.busy || this.mode !== 'line') return;
    this.lineIndex += 1;
    this.showLine();
  }

  endDialogue() {
    this.clearUI();
    this.busy = false;
    this.mode = null;
    const tip = this.text(GAME_W / 2, 336, '方向键走动 · 走到 NPC 旁边按空格对话', 11, CSS.cream).setOrigin(0.5);
    this.ui.add(this.panel(GAME_W / 2 - 130, 326, 260, 22, C.coffee, C.coffee));
    this.ui.add(tip);
  }

  // ---------- 服务卡 ----------
  showCard(id) {
    const cards = this.data_.cards || {};
    const c = Array.isArray(cards) ? cards.find(item => item.id === id) : cards[id];
    if (!c) return this.showError('找不到服务卡', `对话里写的是「${id}」，但 cards 里没有这个 id。`);

    this.mode = 'card';
    this.clearUI();
    const x = 80, y = 24, w = 480, h = 312;
    this.ui.add(this.add.rectangle(0, 0, GAME_W, GAME_H, C.coffee, 0.45).setOrigin(0));
    this.ui.add(this.frame(x, y, w, h));
    this.ui.add(this.text(x + 20, y + 14, 'SERVICE CARD · ' + id.toUpperCase() + (c.status === 'draft' ? '  (DRAFT)' : ''), 10, CSS.brick, { fontStyle: 'bold' }));
    this.ui.add(this.text(x + 20, y + 30, en(c.title), 16, CSS.coffee, { fontStyle: 'bold' }));
    let yy = y + 58;
    (c.steps || []).forEach((st, i) => {
      const t = this.text(x + 20, yy, `${i + 1}. ${en(st)}`, 12, CSS.coffee, { wordWrap: { width: w - 40, useAdvancedWrap: true } });
      this.ui.add(t);
      yy += t.height + 6;
    });
    (c.tips || []).forEach(tp => {
      const t = this.text(x + 20, yy, '★ ' + en(tp), 11, '#5E4B43', { wordWrap: { width: w - 40, useAdvancedWrap: true } });
      this.ui.add(t);
      yy += t.height + 4;
    });
    const src = typeof c.source === 'string' ? c.source : en(c.source && c.source.name);
    if (src) this.ui.add(this.text(x + 20, y + h - 64, 'Source: ' + src, 10, '#5E4B43', { wordWrap: { width: w - 40, useAdvancedWrap: true } }));
    this.ui.add(this.button(x + w - 150, y + h - 44, 130, 30, 'Got it ▶', () => {
      this.lineIndex += 1;
      this.showLine();
    }));
  }

  // ---------- 误区题（对 / 错） ----------
  showQuiz(id) {
    const qs = this.data_.quizzes || {};
    const q = Array.isArray(qs) ? qs.find(item => item.id === id) : qs[id];
    if (!q) return this.showError('找不到题目', `对话里写的是「${id}」，但 quizzes 里没有这个 id。`);

    this.mode = 'quiz';
    this.clearUI();
    const x = 96, y = 40, w = 448, h = 250;
    this.ui.add(this.add.rectangle(0, 0, GAME_W, GAME_H, C.coffee, 0.45).setOrigin(0));
    this.ui.add(this.frame(x, y, w, h));
    this.ui.add(this.text(x + 20, y + 16, 'SPRING FESTIVAL QUIZ · ' + en(this.data_.name || this.data_.cityName).toUpperCase(), 11, CSS.brick, { fontStyle: 'bold' }));
    this.ui.add(this.text(x + 20, y + 34, 'True or false?', 11, '#5E4B43'));
    this.ui.add(this.text(x + 20, y + 56, en(q.question), 15, CSS.coffee, { wordWrap: { width: w - 40, useAdvancedWrap: true } }));
    const qzh = zh(q.question);
    if (qzh) this.ui.add(this.text(x + 20, y + 120, qzh, 11, '#5E4B43', { wordWrap: { width: w - 40, useAdvancedWrap: true } }));

    const correct = isTrue(q.answer);
    const pick = choice => this.showResult(q, choice === correct);
    this.ui.add(this.button(x + 40, y + 180, 170, 40, 'TRUE · 对', () => pick(true)));
    this.ui.add(this.button(x + 238, y + 180, 170, 40, 'FALSE · 错', () => pick(false)));
  }

  button(x, y, w, h, label, onClick) {
    const box = this.add.container(x, y);
    const g = this.add.graphics();
    const draw = fill => { g.clear(); g.fillStyle(C.coffee, 1).fillRect(0, 0, w, h); g.fillStyle(fill, 1).fillRect(2, 2, w - 4, h - 6); };
    draw(C.cream);
    const t = this.text(w / 2, h / 2 - 2, label, 13, CSS.coffee, { fontStyle: 'bold' }).setOrigin(0.5);
    const hit = this.add.rectangle(0, 0, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
    hit.on('pointerover', () => draw(C.gold));
    hit.on('pointerout', () => draw(C.cream));
    hit.on('pointerdown', onClick);
    box.add([g, t, hit]);
    return box;
  }

  showResult(q, right) {
    this.mode = 'result';
    this.clearUI();
    const x = 96, y = 40, w = 448, h = 270;
    this.ui.add(this.add.rectangle(0, 0, GAME_W, GAME_H, C.coffee, 0.45).setOrigin(0));
    this.ui.add(this.frame(x, y, w, h));
    const head = right ? 'Correct!  答对了' : 'Not quite!  再想想';
    this.ui.add(this.panel(x + 20, y + 18, 170, 30, right ? C.brick : C.beige, C.coffee));
    this.ui.add(this.text(x + 105, y + 32, head, 13, right ? CSS.cream : CSS.coffee, { fontStyle: 'bold' }).setOrigin(0.5));
    this.ui.add(this.text(x + 20, y + 66, en(q.explanation), 13, CSS.coffee, { wordWrap: { width: w - 40, useAdvancedWrap: true } }));
    const ezh = zh(q.explanation);
    if (ezh) this.ui.add(this.text(x + 20, y + 150, ezh, 11, '#5E4B43', { wordWrap: { width: w - 40, useAdvancedWrap: true } }));
    // 出处：兼容 source 为字符串或 {name, url, checked}
    const s = q.source || {};
    const src = typeof s === 'string' ? s : [s.name, s.checked ? 'checked ' + s.checked : ''].filter(Boolean).join(' · ');
    if (src) this.ui.add(this.text(x + 20, y + h - 52, 'Source: ' + src, 10, '#5E4B43'));
    this.ui.add(this.button(x + w - 150, y + h - 30 - 16, 130, 30, 'Continue ▶', () => {
      this.lineIndex += 1;
      this.showLine();
    }));
  }

  // ---------- 行走（对话进行中不能走） ----------
  update(time, delta) {
    if (this.busy) return;
    const k = this.keys;
    let dx = 0, dy = 0, dir = null;
    if (k.LEFT.isDown || k.A.isDown) { dx = -1; dir = 'left'; }
    else if (k.RIGHT.isDown || k.D.isDown) { dx = 1; dir = 'right'; }
    else if (k.UP.isDown || k.W.isDown) { dy = -1; dir = 'up'; }
    else if (k.DOWN.isDown || k.S.isDown) { dy = 1; dir = 'down'; }

    const m = this.mimi;
    if (dir) {
      this.facing = dir;
      const step = WALK_SPEED * delta / 1000;
      m.x = Phaser.Math.Clamp(m.x + dx * step, 16, GAME_W - 16);
      m.y = Phaser.Math.Clamp(m.y + dy * step, 48, GAME_H);
      if (m.anims.currentAnim?.key !== 'walk-' + dir) m.play('walk-' + dir);
    } else if (this.facing === 'down') {
      if (m.anims.currentAnim?.key !== 'idle') m.play('idle');
    } else {
      m.anims.stop();
      m.setFrame(STAND[this.facing]);
    }
  }
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  width: GAME_W * R,
  height: GAME_H * R,
  backgroundColor: '#40332E',
  pixelArt: true,
  roundPixels: true,
  // zoom = 1/DPR：画布的一个像素正好对应屏幕的一个物理像素
  scale: { mode: Phaser.Scale.NONE, autoCenter: Phaser.Scale.CENTER_BOTH, zoom: 1 / DPR },
  scene: [CityScene]
});

// 窗口大小变化时，换一个合适的整数倍（已经画好的文字要刷新页面才会重新变清晰）
window.addEventListener('resize', () => {
  const r = bestScale();
  if (r === R) return;
  R = r;
  game.scale.resize(GAME_W * R, GAME_H * R);
  game.scene.getScenes(true).forEach(sc => sc.cameras.main.setZoom(R).centerOn(GAME_W / 2, GAME_H / 2));
});