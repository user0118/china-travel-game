// 《年好！》  潮汕章的结尾界面（B 的 chaoshan_v1：对比卡、核查报告、数据新闻页、分享卡）
//
//   { "compare": true }   对比卡「马来西亚 vs 潮汕」：只给入境卡上选马来西亚的玩家看（卡上写的是 In Malaysia）
//   { "wait": 2000 }      停 2 秒（英歌表演先跳一会儿，咩咩再说话）
//   { "ending": true }    核查报告 → 数据新闻页 / 分享卡
// 报告上的数字按玩家这一路的结果填：核查了几条说法、猜对几条、「对，但是……」几条、存了几张服务卡。
// 数据新闻页五页的图表和引语还是 B 的占位（等 A 的 Reddit 数据、C 的采访）。

const CITIES = ['Shanghai', 'Beijing', 'Chengdu', 'Chaoshan'];

// C 12/12 的采访引语（五位受访者都同意引用；只写编号和国籍，不写名字）。R5 原话是中文，这里是英文翻译
const INTERVIEWS = [
  { topic: 'How people first see it', en: 'My only image about it comes from Instagram reels.', who: 'R4, Tanzania' },
  { topic: 'Where info comes from', en: 'It looks like DeepSeek information is always updated.', who: 'R3, Zambia' },
  { topic: 'How it feels', en: "It's much more lively here. And people here cherish it so much, I can feel their joy and happiness.", who: 'R1, Indonesia' },
  { topic: 'A myth', en: "All the streets that are usually busy, it's going to be dead empty.", who: 'R2, Indonesia' },
  { topic: 'Language is not everything', en: 'Knowing the language and getting used to studying and living here are two different things.', who: 'R5, Malaysia (translated)' }
];

export const EndingMixin = {
  // 停一会儿，再往下走
  waitStep(ms) {
    this.clearUI();
    this.mode = 'anim2';
    this.time.delayedCall(ms, () => this.next());
  },

  // ---------- 对比卡 ----------
  showCompare() {
    if (this.profile.nationality !== 'Malaysia') return this.next();
    this.clearUI();
    this.mode = 'screen';
    const spec = this.W.ui2.compare_traditions;
    const extra = [];
    if (spec.mimi) extra.push(this.add.image(spec.mimi.x, spec.mimi.y, this.tk(spec, spec.mimi.file)).setOrigin(0));
    // 每一行中间的「=」：四行内容等 C，暂时都一样
    const eq = spec.eq_icon;
    if (eq) spec.rows_y.forEach(y => extra.push(this.add.image(eq.x, eq.y_top_row1 + (y - spec.rows_y[0]), this.tk(spec, eq.file)).setOrigin(0)));
    const items = this.screen2('compare_traditions', { extra, mimi: false });
    this.endButton(items, 'Got it', () => this.next(), true);
  },

  // 在界面上按字找按钮，点它或按空格
  endButton(items, label, fn, primary = false) {
    const t = (items || []).find(o => o && o.text === label);
    if (!t) { if (primary) this.primary2(null, fn); return; }
    const b = t.getBounds();
    const r = [b.x - 18, b.y - 6, b.width + 36, b.height + 12];
    if (primary) this.primary2(r, fn); else this.hot(r, fn);
  },

  // ---------- 核查报告 ----------
  reportNumbers() {
    const qs = this.W.quizzes, g = this.S.guesses || {};
    const ids = Object.keys(g).filter(id => qs[id]);
    const right = ids.filter(id => g[id] === qs[id].answer).length;
    const but = ids.filter(id => qs[id].card && qs[id].card.reveal === 'reveal_but').length;
    return { checked: ids.length, right, but, cards: (this.S.cards || []).length, pct: ids.length ? Math.round(right / ids.length * 100) : 0 };
  },

  showEnding() {
    this.clearUI();
    this.mode = 'screen';
    if (this.hud) this.hud.setVisible(false);
    const spec = this.W.ui2.fact_check_report;
    const n = this.reportNumbers();
    const extra = [];
    if (spec.mimi) extra.push(this.add.image(spec.mimi.x, spec.mimi.y, this.tk(spec, spec.mimi.file)).setOrigin(0));
    // 「14」出现两次（核查条数、猜对的分母），按位置改
    const text = {};
    (spec.text || []).forEach((t, i) => {
      if (t.text === '14') text[i] = String(n.checked);
      if (t.text === '9') text[i] = String(n.right);
      if (t.text === '3') text[i] = String(n.but);
      if (t.text === '6') text[i] = String(n.cards);
      // 「2027 goal 67%」的进度条画在底图里，含义等 C 定，先不改
    });
    const items = this.screen2('fact_check_report', { text, extra, mimi: false });
    this.endButton(items, 'Open data story', () => this.showDataStory(0), true);
    this.endButton(items, 'Make my card', () => this.showShareCard());
  },

  // ---------- 数据新闻页（B 12/13：4 页，数据是 A、C 的 YouTube 评论编码）+ 第 5 页 C 的采访 ----------
  // 第 5 页 B 还没画底图：先用第 4 页的底图，图表区盖掉写引语（一次一句，Next 换下一句），
  // 页码点从底图上剪下来重新排成 5 个
  showDataStory(page, quote = 0) {
    this.clearUI();
    this.mode = 'screen';
    const D = this.W.dataStory;
    const keys = D ? Object.keys(D.pages) : [];
    if (!keys.length) return this.showEnding();
    const total = keys.length + 1;
    const isTalk = page >= keys.length;
    const pg = D.pages[keys[Math.min(page, keys.length - 1)]];
    // 点统一从第 4 页的底图剪（那页实心点在最右边，空心点位置固定）
    const dotTex = 'u2:' + D._dir + D.pages[keys[keys.length - 1]].layer;
    const id = 'data_story_' + (isTalk ? 'p5' : keys[page]);
    let text = pg.text;
    const extra = [];
    // 页码点：盖掉原来 4 个，排 5 个（空心 12×12，当前页实心 16×16，间距 22）
    extra.push(this.add.rectangle(270, 61, 110, 22, 0xFFEED0).setOrigin(0));
    for (let i = 0; i < total; i++) {
      const cx = 321 + (i - (total - 1) / 2) * 22;
      const [sx, sy, w] = i === page ? [346, 64, 16] : [282, 66, 12];
      extra.push(this.add.image(cx - w / 2 - sx, 72 - w / 2 - sy, dotTex).setOrigin(0).setCrop(sx, sy, w, w));
    }
    if (isTalk) {
      const Q = INTERVIEWS[quote];
      const swap = { 'Visa talk': 'Travelers say', 'Visa talk peaked in 2025.': 'Reels and AI shape first', 'Even so, practical': 'ideas. Being there feels', 'questions stay rare.': 'different, and harder.', 'Per 1,000 comments, keyword match': '5 interviews by our team, 2026' };
      text = pg.text.filter(t => !/^\d+$/.test(t.text) || t.y < 60).map(t => (swap[t.text] ? { ...t, text: swap[t.text] } : t)).filter(t => !/^20\d\d$/.test(t.text));
      extra.push(this.add.rectangle(50, 117, 258, 156, 0xFCEBCC).setOrigin(0));
      extra.push(...this.t2({ text: Q.topic, x: 66, y: 130, size: 10, color: '#A0461F', anchor: 'lm', bold: true }));
      extra.push(this.add.text(66, 142, `\u201C${Q.en}\u201D`, { fontFamily: this.FONT, fontSize: '12px', color: '#4A2414', lineSpacing: 5, wordWrap: { width: 228, useAdvancedWrap: true }, resolution: this.res() }).setOrigin(0));
      extra.push(...this.t2({ text: Q.who, x: 294, y: 246, size: 10, color: '#4A2414', anchor: 'rm' }));
      extra.push(...this.t2({ text: `${quote + 1} / ${INTERVIEWS.length}`, x: 66, y: 262, size: 10, color: '#8A6A50', anchor: 'lm' }));
    }
    this.W.ui2[id] = { layer: pg.layer, text, _dir: D._dir };
    extra.push(this.add.image(498, 100, 'u2:' + D._dir + 'mimi/mimi_point.png').setOrigin(0));
    const lastQuote = isTalk && quote >= INTERVIEWS.length - 1;
    const items = this.screen2(id, { extra, mimi: false, text: lastQuote ? {} : { Done: 'Next' } });
    const go = () => {
      if (!isTalk) return this.showDataStory(page + 1);
      if (lastQuote) return this.showEnding();
      this.showDataStory(page, quote + 1);
    };
    this.endButton(items, lastQuote ? 'Done' : 'Next', go, true);
    if (!lastQuote) this.endButton(items, 'Skip', () => this.showEnding());
  },

  // ---------- 分享卡：玩家自己建的外观 + 咩咩，四座城 ----------
  showShareCard() {
    this.clearUI();
    this.mode = 'screen';
    const spec = this.W.ui2.share_card;
    const extra = [];
    const ph = spec.photo;
    if (ph) {
      if (this.textures.exists('player')) extra.push(this.add.image(ph.player.x, ph.player.y, 'player', ph.player.frame).setOrigin(0).setScale(ph.player.scale));
      extra.push(this.add.image(ph.mimi.x, ph.mimi.y, 'mimi', ph.mimi.frame).setOrigin(0).setScale(ph.mimi.scale));
    }
    (spec.pixel_text || []).forEach(p => {
      const name = CITIES.includes(p.text) ? p.text : p.text;
      extra.push(this.t2({ text: name, x: p.x_center, y: p.y_center, size: p.size, color: p.color, anchor: 'mm' })[0]);
    });
    const items = this.screen2('share_card', { extra, mimi: false });
    this.endButton(items, 'Download', () => this.downloadCard());
    this.endButton(items, 'Play again', () => { location.href = location.pathname; });
    // 看完分享卡：咩咩说庙会开了，进小游戏大厅（玩法说明 v2 第 0 节）
    this.primary2(null, () => this.toFair());
    this.ui.add(this.continueHint(624, 352));
  },

  toFair() {
    this.clearUI();
    this.mode = 'screen';
    this.say2({ speaker: 'mimi', face: 'happy', text: { en: 'The New Year Fair is open! Want to play?', zh: '年货庙会开张啦！要去玩吗？' } }, () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Fair'));
    });
  },

  // 存成图片：截下整个画面
  downloadCard() {
    this.game.renderer.snapshot(img => {
      const a = document.createElement('a');
      a.href = img.src;
      a.download = 'nianhao-traveler-card.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
    });
  }
};
