import { logEvent } from '../playlog.js';
import { isKeep, sfx, fairMusicOff, setFairMusicOff, miniClickOff, setMiniClickOff } from '../audio.js';
// 《年好！》年货庙会小游戏：五个游戏共用的东西（12/21 加了掼蛋）
//   素材：assets/minigames_v2.2/（B 12/13 整包），坐标都在 minigames_v2.2_layout.json
//   规则：Project 里的 小游戏_玩法说明_v2.md；和 README 不一样的地方以 README 为准
//
//   - 本地纪录（localStorage，读写都包 try/catch，读不到就当第一次玩）
//   - MiniScene：每个小游戏的基类。状态只有 READY → PLAYING ⇄ PAUSED → FINISHED；
//     规则卡、暂停卡、结算卡；结束、重开、退出时清掉计时器、tween、按键和声音
//   - 小游戏只把结果（分数、评级）交回大厅，印章和纪录由大厅那边的 saveResult 写入

export const MG = 'assets/minigames_v2.2/';
const KEY = 'nianhao_fair_v1';

export const GAMES = {
  nian: { name: 'Chase Away Nian', stamp: 'Nian Chaser', scene: 'Nian' },
  lantern: { name: 'Lantern Riddles', stamp: 'Riddle Master', scene: 'Riddle' },
  yingge: { name: 'Yingge Beats', stamp: 'Yingge Star', scene: 'Yingge' },
  mahjong: { name: 'Mahjong Match', stamp: 'Tile Master', scene: 'Mahjong' },
  guandan: { name: 'Guandan Table', stamp: 'Card Partner', scene: 'Guandan' }   // 12/21 小游戏 5（掼蛋）
};
const GRADES = ['C', 'B', 'A', 'S'];

// ---------- 本地纪录 ----------
export function loadRec() {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { games: r.games || {}, stamps: r.stamps || {}, tutorial: r.tutorial || {}, recent: r.recent || {}, outfit: !!r.outfit };
  } catch (e) {
    return { games: {}, stamps: {}, tutorial: {}, recent: {}, outfit: false };
  }
}
export function saveRec(r) {
  try { localStorage.setItem(KEY, JSON.stringify(r)); } catch (e) { /* 存不了就算了，下次当第一次玩 */ }
}
// 写入一局的结果：返回 {best, newRecord, firstClear}
export function saveResult(game, res) {
  const r = loadRec();
  const g = r.games[game] || {};
  const prevBest = g.best;
  const newRecord = prevBest != null && (res.cleared !== false || game !== 'mahjong') && (game === 'mahjong' ? res.score < prevBest : res.score > prevBest);
  const counts = res.cleared !== false || game !== 'mahjong';   // 麻将没清空：时间不算纪录
  if (counts && (prevBest == null || newRecord)) g.best = res.score;
  if (!g.grade || GRADES.indexOf(res.grade) > GRADES.indexOf(g.grade)) g.grade = res.grade;
  if (res.combo != null) g.combo = Math.max(g.combo || 0, res.combo);
  r.games[game] = g;
  // 印章：第一次「通关」才给（三条命用完不算通关）
  const cleared = res.cleared !== false;
  const firstClear = cleared && !r.stamps[game];
  if (cleared) r.stamps[game] = true;
  saveRec(r);
  return { best: g.best, newRecord, firstClear, stamped: !!r.stamps[game] };
}

// ---------- 基类 ----------
export class MiniScene extends Phaser.Scene {
  cfg() { return this.registry.get('cfg'); }

  // 镜头放大到整数倍；L = 小游戏的 layout.json
  setup() {
    logEvent('minigame', { id: this.scene.key });
    this.cameras.main.setZoom(this.cfg().R).centerOn(320, 180);
    this.L = this.cache.json.get('mg_layout');
    this.FONT = this.cfg().font;
    this.state = 'READY';
    this.time.paused = false;
    this.keys = [];
    this.timers = [];
    this.card = null;
    this.events.once('shutdown', () => this.cleanup());
  }

  // 在 preload 里用：读一张图（已经有了就跳过）
  img(key, file) { if (!this.textures.exists(key)) this.load.image(key, MG + file); }
  static loadCommon(scene) {
    const im = (k, f) => { if (!scene.textures.exists(k)) scene.load.image(k, MG + f); };
    if (!scene.cache.json.exists('mg_layout')) scene.load.json('mg_layout', MG + 'minigames_v2.2_layout.json');
    ['card_howto', 'card_pause', 'card_result', 'grade_medal', 'new_record_ribbon', 'stamp_ring', 'stamp_handle'].forEach(n => im('mg_' + n, `common/cards/${n}.png`));
    GRADES.forEach(g => im('mg_grade_' + g, `common/cards/grade_${g}.png`));
    ['nian', 'lantern', 'yingge', 'mahjong', 'guandan', 'locked'].forEach(n => { im('mg_stamp_' + n, `common/stamps/stamp_${n}.png`); im('mg_stampt_' + n, `common/stamps/stamp_${n}_tilt.png`); });
    ['score_plate_112', 'combo_ribbon_big', 'pause_btn', 'timer_plate', 'stage_plate_30', 'life_on', 'life_off', 'tool_slot', 'tool_slot_selected'].forEach(n => im('mg_' + n, `common/hud/${n}.png`));
  }

  // 一行像素字：y 是字身中线；bold = 画两次（第二次 x + 1）
  T(t, over = {}) {
    const o = { ...t, ...over };
    const mk = dx => {
      const tx = this.add.text(o.x + dx, o.y, String(o.text), {
        fontFamily: this.FONT, fontSize: o.size + 'px', color: o.color || '#4A2414', resolution: this.cfg().R,
        ...(o.wrap ? { wordWrap: { width: o.wrap, useAdvancedWrap: true }, align: o.anchor === 'mm' ? 'center' : 'left', lineSpacing: o.lineSpacing || 4 } : {})
      });
      tx.setOrigin(o.anchor === 'mm' ? 0.5 : o.anchor === 'rm' ? 1 : 0, 0.5);
      if (o.angle) tx.setAngle(o.angle);
      if (o.depth != null) tx.setDepth(o.depth);
      return tx;
    };
    return o.bold ? [mk(0), mk(1)] : [mk(0)];
  }

  // 一块看不见的点击区；r = [x, y, w, h]
  // before：在放「嗒」之前先做的事（「嗒」开关用）
  hit(r, fn, layer, before) {
    const z = this.add.rectangle(r[0], r[1], r[2], r[3], 0, 0).setOrigin(0).setInteractive({ useHandCursor: true });
    z.on('pointerdown', (p, lx, ly, ev) => { if (ev) ev.stopPropagation(); if (before) before(); sfx(this, 'sfx_click'); fn(); });
    if (layer) layer.add(z);
    return z;
  }
  // 以字为中心的按钮区
  btnRect(t, w = 110, h = 28) { return [t.x - w / 2, t.y - h / 2, w, h]; }
  key(name, fn) {
    const h = () => fn();
    this.input.keyboard.on('keydown-' + name, h);
    this.keys.push(['keydown-' + name, h]);
  }
  later(ms, fn) { const t = this.time.delayedCall(ms, fn); this.timers.push(t); return t; }

  cleanup() {
    this.timers.forEach(t => t.remove(false));
    this.timers = [];
    this.tweens.killAll();
    this.keys.forEach(([e, h]) => this.input.keyboard.off(e, h));
    this.keys = [];
    // 停掉小游戏自己的声音；庙会背景音乐留着（大厅和小游戏之间不断）
    this.sound.getAllPlaying().forEach(s => { if (!isKeep(this, s)) s.stop(); });
  }

  // 卡片层：先压暗再叠底图
  openCard(layerKey) {
    this.closeCard();
    const c = this.add.container(0, 0).setDepth(5000);
    const d = this.L.common.cards.dim_scene;
    c.add(this.add.rectangle(0, 0, 640, 360, Phaser.Display.Color.HexStringToColor(d.color).color, d.alpha).setOrigin(0).setInteractive());
    if (layerKey) c.add(this.add.image(0, 0, layerKey).setOrigin(0));
    this.card = c;
    this.cardKeys = [];
    return c;
  }
  cardKey(name, fn) {
    const h = () => { if (this.state !== 'PAUSED') fn(); };   // 暂停时底下那张卡的按键不算
    this.input.keyboard.on('keydown-' + name, h);
    this.cardKeys.push(['keydown-' + name, h]);
  }
  closeCard() {
    (this.cardKeys || []).forEach(([e, h]) => this.input.keyboard.off(e, h));
    this.cardKeys = [];
    if (this.card) { this.card.destroy(); this.card = null; }
  }

  // 规则卡：三格小图 + 三行字；Start（Space）/ Back（Esc）；「Don't show again」打勾后下次直接开始
  howto(game, spec, onStart) {
    const c = this.openCard('mg_card_howto');
    const tx = this.L.common.cards.texts.howto;
    const xy = this.L.nian.howto.step_xy;
    spec.steps.forEach((f, i) => c.add(this.add.image(xy[i][0], xy[i][1], 'mg_howto_' + game + i).setOrigin(0)));
    let skip = !!loadRec().tutorial[game];
    const words = [tx[0].text, ...spec.texts, tx[4].text, spec.next || tx[5].text, tx[6].text];
    tx.forEach((t, i) => this.T(t, { text: words[i] }).forEach(o => c.add(o)));
    const tick = this.add.text(128, 291, '✓', { fontFamily: this.FONT, fontSize: '16px', color: '#3E7A4A', resolution: this.cfg().R }).setOrigin(0.5).setVisible(skip);
    c.add(tick);
    const toggle = () => { skip = !skip; tick.setVisible(skip); };
    this.hit([110, 280, 120, 24], toggle, c);
    const start = () => {
      const r = loadRec();
      r.tutorial[game] = skip;
      saveRec(r);
      this.closeCard();
      onStart();
    };
    const back = () => this.toFair();
    this.hit(this.btnRect(tx[5], 112, 30), start, c);
    this.hit(this.btnRect(tx[6], 92, 30), back, c);
    this.cardKey('SPACE', start);
    this.cardKey('ENTER', start);
    this.cardKey('ESC', back);
  }

  // 暂停卡：Resume / Restart / Back to Fair；暂停时计时器、tween、声音都停
  pause() {
    if (this.state !== 'PLAYING') return;
    this.state = 'PAUSED';
    this.time.paused = true;
    this.tweens.pauseAll();
    this.sound.pauseAll();
    // 暂停卡单独一层，盖在谜题卡之类的上面，关掉后底下的卡还在
    const c = this.add.container(0, 0).setDepth(6000);
    const d = this.L.common.cards.dim_scene;
    c.add(this.add.rectangle(0, 0, 640, 360, Phaser.Display.Color.HexStringToColor(d.color).color, d.alpha).setOrigin(0).setInteractive());
    c.add(this.add.image(0, 0, 'mg_card_pause').setOrigin(0));
    const tx = this.L.common.cards.texts.pause;
    tx.forEach(t => this.T(t).forEach(o => c.add(o)));
    const keys = [];
    const pk = (name, fn) => { const h = () => fn(); this.input.keyboard.on('keydown-' + name, h); keys.push(['keydown-' + name, h]); };
    const close = () => { keys.forEach(([e, h]) => this.input.keyboard.off(e, h)); c.destroy(); };
    const resume = () => {
      close();
      this.time.paused = false;
      this.tweens.resumeAll();
      this.sound.resumeAll();
      // 同一下按键不要又马上触发暂停
      this.later(50, () => { this.state = 'PLAYING'; });
    };
    this.hit(this.btnRect(tx[1], 150, 34), resume, c);
    this.hit(this.btnRect(tx[2], 150, 34), () => { close(); this.time.paused = false; this.scene.restart(); }, c);
    this.hit(this.btnRect(tx[3], 150, 34), () => { close(); this.time.paused = false; this.toFair(); }, c);
    // 暂停时场景时钟停了，用浏览器的 setTimeout 等这一下按键过去再接按键
    setTimeout(() => { if (c.active) { pk('ESC', resume); pk('P', resume); pk('SPACE', resume); } }, 0);
  }

  // 右上角暂停键 + P / Esc
  pauseButton() {
    const p = this.L.nian.hud.pause_btn;
    this.add.image(p.xy[0], p.xy[1], 'mg_pause_btn').setOrigin(0).setDepth(4000);
    this.hit([p.xy[0], p.xy[1], 38, 38], () => this.pause()).setDepth(4001);
    this.key('P', () => this.pause());
    this.key('ESC', () => this.pause());
    this.musicButton(p.xy[0] - 44, p.xy[1]);
    this.clickButton(p.xy[0] - 88, p.xy[1]);
  }

  // 「嗒」开关：小游戏和庙会里按钮的点击声（12/19 vv）。像素手指 + 两道声波，关了画红斜线
  clickButton(x, y) {
    const g = this.add.graphics().setDepth(4000);
    const draw = () => {
      g.clear();
      g.fillStyle(0x7A3A1C, 1).fillRoundedRect(x, y, 38, 38, 7);
      g.fillStyle(0xFCEBC8, 1).fillRoundedRect(x + 3, y + 3, 32, 32, 5);
      g.fillStyle(0x7A3A1C, 1);
      // 食指（竖）+ 手掌，指尖朝上点
      g.fillRect(x + 13, y + 9, 4, 12);
      g.fillRect(x + 11, y + 19, 14, 9); g.fillRect(x + 17, y + 17, 3, 3); g.fillRect(x + 21, y + 18, 3, 2);
      g.fillRect(x + 12, y + 28, 12, 2);
      // 声波
      g.fillRect(x + 21, y + 8, 2, 2); g.fillRect(x + 24, y + 6, 2, 2); g.fillRect(x + 23, y + 11, 3, 2); g.fillRect(x + 27, y + 10, 3, 2);
      if (miniClickOff()) { g.lineStyle(3, 0xC0392B, 1).lineBetween(x + 7, y + 7, x + 31, y + 31); }
    };
    draw();
    // 先改设置再走 hit 的「嗒」：打开时听得到一声，关掉时不响
    this.hit([x, y, 38, 38], () => draw(), null, () => setMiniClickOff(!miniClickOff())).setDepth(4001);
  }

  // 暂停键左边的「♪」：点一下关掉 / 打开背景音乐（M 键也行）。节奏小游戏不放（它要听鼓乐）
  musicButton(x, y) {
    const g = this.add.graphics().setDepth(4000);
    const draw = () => {
      const off = fairMusicOff();
      g.clear();
      g.fillStyle(0x7A3A1C, 1).fillRoundedRect(x, y, 38, 38, 7);
      g.fillStyle(0xFCEBC8, 1).fillRoundedRect(x + 3, y + 3, 32, 32, 5);
      g.fillStyle(0x7A3A1C, 1);
      // 八分音符（像素块画）：符头、符干、符尾
      g.fillRect(x + 9, y + 23, 10, 7); g.fillRect(x + 10, y + 22, 8, 9);
      g.fillRect(x + 16, y + 8, 3, 18);
      g.fillRect(x + 19, y + 8, 5, 3); g.fillRect(x + 22, y + 11, 4, 3); g.fillRect(x + 24, y + 14, 3, 5); g.fillRect(x + 23, y + 19, 2, 2);
      if (off) { g.lineStyle(3, 0xC0392B, 1).lineBetween(x + 7, y + 7, x + 31, y + 31); }
    };
    draw();
    const toggle = () => { setFairMusicOff(this, !fairMusicOff()); draw(); };
    this.hit([x, y, 38, 38], toggle).setDepth(4001);
    this.key('M', toggle);
  }

  // 左上角分数牌（连击 ≥ 2 时下面挂飘带）
  scoreHud() {
    const h = this.L.nian.hud;
    this.add.image(h.score_plate.xy[0], h.score_plate.xy[1], 'mg_score_plate_112').setOrigin(0).setDepth(4000);
    const st = h.score_plate.text;
    this.scoreT = this.T({ ...st, x: h.score_plate.xy[0] + st.dx, y: h.score_plate.xy[1] + st.dy, anchor: 'mm', text: '0' }).map(o => o.setDepth(4002));
    this.comboImg = this.add.image(h.combo_ribbon.xy[0], h.combo_ribbon.xy[1], 'mg_combo_ribbon_big').setOrigin(0).setDepth(4001).setVisible(false);
    const ct = h.combo_ribbon.text;
    this.comboT = this.T({ ...ct, x: h.combo_ribbon.xy[0] + ct.dx, y: h.combo_ribbon.xy[1] + ct.dy, anchor: 'mm', text: '' }).map(o => o.setDepth(4002).setVisible(false));
  }
  setScore(n, combo = 0) {
    this.scoreT.forEach(o => o.setText(String(n)));
    const on = combo >= 2;
    this.comboImg.setVisible(on);
    this.comboT.forEach(o => o.setText('x' + combo).setVisible(on));
  }

  // 结算卡：分数、最高分、评级；破纪录有飘带；第一次通关盖章
  finish(game, res) {
    if (this.state === 'FINISHED') return;
    this.state = 'FINISHED';
    this.cleanup();
    if (res.cleared !== false) sfx(this, 'sfx_clear');   // 通关：综艺「叮叮叮」（12/20 C）；没过关不放
    const saved = saveResult(game, res);
    const c = this.openCard('mg_card_result');
    const tx = this.L.common.cards.texts.result;
    const lay = this.L.common.cards.layers;
    c.add(this.add.image(lay.grade_medal.x, lay.grade_medal.y, 'mg_grade_medal').setOrigin(0));
    c.add(this.add.image(182, 162, 'mg_grade_' + res.grade));
    const shown = game === 'mahjong' ? s => (s == null ? '—' : fmtTime(s)) : s => (s == null ? '—' : String(s));
    const words = { 1234: game === 'mahjong' && res.cleared === false ? '—' : shown(res.score), 5678: shown(saved.best) };
    tx.forEach(t => {
      if (t.text === 'New record!') return;
      this.T(t, words[t.text] ? { text: words[t.text] } : {}).forEach(o => c.add(o));
    });
    if (saved.newRecord) {
      c.add(this.add.image(lay.new_record_ribbon.x, lay.new_record_ribbon.y, 'mg_new_record_ribbon').setOrigin(0));
      this.T(tx.find(t => t.text === 'New record!')).forEach(o => c.add(o));
    }
    // 印章：拿到了就盖在红圈里；这一局是第一次通关，就做一个盖下去的动作
    c.add(this.add.image(lay.stamp_ring.x, lay.stamp_ring.y, 'mg_stamp_ring').setOrigin(0));
    const cx = lay.stamp_ring.x + lay.stamp_ring.w / 2, cy = lay.stamp_ring.y + lay.stamp_ring.h / 2;
    const st = this.add.image(cx, cy, 'mg_stampt_' + game).setVisible(saved.stamped);
    c.add(st);
    if (saved.firstClear) {
      st.setScale(2.2).setAlpha(0);
      this.tweens.add({ targets: st, scale: 1, alpha: 1, duration: 260, delay: 400, ease: 'Back.easeIn',
        onComplete: () => { this.cameras.main.shake(120, 0.004); } });
      // 12/21 vv：「新印章」原来压在「回到庙会」按钮下面，改成标题「Result」下面的一条小红横幅
      //   （破纪录时右上角有 New record 彩带，横幅就往左挪）
      const lx = saved.newRecord ? 230 : 320, ly = 94;
      const label = this.T({ text: `New stamp: ${GAMES[game].stamp}!`, x: lx, y: ly, size: 10, color: '#FCEBC8', anchor: 'mm', bold: true })[0];
      const bw = Math.ceil(label.width) + 20;
      const band = this.add.graphics();
      band.fillStyle(0x7A1E14, 1).fillRoundedRect(lx - bw / 2, ly - 9, bw, 18, 5);
      band.fillStyle(0xB8322A, 1).fillRoundedRect(lx - bw / 2 + 1, ly - 8, bw - 2, 16, 4);
      band.setAlpha(0); label.setAlpha(0);
      this.tweens.add({ targets: [band, label], alpha: 1, duration: 200, delay: 700 });
      c.add(band); c.add(label);
    }
    const again = () => { this.closeCard(); this.scene.restart(); };
    const back = () => this.toFair();
    this.hit(this.btnRect(tx.find(t => t.text === 'Play again'), 150, 34), again, c);
    this.hit(this.btnRect(tx.find(t => t.text === 'Back to Fair'), 150, 34), back, c);
    this.cardKey('SPACE', again);
    this.cardKey('ESC', back);
  }

  toFair() {
    this.closeCard();
    this.cleanup();
    this.scene.start('Fair', { from: this.scene.key });
  }
}

export function fmtTime(s) { return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; }
