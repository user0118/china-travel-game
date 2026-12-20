import { music } from '../audio.js';
// 英歌节奏 Yingge Beats（玩法说明 v2 第 3 节 + B 的 yingge/：横轨道在上，音符从右往左跑）
//   先选曲：出巡 90 BPM（易）/ 对棍 120 BPM（中，双押）/ 嘉年华 150 BPM（难，长按 + 连打）
//   键盘 ← ↓ ↑ →（或 D F J K），触屏点下面四个鼓
//   时间一律用音频播放位置（sound.seek），不用帧计时
//   判定：Perfect ±100 ms 300 分，Good ±200 ms 100 分，超出算 Miss（连击断）；每个音符只判一次
//   长按：按住到结尾；提前放开算 Miss。士气条：打中涨，Miss 降，降到 0 就结束（不算通关）
//   评级：准确率（Perfect 算 1、Good 算 0.7）≥95% S，≥85% A，≥70% B

import { MG, MiniScene, loadRec } from './common.js';

const LANES = ['L', 'D', 'U', 'R'];
const KEYS = { LEFT: 'L', DOWN: 'D', UP: 'U', RIGHT: 'R', D: 'L', F: 'D', J: 'U', K: 'R' };
const COLORS = { PERFECT: '#FFD86A', GOOD: '#9FD8A0', MISS: '#C9C2B8' };
const DANCERS = ['black', 'redblack', 'white', 'teal'];

export class YinggeScene extends MiniScene {
  constructor() { super('Yingge'); }

  preload() {
    MiniScene.loadCommon(this);
    const Y = 'yingge/';
    this.img('yg_bg', Y + 'scene_yingge_game_bg.png');
    ['track_strip_640', 'track_panel', 'combo_drum', 'judge_ring', 'morale_bar', 'morale_medal', 'title_plate'].forEach(n => this.img('yg_' + n, Y + 'ui/' + n + '.png'));
    LANES.forEach(l => {
      this.img('yg_note_' + l, Y + `ui/note_${l}.png`);
      this.img('yg_hb_' + l, Y + `ui/hold_body_${l}.png`);
      this.img('yg_ht_' + l, Y + `ui/hold_tail_${l}.png`);
      this.img('yg_btn_' + l, Y + `ui/btn_${l}.png`);
      this.img('yg_btnp_' + l, Y + `ui/btn_${l}_pressed.png`);
    });
    DANCERS.forEach(d => {
      if (!this.textures.exists('yg_d_' + d)) this.load.spritesheet('yg_d_' + d, `assets/chaoshan_v1.2/npc/npc_cs_yingge_${d}.png`, { frameWidth: 32, frameHeight: 48 });
      this.img('yg_st_' + d, Y + `dancers/yingge_${d}_stumble.png`);
    });
    [1, 2, 3].forEach(i => this.img('mg_howto_yingge' + (i - 1), Y + `howto_yingge_step${i}.png`));
    ['drum_awakening', 'street_parade', 'victory_dance'].forEach(k => { if (!this.cache.json.exists('yg_chart_' + k)) this.load.json('yg_chart_' + k, MG + Y + `chart_${k}.json`); });
  }

  create(data) {
    this.setup();
    this.Y = this.L.yingge;
    const T = this.Y.track;
    this.add.image(0, 0, 'yg_bg').setOrigin(0);
    // 舞者（3 倍，脚底对齐）
    this.dancers = this.Y.dancers.list.map((d, i) => {
      const name = DANCERS[i];
      const sp = this.add.sprite(d.x, d.feet, 'yg_d_' + name, i % 3).setOrigin(0.5, 1).setScale(3);
      const st = this.add.image(d.x, d.feet + 3, 'yg_st_' + name).setOrigin(0.5, 1).setScale(3).setVisible(false);
      return { sp, st, i, busy: 0 };
    });
    this.add.image(T.strip.xy[0], T.strip.xy[1], 'yg_track_strip_640').setOrigin(0);
    this.noteLayer = this.add.layer();
    this.add.image(T.panel.xy[0], T.panel.xy[1], 'yg_track_panel').setOrigin(0);
    this.add.image(T.combo_drum.xy[0], T.combo_drum.xy[1], 'yg_combo_drum').setOrigin(0);
    this.comboNum = this.T({ ...T.combo_text[0], text: '0' });
    this.T(T.combo_text[1]);
    const jr = T.judge_ring.center;
    this.add.image(jr[0], jr[1], 'yg_judge_ring');
    this.flash = this.add.circle(jr[0], jr[1], 15, 0xFCEBC8, 0.6).setVisible(false);
    const pr = T.progress.rect;
    this.add.rectangle(pr[0], pr[1], pr[2], pr[3], 0x3A150C).setOrigin(0);
    this.prog = this.add.rectangle(pr[0], pr[1] + 1, 0, pr[3] - 2, 0x78C8E6).setOrigin(0);

    // HUD
    this.scoreHud();
    const H = this.Y.hud;
    this.add.image(H.title_plate.xy[0], H.title_plate.xy[1], 'yg_title_plate').setOrigin(0);
    this.titleT = this.T({ ...H.title_plate.text, x: H.title_plate.xy[0] + H.title_plate.text.dx, y: H.title_plate.xy[1] + H.title_plate.text.dy, anchor: 'mm', text: '' });
    const mb = H.morale_bar.xy;
    this.add.image(mb[0], mb[1], 'yg_morale_bar').setOrigin(0);
    this.moraleFill = this.add.rectangle(mb[0] + 5, mb[1] + 6, 0, 20 - 13, 0x60C46E).setOrigin(0);
    this.medal = this.add.image(H.morale_medal.xy[0], H.morale_medal.xy[1], 'yg_morale_medal').setOrigin(0);
    const pb = H.pause_btn.xy;
    this.add.image(pb[0], pb[1], 'mg_pause_btn').setOrigin(0).setDepth(4000);
    this.hit([pb[0], pb[1], 38, 38], () => this.pause()).setDepth(4001);
    this.key('P', () => this.pause());
    this.key('ESC', () => this.pause());
    this.clickButton(pb[0] - 44, pb[1]);   // 节奏游戏不放「♪」，只放「嗒」开关

    // 触屏的四个鼓
    if (this.sys.game.device.input.touch) {
      const B = this.Y.touch_buttons;
      LANES.forEach(l => {
        const [x, y] = B.centers[l];
        const im = this.add.image(x, y, 'yg_btn_' + l).setDepth(4000).setInteractive();
        im.on('pointerdown', () => { im.setTexture('yg_btnp_' + l); this.press(l); });
        const up = () => { im.setTexture('yg_btn_' + l); this.release(l); };
        im.on('pointerup', up); im.on('pointerout', up);
      });
    }
    Object.keys(KEYS).forEach(k => {
      const down = e => { if (!e.repeat) this.press(KEYS[k]); };
      const up = () => this.release(KEYS[k]);
      this.input.keyboard.on('keydown-' + k, down);
      this.input.keyboard.on('keyup-' + k, up);
      this.keys.push(['keydown-' + k, down], ['keyup-' + k, up]);
    });

    this.score = 0; this.combo = 0; this.bestCombo = 0;
    this.morale = 0.5; this.setMorale();
    this.held = {};
    const song = data && data.song;
    if (song) return this.loadSong(song);
    const pick = () => this.chooseSong();
    if (loadRec().tutorial.yingge) pick();
    else this.howto('yingge', { steps: this.Y.howto.steps, texts: this.Y.howto.texts }, pick);
  }

  // ---------- 选曲 ----------
  chooseSong() {
    const c = this.openCard(null);
    const g = this.add.graphics();
    g.fillStyle(0x5A1A12, 1).fillRoundedRect(150, 60, 340, 240, 8);
    g.fillStyle(0xFCEBC8, 1).fillRoundedRect(153, 63, 334, 234, 6);
    g.lineStyle(1, 0xC8963C, 1).strokeRoundedRect(159, 69, 322, 222, 4);
    c.add(g);
    this.T({ text: 'Choose a song', x: 320, y: 88, size: 16, color: '#5A1A12', anchor: 'mm', bold: true }).forEach(o => c.add(o));
    const songs = this.Y.songs;
    this.songSel = 0;
    const rows = songs.map((s, i) => {
      const y = 126 + i * 50;
      const bg = this.add.graphics();
      c.add(bg);
      const stars = '★'.repeat(i + 1) + '☆'.repeat(2 - i);
      this.T({ text: `${s.title}  ${s.zh}`, x: 182, y: y - 6, size: 12, color: '#4A2414', anchor: 'lm', bold: true }).forEach(o => c.add(o));
      this.T({ text: `${s.bpm} BPM  ${stars}`, x: 182, y: y + 9, size: 10, color: '#7A4224', anchor: 'lm' }).forEach(o => c.add(o));
      this.hit([168, y - 20, 304, 42], () => { if (this.songSel === i) this.startSong(i); else this.selSong(i); }, c).on('pointerover', () => this.selSong(i));
      return { bg, y };
    });
    this.T({ text: '↑ ↓ choose   Space play   Esc back', x: 320, y: 280, size: 10, color: '#7A4224', anchor: 'mm' }).forEach(o => c.add(o));
    this.songRows = rows;
    this.selSong(0);
    this.cardKey('UP', () => this.selSong((this.songSel + 2) % 3));
    this.cardKey('DOWN', () => this.selSong((this.songSel + 1) % 3));
    this.cardKey('SPACE', () => this.startSong(this.songSel));
    this.cardKey('ENTER', () => this.startSong(this.songSel));
    this.cardKey('ESC', () => this.toFair());
  }
  selSong(i) {
    this.songSel = i;
    this.songRows.forEach((r, k) => {
      r.bg.clear();
      r.bg.fillStyle(k === i ? 0xF6C85A : 0xF3DDB0, 1).fillRoundedRect(168, r.y - 20, 304, 42, 6);
      if (k === i) r.bg.lineStyle(2, 0xA0461F, 1).strokeRoundedRect(168, r.y - 20, 304, 42, 6);
    });
  }
  startSong(i) {
    this.closeCard();
    this.loadSong(this.Y.songs[i].key);
  }

  loadSong(key) {
    this.songKey = key;
    this.chart = this.cache.json.get('yg_chart_' + key);
    this.titleT.forEach(o => o.setText(this.chart.song));
    this.beatMs = 60000 / this.chart.bpm;
    this.notes = this.chart.notes.map((n, i) => ({ ...n, i, judged: false, sp: null }));
    const ak = 'yg_song_' + key;
    const go = () => this.play(ak);
    if (this.cache.audio.exists(ak)) return go();
    const loading = this.T({ text: 'Loading drums…', x: 320, y: 200, size: 12, color: '#FCEBC8', anchor: 'mm', bold: true });
    this.load.audio(ak, this.chart.audio.map(a => MG + 'yingge/' + a));
    this.load.once('complete', () => { loading.forEach(o => o.destroy()); go(); });
    this.load.start();
  }

  play(ak) {
    music(this, null, 300);   // 跳舞时只听鼓乐
    this.music = this.sound.add(ak);
    this.music.once('complete', () => this.end(true));
    this.music.play();
    this.state = 'PLAYING';
  }

  pos() { return this.music ? this.music.seek * 1000 : 0; }

  // ---------- 每帧 ----------
  update() {
    if (this.state !== 'PLAYING' || !this.music) return;
    const t = this.pos();
    const speed = 140 / this.beatMs;
    const jx = 110;
    this.prog.width = Math.min(1, t / this.chart.length_ms) * 640;
    for (const n of this.notes) {
      if (n.done) continue;
      const x = jx + (n.time_ms - t) * speed;
      if (x > 680) break;
      // 过了判定窗还没按：Miss
      if (!n.judged && t - n.time_ms > 200) { this.judge(n, 'MISS'); }
      if (n.hold_ms && n.holding && t >= n.time_ms + n.hold_ms) { this.holdDone(n); }
      const endX = n.hold_ms ? jx + (n.time_ms + n.hold_ms - t) * speed : x;
      if (endX < -20 && (n.judged || x < -20)) { this.dropNote(n); continue; }
      if (!n.sp) this.makeNote(n);
      const headX = n.holding ? jx : x;
      if (n.sp) n.sp.x = headX;
      if (n.body) {
        const w = Math.max(0, endX - headX);
        n.body.x = headX; n.body.width = w;
        n.tail.x = headX + w;
      }
    }
    this.beat(t);
  }

  makeNote(n) {
    if (n.hold_ms) {
      n.body = this.add.tileSprite(0, 90 - 7, 4, 14, 'yg_hb_' + n.lane).setOrigin(0);
      n.tail = this.add.image(0, 90 - 7, 'yg_ht_' + n.lane).setOrigin(0);
      this.noteLayer.add([n.body, n.tail]);
    }
    n.sp = this.add.image(700, 90, 'yg_note_' + n.lane);
    this.noteLayer.add(n.sp);
  }
  dropNote(n) {
    n.done = true;
    [n.sp, n.body, n.tail].forEach(o => o && o.destroy());
    n.sp = n.body = n.tail = null;
  }

  // ---------- 按键判定 ----------
  press(lane) {
    if (this.state !== 'PLAYING') return;
    this.held[lane] = true;
    const t = this.pos();
    let best = null;
    for (const n of this.notes) {
      if (n.time_ms - t > 200) break;
      if (n.judged || n.lane !== lane) continue;
      if (Math.abs(n.time_ms - t) <= 200 && (!best || Math.abs(n.time_ms - t) < Math.abs(best.time_ms - t))) best = n;
    }
    if (!best) return;
    const dt = Math.abs(best.time_ms - t);
    this.judge(best, dt <= 100 ? 'PERFECT' : 'GOOD');
    this.flash.setVisible(true);
    this.later(100, () => this.flash.setVisible(false));
    if (best.hold_ms) { best.holding = true; if (best.sp) best.sp.setVisible(true); }
    else this.dropNote(best);
  }
  release(lane) {
    this.held[lane] = false;
    if (this.state !== 'PLAYING') return;
    const t = this.pos();
    this.notes.forEach(n => {
      if (n.holding && n.lane === lane) {
        n.holding = false;
        if (t < n.time_ms + n.hold_ms - 150) { this.verdict('MISS'); this.breakCombo(); this.stumble(); }
        else this.holdDone(n);
        this.dropNote(n);
      }
    });
  }
  holdDone(n) {
    if (!n.holding) return;
    n.holding = false;
    this.addScore(100);
    this.dropNote(n);
  }

  judge(n, v) {
    n.judged = true;
    this.counts = this.counts || { PERFECT: 0, GOOD: 0, MISS: 0 };
    this.counts[v] += 1;
    this.verdict(v);
    if (v === 'MISS') {
      this.breakCombo();
      this.morale = Math.max(0, this.morale - 0.08);
      this.stumble();
      if (n.sp) n.sp.setAlpha(0.4);
      if (this.morale <= 0) { this.setMorale(); return this.end(false); }
    } else {
      this.combo += 1;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      this.addScore(v === 'PERFECT' ? 300 : 100);
      this.morale = Math.min(1, this.morale + (v === 'PERFECT' ? 0.03 : 0.015));
      this.cheer(v === 'PERFECT' ? 4 : 1 + Math.floor(Math.random() * 2));
    }
    this.setMorale();
    this.comboNum.forEach(o => o.setText(String(this.combo)));
  }
  addScore(p) { this.score += p; this.setScore(this.score, 0); }
  breakCombo() { this.combo = 0; this.comboNum.forEach(o => o.setText('0')); }
  setMorale() {
    this.moraleFill.width = (200 - 12) * this.morale;
    this.medal.setAlpha(this.morale >= 1 ? 1 : 0.6);
  }

  // 判定字：带描边，往上弹 6 px，停 300 ms 消失
  verdict(v) {
    if (this.vText) this.vText.forEach(o => o.destroy());
    const J = this.Y.judgement_text;
    const out = [];
    for (const dx of [-2, 0, 2]) for (const dy of [-2, 0, 2]) if (dx || dy) out.push(...this.T({ text: v, x: J.x + dx, y: J.y_from + dy, size: J.size, color: '#3B1E14', anchor: 'mm', bold: true }));
    out.push(...this.T({ text: v, x: J.x, y: J.y_from, size: J.size, color: COLORS[v], anchor: 'mm', bold: true }));
    out.forEach(o => o.setDepth(3000));
    this.vText = out;
    const dy = J.y_to - J.y_from;
    this.tweens.add({ targets: out, y: `+=${dy}`, duration: 120, ease: 'Quad.easeOut' });
    this.later(420, () => { if (this.vText === out) { out.forEach(o => o.destroy()); this.vText = null; } });
  }

  // ---------- 舞者 ----------
  beat(t) {
    const b = Math.floor((t - this.chart.offset_ms) / this.beatMs);
    if (b === this.lastBeat) return;
    this.lastBeat = b;
    this.dancers.forEach(d => { if (!d.busy) d.sp.setFrame(((b + d.i) % 3 + 3) % 3); });
  }
  cheer(n) {
    const who = n >= 4 ? this.dancers : Phaser.Utils.Array.Shuffle([...this.dancers]).slice(0, n);
    who.forEach(d => {
      if (d.st.visible) return;
      d.busy += 1;
      d.sp.setFrame(3);
      this.later(260, () => { d.busy -= 1; });
    });
  }
  stumble() {
    Phaser.Utils.Array.Shuffle([...this.dancers]).slice(0, 1 + Math.floor(Math.random() * 2)).forEach(d => {
      d.busy += 1;
      d.sp.setVisible(false); d.st.setVisible(true);
      this.later(400, () => { d.busy -= 1; d.sp.setVisible(true); d.st.setVisible(false); });
    });
  }

  end(cleared) {
    if (this.state === 'FINISHED') return;
    if (this.music) this.music.stop();
    const c = this.counts || { PERFECT: 0, GOOD: 0, MISS: 0 };
    const total = this.notes.length;
    const acc = total ? (c.PERFECT + c.GOOD * 0.7) / total : 0;
    let grade = acc >= 0.95 ? 'S' : acc >= 0.85 ? 'A' : acc >= 0.7 ? 'B' : 'C';
    if (!cleared) grade = 'C';
    if (cleared && grade === 'S') this.dancers.forEach(d => { d.busy += 1; d.sp.setFrame(3); });
    this.state = 'ENDING';
    this.time.delayedCall(cleared ? 900 : 600, () => { this.state = 'PLAYING'; this.finish('yingge', { score: this.score, grade, combo: this.bestCombo, cleared }); });
  }
}
