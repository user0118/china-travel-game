import { logEvent } from './playlog.js';
import { sfx, music, DATA_BGM } from './audio.js';
// 《年好！》  潮汕章的结尾界面（B 的 chaoshan_v1：对比卡、核查报告、数据新闻页、分享卡）
//
//   { "compare": true }   对比卡「马来西亚 vs 潮汕」：只给入境卡上选马来西亚的玩家看（卡上写的是 In Malaysia）
//   { "wait": 2000 }      停 2 秒（英歌表演先跳一会儿，咩咩再说话）
//   { "ending": true }    核查报告 → 数据新闻页 / 分享卡
// 报告上的数字按玩家这一路的结果填：核查了几条说法、猜对几条、「对，但是……」几条、存了几张服务卡。
// 数据新闻页五页的图表和引语还是 B 的占位（等 A 的 Reddit 数据、C 的采访）。

import { writeSave } from './save.js';
import { toZh } from './zh_ui.js';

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
    this.S.flags['compare-shown'] = true;   // 后面咩咩补充红包、桔子那两句只给看过对比卡的人
    this.clearUI();
    this.mode = 'screen';
    const spec = this.W.ui2.compare_traditions;
    const extra = [];
    if (spec.mimi) extra.push(this.add.image(spec.mimi.x, spec.mimi.y, this.tk(spec, spec.mimi.file)).setOrigin(0));
    // 12/14 起每行中间的 ≈ / = / ≠ 已经画在 B 的底图里（红包 ≈、桔子 =、舞狮 ≠ 英歌、捞生 ≠ 血蚶），代码不再另外叠
    if (spec.eq_icon && !spec.rows_1214) spec.rows_y.forEach(y => extra.push(this.add.image(spec.eq_icon.x, spec.eq_icon.y_top_row1 + (y - spec.rows_y[0]), this.tk(spec, spec.eq_icon.file)).setOrigin(0)));
    const items = this.screen2('compare_traditions', { extra, mimi: false });
    this.endButton(items, 'Got it', () => this.next(), true);
  },

  // 在界面上按字找按钮，点它或按空格
  endButton(items, label, fn, primary = false) {
    // 中文模式下按钮上的字已经换成中文（setText 钩子），两种都要认，不然找不到按钮（12/17 vv：「生成我的卡片」点了跳去数据故事）
    const zl = toZh(label);
    const t = (items || []).find(o => o && (o.text === label || o.text === zl));
    if (!t) { if (primary) this.primary2(null, fn); return; }
    const b = t.getBounds();
    const r = [b.x - 18, b.y - 6, b.width + 36, b.height + 12];
    if (primary) this.primary2(r, fn); else this.hot(r, fn);
    // 12/17 vv：有按钮的结尾界面，点空白处不会当成按了按钮，按钮抖一下提示
    const prev = this.needButton;
    this.needButton = () => { if (prev) prev(); this.shake([t], 2); };
  },

  // ---------- 核查报告 ----------
  reportNumbers() {
    const qs = this.W.quizzes, g = this.S.guesses || {};
    const ids = Object.keys(g).filter(id => qs[id]);
    const right = ids.filter(id => g[id] === qs[id].answer).length;
    const but = ids.filter(id => qs[id].card && qs[id].card.reveal === 'reveal_but').length;
    const f = this.S.flags || {};
    const skills = [!!f['bj-ticket'], !!f['paid-phone'], !!f['sh-refund']];   // 12306 买票、手机付款、退税
    const done = skills.filter(Boolean).length;
    return { checked: ids.length, right, but, cards: (this.S.cards || []).length, pct: ids.length ? Math.round(right / ids.length * 100) : 0,
      skills, skillPct: Math.round(done / 3 * 100), phrases: (this.S.phrases || []).length, badges: (this.S.badges || []).length };
  },

  // 进度条和三个 ✓ / ✗ 是画在底图里的（固定 2/3、退税打叉）：按玩家实际做了的重画
  drawSkills(spec, n) {
    const key = this.tk(spec, spec.layer);
    const g = this.add.graphics();
    g.fillStyle(0xFAE4BC, 1).fillRect(314, 151, 195, 13);
    if (n.skillPct > 0) g.fillStyle(0x5A6553, 1).fillRect(314, 151, Math.round(195 * n.skillPct / 100), 13);
    this.ui.add(g);
    // 三个角标的位置（左上角）；✓ 从第一个角标抠，✗ 从第三个抠
    const BADGE = [[345, 214], [417, 215], [490, 214]], W2 = 18, H2 = 17;
    const OK = BADGE[0], NO = BADGE[2];
    n.skills.forEach((ok, i) => {
      const src = ok ? OK : NO, [x, y] = BADGE[i];
      if (src === BADGE[i]) return;
      this.ui.add(this.add.image(x - src[0], y - src[1], key).setOrigin(0).setCrop(src[0], src[1], W2, H2));
    });
  },

  showEnding() {
    this.clearUI();
    music(this, DATA_BGM);   // 核查报告、数据新闻页：换成温暖的民谣，读数据时不吵（C 12/19）
    if (!this.saidNewYear) { this.saidNewYear = true; sfx(this, 'vo_xinniankuaile', { delay: 600 }); }
    this.mode = 'screen';
    if (this.hud) this.hud.setVisible(false);
    const spec = this.W.ui2.fact_check_report;
    const n = this.reportNumbers();
    logEvent('ending', { detail: `${n.checked} checked, ${n.right} right, ${n.cards} cards` });
    const extra = [];
    if (spec.mimi) extra.push(this.add.image(spec.mimi.x, spec.mimi.y, this.tk(spec, spec.mimi.file)).setOrigin(0));
    // 「14」出现两次（核查条数、猜对的分母），按位置改
    const text = {};
    (spec.text || []).forEach((t, i) => {
      if (t.text === '14') text[i] = String(n.checked);
      if (t.text === '9') text[i] = String(n.right);
      if (t.text === '3') text[i] = String(n.but);
      if (t.text === '6') text[i] = String(n.cards);
      // 右上角原来是占位的「2027 goal 67%」：改成「实用技能」，三件事（12306 买票、手机付款、退税）做了几件
      if (t.text === '2027 goal') text[i] = 'Travel skills';
      if (t.text === '67%') text[i] = n.skillPct + '%';
    });
    const items = this.screen2('fact_check_report', { text, extra, mimi: false });
    this.drawSkills(spec, n);
    // G20 旅伴（12/21）：技能图标下面、分隔线上面一个小按钮「我的 G20 旅伴 x / 8 ▸」→ 头像墙，点头像聊天
    const G = (this.W.g20 && this.W.g20.travelers) || [];
    if (G.length) {
      const met = G.filter(t => this.S.flags[t.id]).length;
      const label = window.__NH_ZH ? `我的 G20 旅伴  ${met} / ${G.length}  ▸` : `My G20 buddies  ${met} / ${G.length}  ▸`;
      const g = this.add.graphics();
      g.fillStyle(0x2E4F3C, 1).fillRoundedRect(334, 266, 180, 21, 6);
      g.fillStyle(0x3F6B55, 1).fillRoundedRect(334, 266, 180, 19, 6);
      this.ui.add(g);
      this.ui.add(this.t2({ text: label, x: 424, y: 275, size: 12, color: '#FCEBC8', anchor: 'mm', bold: true }));
      this.hot([334, 266, 180, 21], () => this.showG20Buddies(), 0);
    }
    this.endButton(items, 'Open data story', () => this.showDataStory(0), true);
    this.endButton(items, 'Make my card', () => this.showShareCard());
  },

  // ---------- 我的 G20 旅伴（12/21 vv）：结局里的头像墙。帮过的旅伴显示头像、名字、国旗，点一下聊三句（旅行后来怎样、和 G20 的关系、新年问候）；
  //   没遇到的画成剪影，写在哪座城市还没遇到。8 位都帮过：咩咩说你是「互联互通小使者」
  showG20Buddies() {
    this.clearUI();
    this.mode = 'screen';
    if (this.hud) this.hud.setVisible(false);
    if (this.mimi) this.mimi.setVisible(false);
    const ZH = !!window.__NH_ZH;
    const L = v => (v ? (ZH ? v.zh || v.en : v.en) : '');
    const G = this.W.g20 || { travelers: [], chat: {}, chatUi: {} };
    const U = G.chatUi || {};
    const CITY = new Proxy({ sh: ['Shanghai', '上海'], bj: ['Beijing', '北京'], cd: ['Chengdu', '成都'], cs: ['Chaoshan', '潮汕'] }, { get: (o, z) => o[String(z).slice(0, 2)] });   // 按区域名前两个字母认城市
    const met = G.travelers.filter(t => this.S.flags[t.id]);
    const add = o => { this.ui.add(o); return o; };
    add(this.add.rectangle(0, 0, 640, 360, 0x180E0A, 0.6).setOrigin(0));
    const g = add(this.add.graphics());
    g.fillStyle(0x5A1A12, 1).fillRoundedRect(44, 14, 552, 332, 10);
    g.fillStyle(0xFCEBC8, 1).fillRoundedRect(48, 18, 544, 324, 8);
    g.lineStyle(1, 0xC8963C, 1).strokeRoundedRect(54, 24, 532, 312, 6);
    this.ui.add(this.t2({ text: L(U.title) || 'My G20 travel buddies', x: 320, y: 40, size: 16, color: '#5A1A12', anchor: 'mm', bold: true }));
    const all = met.length === G.travelers.length && met.length > 0;
    if (all) {   // 互联互通小使者：标题右边一枚小徽章
      if (!this.heardAmbassador) { this.heardAmbassador = true; sfx(this, 'sfx_ambassador'); }
      g.fillStyle(0xC8963C, 1).fillRoundedRect(442, 30, 132, 20, 6);
      g.fillStyle(0xF3CF7A, 1).fillRoundedRect(442, 30, 132, 18, 6);
      this.ui.add(this.t2({ text: '★ ' + L(U.badge), x: 508, y: 39, size: 10, color: '#5A1A12', anchor: 'mm', bold: true }));
    }
    const FW = 116, FH = 118, X0 = 72, Y0 = 58, GX = 8, GY = 8;
    const chatting = () => this.mode === 'subline';
    G.travelers.forEach((t, i) => {
      const x = X0 + (i % 4) * (FW + GX), y = Y0 + Math.floor(i / 4) * (FH + GY);
      const on = !!this.S.flags[t.id];
      g.fillStyle(on ? 0xF6E3C8 : 0xEAD7BA, 1).fillRoundedRect(x, y, FW, FH, 6);
      g.lineStyle(1, on ? 0xC8963C : 0xCDAA82, 1).strokeRoundedRect(x, y, FW, FH, 6);
      const info = this.W.npcs[t.id] || {};
      const pk = 'u2:' + `assets/g20/portraits/portrait_g20_${t.code}_smile.png`;
      if (this.textures.exists(pk)) {
        // 头像只露上半身：底边对齐格子里名字上面一点
        const top = t.portrait_top || 0;   // 头上有发髻的（索菲亚）往下裁一点，才露出脖子
        const im = add(this.add.image(x + FW / 2, y + 6 - top, pk).setOrigin(0.5, 0));
        im.setCrop(0, top, im.width, Math.min(im.height - top, 78));
        if (!on) im.setTintFill(0xCDAA82);
      }
      const fk = 'jr_flag_' + t.code;
      if (on) {
        const nm = L(info.name);
        this.ui.add(this.t2({ text: nm, x: x + FW / 2 + 9, y: y + 96, size: 12, color: '#4A2414', anchor: 'mm', bold: true }));
        if (this.textures.exists(fk)) add(this.add.image(x + FW / 2 - 9 - nm.length * 3.5, y + 96, fk).setOrigin(1, 0.5));
        this.ui.add(this.t2({ text: ZH ? '点我聊天' : 'Tap to chat', x: x + FW / 2, y: y + 110, size: 10, color: '#7A4224', anchor: 'mm' }));
        this.hot([x, y, FW, FH], () => { if (chatting()) return; this.g20Chat(t); }, 0);
      } else {
        this.ui.add(this.t2({ text: '?', x: x + FW / 2, y: y + 46, size: 16, color: '#FCEBC8', anchor: 'mm', bold: true }));
        const c = CITY[t.zone] || ['', ''];
        this.ui.add(this.t2({ text: ZH ? `在${c[1]}还没遇到` : `Not met in ${c[0]}`, x: x + FW / 2, y: y + 100, size: 10, color: '#7A4224', anchor: 'mm' }));
      }
    });
    // 底下一句咩咩的话 + 返回
    const line = all ? U.all : met.length ? U.intro : U.none;
    this.ui.add(this.t2({ text: L(line), x: 336, y: 318, size: 12, color: '#4A2414', anchor: 'mm' }));
    const b = add(this.add.graphics());
    b.fillStyle(0x7A3A1C, 1).fillRoundedRect(62, 307, 76, 22, 6);
    b.fillStyle(0xA0461F, 1).fillRoundedRect(62, 307, 76, 20, 6);
    this.ui.add(this.t2({ text: ZH ? '◂ 返回' : '◂ Back', x: 100, y: 317, size: 12, color: '#FCEBC8', anchor: 'mm', bold: true }));
    this.hot([62, 307, 76, 22], () => { if (chatting()) return; this.showEnding(); }, 0);
    this.needButton = () => {};   // 点空白处不动
  },

  // 和一位旅伴聊天：三句轮流（空格或点画面翻），聊完回到头像墙
  g20Chat(t) {
    const lines = ((this.W.g20 && this.W.g20.chat) || {})[t.code] || [];
    const queue = lines.map(l => ({ speaker: t.id, face: l.face, text: { en: l.en, zh: l.zh } }));
    const nextLine = () => {
      if (!queue.length) return this.showG20Buddies();
      this.say2(queue.shift(), nextLine);
    };
    nextLine();
  },

  // ---------- 数据新闻页（B 12/14：5 页。前 4 页是 A、C 的 YouTube 评论编码，第 5 页「In their words」是 C 的采访引语）
  // 柱子、页码点都画在图里，字按 data_story.pages 写；第 5 页的人像换成麦克风（也在图里），其他页右上角放咩咩
  showDataStory(page) {
    this.clearUI();
    this.mode = 'screen';
    const D = this.W.dataStory;
    const keys = D ? Object.keys(D.pages) : [];
    if (!keys.length) return this.showEnding();
    const pg = D.pages[keys[page]];
    const id = 'data_story_' + keys[page];
    this.W.ui2[id] = { layer: pg.layer, text: pg.text, _dir: D._dir };
    const extra = [this.add.image(498, 100, 'u2:' + D._dir + 'mimi/mimi_point.png').setOrigin(0)];
    const items = this.screen2(id, { extra, mimi: false });
    const last = page >= keys.length - 1;
    this.endButton(items, last ? 'Done' : 'Next', () => (last ? this.showEnding() : this.showDataStory(page + 1)), true);
    if (!last) this.endButton(items, 'Skip', () => this.showEnding());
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
    // 12/19 组员：照片底下那条成绩字去掉，合照只留人
    const items = this.screen2('share_card', { extra, mimi: false });
    this.endButton(items, 'Download', () => this.downloadCard());
    this.endButton(items, 'Play again', () => { location.href = location.pathname; });
    // 看完分享卡：咩咩说庙会开了，进小游戏大厅（玩法说明 v2 第 0 节）。右下角放一个看得见的按钮，鼠标也能点
    this.primary2(null, () => this.toFair());
    // 左下、右下两个按钮：B 12/22 ui_fix_1222；中间是返回核查报告（可以再看 G20 旅伴和数据故事）
    const U = this.cache.json.get('ui_fix_1222').share_buttons;
    const box = this.add.container(0, 0);
    this.ui.add(box);
    this.shareButtons = box;
    const big = (B, key, en, zh, fn) => {
      const im = this.add.image(B.xy[0], B.xy[1], key).setOrigin(0);
      const t = this.t2({ text: this.Lx({ en, zh }), x: B.xy[0] + B.text_center[0], y: B.xy[1] + B.text_center[1], size: 12, color: B.text_color, anchor: 'mm', bold: true });
      box.add([im, ...t]);
      this.hot([...B.xy, B.size[0], B.size[1]], fn);
      return [im, ...t];
    };
    big(U.photo_booth, 'uf_photo', 'Photo booth', '拍四宫格', () => { this.scene.pause(); this.scene.launch('PhotoBooth', { from: 'Zone' }); });
    const go = big(U.to_fair, 'uf_fair', 'Mini-games', '去庙会玩小游戏', () => this.toFair());
    this.tweens.add({ targets: go, alpha: 0.8, duration: 700, yoyo: true, repeat: -1 });
    const bg = this.add.graphics();
    bg.fillStyle(0x4A2414, 1).fillRoundedRect(144, 326, 86, 26, 6);
    bg.fillStyle(0xFCEBC8, 1).fillRoundedRect(146, 328, 82, 22, 5);
    box.add([bg, ...this.t2({ text: this.Lx({ en: '◂ Back', zh: '◂ 返回报告' }), x: 187, y: 339, size: 12, color: '#4A2414', anchor: 'mm', bold: true })]);
    this.hot([144, 326, 86, 26], () => this.showEnding());
  },

  toFair() {
    this.clearUI();
    this.mode = 'screen';
    this.say2({ speaker: 'mimi', face: 'happy', text: { en: 'The New Year Fair is open! Want to play?', zh: '年货庙会开张啦！要去玩吗？' } }, () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => { writeSave({ fair: true, state: this.S, profile: this.profile }); this.scene.start('Fair'); });
    });
  },

  // 存成图片：截下整个画面
  downloadCard() {
    if (this.shareButtons) this.shareButtons.setVisible(false);   // 存下来的图不要带底下三个按钮
    this.game.renderer.snapshot(img => {
      if (this.shareButtons && this.shareButtons.scene) this.shareButtons.setVisible(true);
      const a = document.createElement('a');
      a.href = img.src;
      a.download = 'nianhao-traveler-card.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
    });
  }
};
