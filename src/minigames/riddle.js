// 猜灯谜 Lantern Riddles（玩法说明 v2 第 2 节 + B 的 riddle/）
//   灯谜墙上 9 盏灯笼：上排易、中排中、下排难，每排三类各一题（红 = 年俗、金 = 字谜、蓝 = 冷知识）
//   点灯笼 → 谜题卡：三选一，限时 15 秒；答对 +100，连击每多一次再 +50；答错或超时灯笼变暗，显示解释
//   每局 2 次 Hint（去掉一个错误选项）。评级：9 题全对 S，≥7 A，≥5 B，其余 C
//   出题：优先抽最近没出过的题（纪录里存最近两局的题号）

import { MG, MiniScene, loadRec, saveRec } from './common.js';

const LIMIT = 15;
const CATS = ['custom', 'character', 'fact'];
const LEVELS = ['easy', 'medium', 'hard'];

export class RiddleScene extends MiniScene {
  constructor() { super('Riddle'); }

  preload() {
    MiniScene.loadCommon(this);
    this.img('rd_bg', 'riddle/scene_lantern_wall_bg.png');
    ['red', 'gold', 'blue'].forEach(c => ['off', 'lit', 'dim'].forEach(s => this.img(`rd_${c}_${s}`, `riddle/lanterns/lantern_${c}_${s}.png`)));
    this.img('rd_glow', 'riddle/lanterns/lantern_glow.png');
    ['riddle_card', 'btn_answer', 'btn_right', 'btn_wrong', 'icon_check', 'part_box'].forEach(n => this.img('rd_' + n, 'riddle/card/' + n + '.png'));
    this.img('rd_mimi', 'riddle/mimi_think_riddle.png');
    [1, 2, 3].forEach(i => this.img('mg_howto_lantern' + (i - 1), `riddle/howto_riddle_step${i}.png`));
    if (!this.cache.json.exists('rd_bank')) this.load.json('rd_bank', MG + 'riddle/riddles.json');
    if (!this.cache.json.exists('rd_zh')) this.load.json('rd_zh', 'data/riddles_zh.json');   // 中文模式的题目和选项
    // 字谜的部件（日 + 月）在我们自己那份题库里
    if (!this.cache.json.exists('rd_parts')) this.load.json('rd_parts', 'data/riddles.json');
  }

  create() {
    this.setup();
    this.R = this.L.riddle;
    this.add.image(0, 0, 'rd_bg').setOrigin(0);
    this.scoreHud();
    this.pauseButton();
    this.score = 0; this.combo = 0; this.bestCombo = 0; this.right = 0; this.done = 0; this.hints = 2;
    this.pickRiddles();
    this.drawLanterns();
    const start = () => { this.state = 'PLAYING'; this.hintMimi(); };
    if (loadRec().tutorial.lantern) start();
    else this.howto('lantern', this.R.howto, start);
  }

  // 每类易、中、难各一题；同一格里优先挑最近两局没出过的
  pickRiddles() {
    const bank = this.cache.json.get('rd_bank').riddles;
    const mine = (this.cache.json.get('rd_parts') || {}).riddles || [];
    const parts = Object.fromEntries(mine.filter(r => r.parts).map(r => [r.id, r.parts]));
    const rec = loadRec();
    const recent = new Set(rec.recent.lantern || []);
    this.riddles = [];
    LEVELS.forEach(lv => CATS.forEach(cat => {
      const pool = Phaser.Utils.Array.Shuffle(bank.filter(r => r.category === cat && r.difficulty === lv));
      pool.sort((a, b) => recent.has(a.id) - recent.has(b.id));
      const r = pool[0];
      this.riddles.push({ ...r, parts: parts[r.id] });
    }));
    rec.recent.lantern = [...this.riddles.map(r => r.id), ...(rec.recent.lantern || [])].slice(0, 18);
    saveRec(rec);
  }

  drawLanterns() {
    const color = c => Object.keys(this.R.wall.colors).find(k => this.R.wall.colors[k] === c);
    this.lanterns = this.riddles.map((r, i) => {
      const [hx, hy] = this.R.wall.hooks[i];
      const col = color(r.category);
      const glow = this.add.image(hx - 7 - 6, hy - 2 - 4, 'rd_glow').setOrigin(0).setVisible(false);
      const img = this.add.image(hx - 7, hy - 2, `rd_${col}_off`).setOrigin(0);
      const L = { r, col, img, glow, state: 'off' };
      this.hit([hx - 12, hy - 6, 26, 30], () => this.open(i));
      // 还没猜的灯笼轻轻晃
      L.tw = this.tweens.add({ targets: img, angle: { from: -4, to: 4 }, duration: 900 + i * 37, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      img.setOrigin(0.5, 0).setPosition(hx + 1, hy - 2);
      glow.setPosition(hx - 13, hy - 6);
      return L;
    });
    // 键盘：1–9 打开对应的灯笼
    for (let k = 1; k <= 9; k++) this.key(['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'][k - 1], () => this.open(k - 1));
    this.T({ text: 'Tap a lantern (or press 1–9)', x: 320, y: 350, size: 10, color: '#FCEBC8', anchor: 'mm' });
  }

  hintMimi() {
    if (this.tip) this.tip.forEach(o => o.destroy());
    this.tip = this.T({ text: `${9 - this.done} lanterns left`, x: 320, y: 30, size: 12, color: '#FCEBC8', anchor: 'mm', bold: true });
  }

  // 谜题卡
  open(i) {
    const L = this.lanterns[i];
    if (this.state !== 'PLAYING' || this.card || !L || L.state !== 'off') return;
    const r = L.r, C = this.R.card;
    const c = this.openCard('rd_riddle_card');
    c.add(this.add.image(C.mimi.feet_left[0], C.mimi.feet_left[1] - 107, 'rd_mimi').setOrigin(0));
    this.T(C.title).forEach(o => c.add(o));
    // 题目：一行放得下用 16 px，放不下改 12 px 两行
    const q = C.question;
    // 中文模式：题目、选项、解释都用中文（data/riddles_zh.json）
    const Z = window.__NH_ZH ? (this.cache.json.get('rd_zh') || {})[r.id] : null;
    // 中文按字数分行（20 字一行，尽量在标点后断开），不然最后一个标点会单独掉到第二行
    const wrapZh = t => {
      if (t.length <= 20) return t;
      let cut = -1;
      for (let i = Math.min(20, t.length - 2); i >= 8; i--) if ('，。？！：；、'.includes(t[i - 1])) { cut = i; break; }
      if (cut < 0) cut = Math.ceil(t.length / 2);
      return t.slice(0, cut) + '\n' + t.slice(cut);
    };
    const qText = Z ? wrapZh(Z.q) : r.question;
    const optText = o => (Z && Z.o ? Z.o[r.options.indexOf(o)] || o : o);
    let qt = this.T({ text: qText, x: q.x, y: q.one_line.y, size: q.one_line.size, anchor: 'mm' });
    if (qt[0].width > 300) {
      qt.forEach(o => o.destroy());
      qt = this.T({ text: qText, x: q.x, y: 135, size: 12, anchor: 'mm', wrap: 296, lineSpacing: 3 });
      if (qt[0].height > 40) qt[0].setFontSize(10);
    }
    qt.forEach(o => c.add(o));
    // 中间面板：字谜写「部件 + 部件 = ?」，其他写分类名
    const P = C.panel;
    const panel = this.add.container(0, 0);
    c.add(panel);
    if (r.category === 'character' && r.parts && r.parts.length === 2) {
      P.parts.boxes.forEach((b, k) => {
        panel.add(this.add.image(b[0], b[1], 'rd_part_box').setOrigin(0));
        panel.add(this.T({ text: k < 2 ? r.parts[k] : '?', x: (b[0] + b[2]) / 2 + 1, y: (b[1] + b[3]) / 2, size: P.parts.size, anchor: 'mm', color: k < 2 ? '#4A2414' : '#A0461F' })[0]);
      });
      panel.add(this.T({ text: '+', x: P.parts.plus[0], y: P.parts.plus[1], size: 16, anchor: 'mm', bold: true })[0]);
      panel.add(this.T({ text: '=', x: P.parts.equals[0], y: P.parts.equals[1], size: 16, anchor: 'mm', bold: true })[0]);
    } else {
      const names = this.cache.json.get('rd_bank').categories;
      panel.add(this.T({ text: `${names[r.category].name}   ${r.difficulty}`, x: P.tag.x, y: P.tag.y, size: P.tag.size, color: P.tag.color, anchor: 'mm' })[0]);
    }
    // 三个答案按钮（打乱顺序）
    const B = C.buttons;
    const opts = Phaser.Utils.Array.Shuffle([...r.options]);
    const btns = opts.map((o, k) => {
      const [x0, y0, x1, y1] = B.boxes[k];
      const bg = this.add.image(x0, y0, 'rd_btn_answer').setOrigin(0);
      const t = this.T({ text: optText(o), x: (x0 + x1) / 2, y: (y0 + y1) / 2, size: B.text.size, color: B.text.color, anchor: 'mm' })[0];
      if (t.width > 160) t.setFontSize(12);
      c.add([bg, t]);
      const z = this.hit([x0, y0, x1 - x0, y1 - y0], () => answer(k), c);
      return { o, bg, t, z, gone: false };
    });
    // Hint 和秒表
    const H = C.hint;
    const hintT = this.T({ text: String(this.hints), x: H.count.x, y: H.count.y, size: H.count.size, anchor: 'mm', bold: true })[0];
    c.add(this.T({ ...H.label, color: '#4A2414' })[0]);
    c.add(hintT);
    const useHint = () => {
      if (this.hints <= 0 || answered) return;
      const wrong = btns.filter(b => b.o !== r.answer && !b.gone);
      if (wrong.length <= 1) return;
      const b = Phaser.Utils.Array.GetRandom(wrong);
      b.gone = true; b.bg.setAlpha(0.35); b.t.setAlpha(0.35); b.z.disableInteractive();
      this.hints -= 1;
      hintT.setText(String(this.hints));
    };
    this.hit([H.box[0], H.box[1], H.box[2] - H.box[0], H.box[3] - H.box[1]], useHint, c);
    const Tm = C.timer;
    let left = LIMIT;
    const timerT = this.T({ text: String(left), x: Tm.x, y: Tm.y, size: Tm.size, anchor: 'mm', bold: true });
    timerT.forEach(o => c.add(o));
    let answered = false;
    const tick = this.time.addEvent({ delay: 1000, repeat: LIMIT - 1, callback: () => {
      left -= 1;
      timerT.forEach(o => o.setText(String(left)).setColor(left <= 5 ? '#A0461F' : '#4A2414'));
      if (left <= 0) answer(-1);
    } });
    this.timers.push(tick);
    // 选答案：答对换绿底加勾；答错换砖红、字变米色，正确答案也亮出来；面板换成解释
    const answer = k => {
      if (answered) return;
      answered = true;
      tick.remove(false);
      const ok = k >= 0 && btns[k].o === r.answer;
      btns.forEach((b, j) => {
        b.z.disableInteractive();
        if (b.o === r.answer) {
          b.bg.setTexture('rd_btn_right').setAlpha(1); b.t.setAlpha(1);
          b.t.x += 8;   // 让出左边的勾
          c.add(this.add.image(B.boxes[j][0] + B.check.dxy[0], B.boxes[j][1] + B.check.dxy[1], 'rd_icon_check').setOrigin(0));
        } else if (j === k) { b.bg.setTexture('rd_btn_wrong'); b.t.setColor(B.text.wrong_color); }
      });
      if (ok) {
        this.combo += 1; this.right += 1;
        this.bestCombo = Math.max(this.bestCombo, this.combo);
        this.score += 100 + (this.combo - 1) * 50;
      } else this.combo = 0;
      this.setScore(this.score, this.combo);
      panel.removeAll(true);
      let ex = (Z && r.explain_zh) || r.explain || '';
      if (k < 0) ex = (Z ? '时间到！' : "Time's up! ") + ex;
      const et = this.T({ text: ex, x: P.explain.x, y: P.explain.y_center, size: 12, anchor: 'mm', wrap: 300, lineSpacing: 3 })[0];
      if (et.height > 46) et.setFontSize(10);
      panel.add(et);
      timerT.forEach(o => o.setVisible(false));
      c.add(this.T({ text: ok ? 'Right!  Tap to go on' : 'Tap to go on', x: 320, y: 334, size: 10, color: '#FCEBC8', anchor: 'mm', bold: true })[0]);
      const go = () => {
        this.closeCard();
        L.tw.stop(); L.img.setAngle(0);
        L.state = ok ? 'lit' : 'dim';
        L.img.setTexture(`rd_${L.col}_${L.state}`);
        L.glow.setVisible(ok);
        if (ok) this.tweens.add({ targets: L.glow, alpha: { from: 0.4, to: 1 }, duration: 700, yoyo: true, repeat: -1 });
        this.done += 1;
        this.hintMimi();
        if (this.done >= 9) this.later(500, () => this.end());
      };
      this.later(250, () => {
        this.hit([0, 0, 640, 360], go, c);
        this.cardKey('SPACE', go);
        this.cardKey('ENTER', go);
      });
    };
    this.cardKey('ONE', () => answer(0));
    this.cardKey('TWO', () => answer(1));
    this.cardKey('THREE', () => answer(2));
    this.cardKey('H', useHint);
  }

  end() {
    const n = this.right;
    const grade = n >= 9 ? 'S' : n >= 7 ? 'A' : n >= 5 ? 'B' : 'C';
    this.finish('lantern', { score: this.score, grade, combo: this.bestCombo });
  }
}
