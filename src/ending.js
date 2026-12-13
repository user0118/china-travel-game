// 《年好！》  潮汕章的结尾界面（B 的 chaoshan_v1：对比卡、核查报告、数据新闻页、分享卡）
//
//   { "compare": true }   对比卡「马来西亚 vs 潮汕」：只给入境卡上选马来西亚的玩家看（卡上写的是 In Malaysia）
//   { "wait": 2000 }      停 2 秒（英歌表演先跳一会儿，咩咩再说话）
//   { "ending": true }    核查报告 → 数据新闻页 / 分享卡
// 报告上的数字按玩家这一路的结果填：核查了几条说法、猜对几条、「对，但是……」几条、存了几张服务卡。
// 数据新闻页五页的图表和引语还是 B 的占位（等 A 的 Reddit 数据、C 的采访）。

const CITIES = ['Shanghai', 'Beijing', 'Chengdu', 'Chaoshan'];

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

  // ---------- 数据新闻页（五页，占位） ----------
  showDataStory(page) {
    this.clearUI();
    this.mode = 'screen';
    const spec = this.W.ui2.data_story;
    const extra = [];
    if (spec.mimi) extra.push(this.add.image(spec.mimi.x, spec.mimi.y, this.tk(spec, spec.mimi.file)).setOrigin(0));
    // 柱子：先填描边色，再往里缩 2 px 填主色，红金交替
    const ch = spec.chart;
    if (ch) {
      const g = this.add.graphics();
      const hex = c => parseInt(c.replace('#', ''), 16);
      ch.bars_x.forEach(([x0, x1], i) => {
        const top = ch.placeholder_tops[(i + page) % ch.placeholder_tops.length];
        const st = i % 2 ? ch.gold : ch.red;
        const o = st.outline_px || 2;
        g.fillStyle(hex(st.outline)).fillRect(x0, top, x1 - x0, ch.base_y - top);
        g.fillStyle(hex(st.fill)).fillRect(x0 + o, top + o, x1 - x0 - o * 2, ch.base_y - top - o);
      });
      extra.push(g);
    }
    extra.push(this.t2({ text: `${page + 1} / 5`, x: 320, y: 306, size: 12, color: '#7A4224', anchor: 'mm' })[0]);
    const items = this.screen2('data_story', { extra, mimi: false });
    this.endButton(items, 'Next', () => (page < 4 ? this.showDataStory(page + 1) : this.showEnding()), true);
    this.endButton(items, 'Skip', () => this.showEnding());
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
    this.primary2(null, () => this.showEnding());
    this.ui.add(this.continueHint(624, 352));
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
