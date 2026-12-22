import { sfx } from './audio.js';
// 旅行手册 My Travel Journal（B 的 journal_v1，12/12）+ HUD 手册按钮和提示条（B 的 main_patch_1213 hud/，12/13）
//   四个分页：Badges（4 枚城市徽章 + 三个分页各自最新一条）/ Tips（存下的服务卡）/ Phrases（学过的中文）/ Fact-check（核查过的说法和结论）
//   图里没有字，字照 journal_v1_layout.json 用 Fusion Pixel 写
//   打开：地图右上角的书本按钮或按 J；庙会大厅右上角同一个按钮。打开时底下的场景暂停、压暗
//   在地图上走路时点列表里的一行：打开那张服务卡 / 出示卡 / 揭晓卡，看完回到手册（对话中、庙会里只看列表）
//   journal_v1 里的 patch_1212/ 不用（已被 12/14 的新包取代）；徽章用 beijing_v2.2 的 badges/
//   Fact-check 结论颜色：FALSE 赤陶、TRUE, BUT 深金、TRUE 墨绿，B 12/16 加 FOLK SAYING 紫色 #6A4C9C

const J = 'assets/journal_v1/';
const HUD = 'assets/main_patch_1213/hud/';
const BADGE_DIR = 'assets/beijing_v2.2/badges/';
const G5 = 'assets/g20/';   // B g20_v1（12/21）：手册改成 5 个分页，底图和选中分页换成 journal5/，第 5 页是 G20
const PEEK = 'assets/beijing_v2.2/mimi_peek/';
const CITIES = ['shanghai', 'beijing', 'chengdu', 'chaoshan'];

// 列表里的一行要短：服务卡的短标题、说法的短问句
const TIP_SHORT = {
  'sh-c1': { en: 'Pay by phone: link your bank card', zh: '手机付款：绑定银行卡' },
  'sh-c2': { en: 'Tax refund at Yuyuan Station', zh: '豫园站即买即退' },
  'bj-c1': { en: 'Buy train tickets with your passport', zh: '用护照买火车票' },
  'bj-c2': { en: 'Temple fair dates: check each city', zh: '庙会日期：每座城市分别查' },
  'cd-c1': { en: "Book New Year's Eve dinner early", zh: '年夜饭要早订' },
  'cs-c1': { en: 'Small guesthouse? Message first', zh: '住小民宿：先发消息' }
};
const CLAIM_SHORT = {
  'pr-q1': { en: 'Zodiac changes on January 1?', zh: '生肖 1 月 1 日就换？' },
  'pr-q2': { en: 'Zodiac year is your luckiest?', zh: '本命年最走运？' },
  'sh-q2': { en: 'Cash is useless in China?', zh: '在中国现金没用？' },
  'sh-q3': { en: 'Only name is "Chinese New Year"?', zh: '英文只能叫 Chinese New Year？' },
  'sh-q4': { en: 'Everything shuts for a week?', zh: '全部关门一星期？' },
  'sh-q5': { en: 'Visitors can pay with Alipay?', zh: '外国游客能用支付宝？' },
  'sh-q6': { en: 'Visa-free entry ends in 2026?', zh: '免签 2026 年结束？' },
  'sh-q7': { en: "Finish the refund in another city?", zh: '可以在别的城市退税？' },
  'bj-q1': { en: "Buy train tickets with a passport?", zh: '护照能在网上买火车票？' },
  'bj-q2': { en: 'Temple fairs open before New Year?', zh: '庙会过年前就开？' },
  'cd-q1': { en: "Some fairs open before New Year's Day?", zh: '有的庙会初一前就开？' },
  'cd-q2': { en: "Book NYE dinner weeks ahead?", zh: '年夜饭要提前几周订？' },
  'cd-q3': { en: "Chinese cuisine on UNESCO list?", zh: '中餐列入了非遗名录？' },
  'cd-q4': { en: 'Film anything in public?', zh: '公共场所随便拍？' },
  'cs-q1': { en: 'Firecrackers allowed anywhere?', zh: '哪里都能放鞭炮？' },
  'cs-q2': { en: "Guests bring mandarins in pairs?", zh: '拜年要带成双的桔子？' },
  'cs-q3': { en: 'Any guesthouse takes foreigners?', zh: '民宿都能接外国人？' },
  'cs-q4': { en: 'No Lichun means a "widow year"?', zh: '没立春就是寡年？' }
};
const VERDICTS = {
  FALSE: { color: '#A0461F', zh: '错' },
  'TRUE, BUT': { color: '#8A5A12', zh: '对，但…' },
  TRUE: { color: '#3A5E38', zh: '对' },
  'FOLK SAYING': { color: '#6A4C9C', zh: '民间说法' }
};
const en = v => (v && typeof v === 'object' ? v.en : v) || '';
const zhOf = v => (v && typeof v === 'object' ? v.zh : '') || '';
const L = v => (window.__NH_ZH && zhOf(v) ? zhOf(v) : en(v));
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

// 一条说法的结论（照揭晓卡）
export function verdictOf(id, q) {
  if (id === 'cs-q4' || (q && q.verdict === 'folk')) return 'FOLK SAYING';
  const r = q && q.card && typeof q.card.reveal === 'string' ? q.card.reveal : '';
  if (/but/.test(r)) return 'TRUE, BUT';
  if (/true/.test(r) || (q && q.answer === true && !/false/.test(r))) return 'TRUE';
  return 'FALSE';
}
export const tipTitle = (id, W) => (TIP_SHORT[id] ? L(TIP_SHORT[id]) : L(((W && W.cards) || {})[id] && W.cards[id].title));
export const claimTitle = (id, W) => {
  const q = ((W && W.quizzes) || {})[id];
  if (CLAIM_SHORT[id]) return L(CLAIM_SHORT[id]);
  if (q && q.short) return L(q.short);   // G20 旅伴的题目自带短问句
  return cut(L(q && q.question), 34);
};

// 记下学过的一句中文；新的才返回 true（要弹提示条）
export function notePhrase(S, p) {
  if (!p || !p.zh) return false;
  S.phrases = S.phrases || [];
  if (S.phrases.some(x => x.zh === p.zh)) return false;
  S.phrases.push({ zh: p.zh, pinyin: p.pinyin || '', en: p.en || '' });
  return true;
}
export function phraseFromStep(s) {
  if (!s) return null;
  if (s.teach) return { zh: s.teach.zh, pinyin: s.teach.pinyin, en: en(s.teach.en || s.teach.meaning) };
  if (s.screen === 'phrase_nihao') {
    const t = s.screenText || {};
    return { zh: t['你好'] || '你好', pinyin: t['nǐ hǎo'] || 'nǐ hǎo', en: t.Hello || 'Hello' };
  }
  if (s.screen === 'phrase_xiexie') return { zh: '谢谢', pinyin: 'xièxie', en: 'Thank you' };
  if (s.screen === 'phrase_xinnianhao') return { zh: '新年好', pinyin: 'xīn nián hǎo', en: 'Happy New Year' };
  const m = /^([一-鿿]{2,6}), ([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü ]+): ([^.!?]+)/.exec(en(s.text));
  if (m) return { zh: m[1], pinyin: m[2], en: m[3] };
  return null;
}

// ---------- HUD 右上角的手册按钮（30×30，(602, 10)）、新内容红点、往左长出来的提示条 ----------
export function loadJournalHud(scene) {
  ['hud_journal_btn', 'hud_journal_btn_hover', 'hud_journal_new_dot', ...[0, 1, 2, 3, 4, 5].map(i => 'toast_open_' + i)]
    .forEach(n => { if (!scene.textures.exists('jh_' + n)) scene.load.image('jh_' + n, HUD + n + '.png'); });
}

export function journalButton(scene, fn, parent) {
  const S = scene.registry.get('state') || {};
  const btn = scene.add.image(602, 10, 'jh_hud_journal_btn').setOrigin(0).setInteractive({ useHandCursor: true });
  btn.on('pointerover', () => btn.setTexture('jh_hud_journal_btn_hover'));
  btn.on('pointerout', () => btn.setTexture('jh_hud_journal_btn'));
  btn.on('pointerdown', (p, lx, ly, ev) => { if (ev) ev.stopPropagation(); sfx(scene, 'sfx_click'); fn(); });
  const dot = scene.add.image(625, 8, 'jh_hud_journal_new_dot').setOrigin(0).setVisible(!!S.journalNew);
  if (parent) parent.add([btn, dot]);
  return { btn, dot };
}

// 提示条：按钮往左长出来（右缘 x = 632 不动），6 帧各 40 ms → 停 1.6 秒写两行字 → 倒着收回 → 亮红点
export function journalToast(scene, hudRef, tab, title) {
  const S = scene.registry.get('state');
  if (S) S.journalNew = true;
  scene._jq = scene._jq || [];
  scene._jq.push([tab, title]);
  if (scene._jBusy) return;
  const run = () => {
    const item = scene._jq.shift();
    const ref = hudRef();
    if (!item || !ref || !scene.sys.isActive()) { scene._jBusy = false; return; }
    scene._jBusy = true;
    const parent = ref.btn.parentContainer;
    ref.btn.setVisible(false);
    ref.dot.setVisible(false);
    const im = scene.add.image(632, 10, 'jh_toast_open_0').setOrigin(1, 0);
    if (parent) parent.add(im);
    const texts = [];
    const tabZh = { Tips: '服务卡', Phrases: '学过的中文', 'Fact-check': '核查', G20: 'G20 旅伴' };
    const line1 = window.__NH_ZH ? '已存进手册' : 'Added to Journal';
    const line2 = `${window.__NH_ZH ? tabZh[item[0]] : item[0]}  ${cut(item[1], window.__NH_ZH ? 12 : 13)}`;
    const { font, R } = scene.registry.get('cfg');
    let f = 0;
    const step = (dir, done) => {
      if (!im.scene) { scene._jBusy = false; return; }   // HUD 重画了，提示条已经没了
      im.setTexture('jh_toast_open_' + f);
      const end = dir > 0 ? 5 : 0;
      if (f === end) return done();
      scene.time.delayedCall(40, () => { f += dir; step(dir, done); });
    };
    step(1, () => {
      [[line1, 20, 12, '#4A2414'], [line2, 31, 10, '#7A4224']].forEach(([t, y, sz, c]) => {
        const o = scene.add.text(466, y, t, { fontFamily: font, fontSize: sz + 'px', color: c, resolution: R }).setOrigin(0, 0.5);
        texts.push(o);
        if (parent) parent.add(o);
      });
      scene.time.delayedCall(1600, () => {
        texts.forEach(o => o.destroy());
        f = 4;
        step(-1, () => {
          im.destroy();
          const r2 = hudRef();
          if (r2) { r2.btn.setVisible(true); r2.dot.setVisible(true); }
          scene._jBusy = false;
          if (scene._jq.length) run();
        });
      });
    });
  };
  run();
}

export class JournalScene extends Phaser.Scene {
  constructor() { super('Journal'); }

  init(data) {
    this.from = data.from;
    this.tab = data.tab || 0;
    this.page = data.page || 0;
  }

  preload() {
    if (!this.cache.json.exists('journal_layout')) this.load.json('journal_layout', J + 'journal_v1_layout.json');
    const img = (k, p) => { if (!this.textures.exists(k)) this.load.image(k, p); };
    if (!this.cache.json.exists('g20_layout')) this.load.json('g20_layout', G5 + 'g20_v1_layout.json');
    img('jr_badges_page', G5 + 'ui/journal5/journal_badges_page.png');
    img('jr_list_page', G5 + 'ui/journal5/journal_list_page.png');
    img('jr_g20_page', G5 + 'ui/g20_page.png');
    [0, 1, 2, 3, 4].forEach(i => img('jr_tab' + i, G5 + `ui/journal5/tab_selected_${i}.png`));
    ['jp', 'us', 'gb', 'de', 'in', 'br', 'id', 'mx'].forEach(c => { img('jr_flag_' + c, G5 + `ui/flag_${c}.png`); img('jr_g20_' + c, `assets/npc/g20/npc_g20_${c}.png`); });
    ['row_frame', 'icon_tips', 'icon_phrases', 'icon_fact', 'arrow_prev', 'arrow_next'].forEach(n => img('jr_' + n, J + 'ui/layers/' + n + '.png'));
    CITIES.forEach(c => { img('jr_badge_' + c, BADGE_DIR + `badge_${c}.png`); img('jr_badge_' + c + '_locked', BADGE_DIR + `badge_${c}_locked.png`); });
    ['false', 'true', 'but', 'folk'].forEach(k => img('jr_fact_' + k, J + `fact/fact_${k}.png`));
    img('jr_peek_body', PEEK + 'mimi_peekR_wink_body.png');
    img('jr_peek_hooves', PEEK + 'mimi_peekR_wink_hooves.png');
  }

  create() {
    const cfg = this.registry.get('cfg');
    this.R = cfg.R; this.FONT = cfg.font;
    this.cameras.main.setZoom(this.R).centerOn(320, 180);
    this.L = { ...this.cache.json.get('journal_layout') };
    this.G5 = this.cache.json.get('g20_layout');
    if (this.G5 && this.G5.journal5) this.L.tabs = this.G5.journal5.tabs;   // 5 个分页：每个宽 72，间隔 2
    this.grayFlags();
    this.S = this.registry.get('state') || { badges: [], cards: [], guesses: {}, phrases: [] };
    this.S.journalNew = false;   // 打开过就算看过了
    this.W = this.registry.get('world') || {};
    const zone = this.from === 'Zone' ? this.scene.get('Zone') : null;
    this.canOpenCards = !!(zone && zone.journalCanShow && zone.journalCanShow());
    const d = this.L.dim_scene;
    this.add.rectangle(0, 0, 640, 360, Phaser.Display.Color.HexStringToColor(d.color).color, d.alpha).setOrigin(0).setInteractive();
    this.layer = this.add.container(0, 0);
    this.render();
    const k = this.input.keyboard;
    ['J', 'ESC'].forEach(n => k.on('keydown-' + n, () => (this.fact ? this.closeFact() : this.close())));
    k.on('keydown-SPACE', () => { if (this.fact) this.closeFact(); });
    k.on('keydown-LEFT', () => this.flip(-1));
    k.on('keydown-RIGHT', () => this.flip(1));
    const nTabs = this.L.tabs.length;
    k.on('keydown-TAB', e => { if (e.preventDefault) e.preventDefault(); this.setTab((this.tab + 1) % nTabs); });
    ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'].slice(0, nTabs).forEach((n, i) => k.on('keydown-' + n, () => this.setTab(i)));
  }

  // 一行字：bold = 画两次，第二次 x + 1
  T(t, o = {}) {
    const spec = { ...t, ...o };
    const mk = dx => this.add.text(spec.x + dx, spec.y, String(spec.text), { fontFamily: this.FONT, fontSize: spec.size + 'px', color: spec.color, resolution: this.R })
      .setOrigin(spec.anchor === 'mm' ? 0.5 : spec.anchor === 'rm' ? 1 : 0, 0.5);
    const out = [mk(0)];
    if (spec.bold) out.push(mk(1));
    this.layer.add(out);
    return out[0];
  }
  img(k, x, y, o = 0) { const im = this.add.image(x, y, k).setOrigin(o); this.layer.add(im); return im; }
  hit(r, fn) {
    const z = this.add.rectangle(r[0], r[1], r[2], r[3], 0, 0).setOrigin(0).setInteractive({ useHandCursor: true });
    z.on('pointerdown', fn);
    this.layer.add(z);
    return z;
  }

  setTab(i) { if (this.fact || i === this.tab) return; this.tab = i; this.page = 0; this.render(); }
  flip(d) {
    if (this.fact) return;
    const p = Phaser.Math.Clamp(this.page + d, 0, (this.pages || 1) - 1);
    if (p !== this.page) { this.page = p; this.render(); }
  }

  // 图层从下到上：咩咩身体 → 底图 → 选中的分页 → 内容 → 咩咩蹄子 → 字
  render() {
    this.layer.removeAll(true);
    this.pages = 1;
    const L = this.L;
    this.img('jr_peek_body', L.mimi.x, L.mimi.y);
    this.img(this.tab === 0 ? 'jr_badges_page' : this.tab === 4 ? 'jr_g20_page' : 'jr_list_page', 0, 0);
    const tb = L.tabs[this.tab];
    this.img('jr_tab' + this.tab, tb.x, tb.y);
    const later = [];
    if (this.tab === 4) this.g20Page(later); else if (this.tab === 0) this.badges(later); else this.list(later);
    this.img('jr_peek_hooves', L.mimi.x, L.mimi.y);
    // 字
    this.T(L.title, { text: window.__NH_ZH ? '我的旅行手册' : L.title.text });
    const tabZh = ['徽章', '服务卡', '学过的中文', '核查', 'G20'];
    L.tabs.forEach((t, i) => {
      this.T(t.text, { text: window.__NH_ZH ? tabZh[i] : t.text.text, color: i === this.tab ? t.text.color_on : t.text.color_off });
      this.hit([t.x, t.y, t.w, 33], () => this.setTab(i));
    });
    later.forEach(fn => fn());
    this.T(L.close, { text: window.__NH_ZH ? '关闭' : L.close.text });
    this.hit(L.close.click, () => this.close());
  }

  // ---------- Badges：4 枚徽章、「几 / 4」、三个分页各自最新一条 ----------
  badges(later) {
    const B = this.L.badges_page;
    const got = c => (this.S.badges || []).some(b => String(b).toLowerCase() === c);
    B.badges.forEach(b => this.img(got(b.city) ? 'jr_badge_' + b.city : 'jr_badge_' + b.city + '_locked', b.cx, b.cy, 0.5).setScale(b.scale || 2));
    const n = CITIES.filter(got).length;
    const cards = (this.S.cards || []).filter(id => this.W.cards && this.W.cards[id]);
    const phrases = this.S.phrases || [];
    const checked = this.checkedIds();
    const ZH = window.__NH_ZH;
    const lastTip = cards.length ? `${ZH ? '服务卡：' : 'Tip: '}${tipTitle(cards[cards.length - 1], this.W)}` : '—';
    const p = phrases[phrases.length - 1];
    const lastPhrase = p ? `${ZH ? '中文：' : 'Phrase: '}${p.zh}  ${p.pinyin}  ${p.en}` : '—';
    const c = checked[checked.length - 1];
    let lastCheck = '—', verdict = null;
    if (c) {
      verdict = verdictOf(c, this.W.quizzes[c]);
      lastCheck = `${ZH ? '核查：' : 'Checked: '}${claimTitle(c, this.W)}`;
    }
    later.push(() => {
      this.T(B.count, { text: `${n} / 4` });
      const rows = B.latest_rows;
      this.T(rows[0], { text: cut(lastTip, 46) });
      this.T(rows[1], { text: cut(lastPhrase, 46) });
      if (!verdict) this.T(rows[2], { text: lastCheck });
      else {
        // 说法 + 结论（结论用结论的颜色），整行置中
        const vText = ZH ? VERDICTS[verdict].zh : verdict;
        const a = this.T(rows[2], { text: lastCheck + ' ', anchor: 'lm', x: 0 });
        const b = this.T(rows[2], { text: vText, anchor: 'lm', x: 0, color: VERDICTS[verdict].color });
        // 放不下就把说法截短（这一行的框大约 320 px 宽）
        for (let n = lastCheck.length - 1; a.width + b.width > 318 && n > 8; n--) a.setText(cut(lastCheck, n) + ' ');
        a.x = rows[2].x - (a.width + b.width) / 2;
        b.x = a.x + a.width;
      }
    });
  }

  // 没帮过的旅伴：国旗去色、变浅（灰度后亮度 × 1.3），各做一张小图
  grayFlags() {
    ['jp', 'us', 'gb', 'de', 'in', 'br', 'id', 'mx'].forEach(c => {
      const k = 'jr_flag_' + c, k2 = k + '_off';
      if (!this.textures.exists(k) || this.textures.exists(k2)) return;
      const src = this.textures.get(k).getSourceImage();
      const cv = this.textures.createCanvas(k2, src.width, src.height);
      const ctx = cv.getContext();
      ctx.drawImage(src, 0, 0);
      const d = ctx.getImageData(0, 0, src.width, src.height);
      for (let i = 0; i < d.data.length; i += 4) {
        const y = Math.min(255, (0.299 * d.data[i] + 0.587 * d.data[i + 1] + 0.114 * d.data[i + 2]) * 1.3);
        d.data[i] = d.data[i + 1] = d.data[i + 2] = y;
      }
      ctx.putImageData(d, 0, 0);
      cv.refresh();
    });
  }

  // ---------- G20 页（B g20_v1 的 g20_page）：上排 8 个旅伴格子，下排 3 栏来华入境政策 ----------
  //   帮过的旅伴：小人、国旗正常画；还没帮过：小人画成剪影（#CDAA82），国旗去色变浅
  g20Page(later) {
    const ZH = window.__NH_ZH;
    const G = this.W.g20 || { travelers: [], panels: {} };
    const P = this.G5 && this.G5.g20_page;
    if (!P) return;
    const flags = this.S.flags || {};
    const met = new Set(G.travelers.filter(t => flags[t.id]).map(t => t.code));
    P.slots.forEach(sl => {
      const on = met.has(sl.code);
      const d = sl.sprite_draw;
      if (this.textures.exists('jr_g20_' + sl.code)) {
        const im = this.img('jr_g20_' + sl.code, d.x, d.y).setCrop(d.crop[0], d.crop[1], d.crop[2], d.crop[3]);
        if (!on) im.setTintFill(0xCDAA82);
      }
      const fk = 'jr_flag_' + sl.code + (on ? '' : '_off');
      if (this.textures.exists(fk)) this.img(fk, sl.flag.x, sl.flag.y);
      // 帮过的旅伴：点一下看他问过的题（主线题 + 新年小测验）
      const ids = ['g20-q-' + sl.code, 'g20-bq-' + sl.code].filter(id => this.checkedIds().includes(id));
      if (on && ids.length) later.push(() => this.hit([sl.x, sl.y, sl.w, sl.h], () => this.showFact(ids, 0)));
    });
    (P.panels || []).forEach(pn => {
      const data = (G.panels || {})[pn.key] || {};
      later.push(() => {
        this.T({ ...pn.title_text, text: L(data.title) || pn.title });
        const lines = (ZH ? data.zh : data.en) || pn.body.lines_example || [];
        lines.slice(0, 6).forEach((ln, i) => { if (ln) this.T({ ...pn.body, text: ln, y: pn.body.y0 + i * pn.body.step }); });
      });
    });
  }

  // 核查过的说法：揭晓过的（S.checked）；旧存档没有这个，就用猜过的
  checkedIds() {
    const Q = this.W.quizzes || {};
    const list = this.S.checked && this.S.checked.length ? this.S.checked : Object.keys(this.S.guesses || {});
    return list.filter(id => Q[id]);
  }

  // ---------- 列表页：有几条画几行，超过 5 条才有翻页 ----------
  list(later) {
    const P = this.L.list_page;
    const kind = ['', 'tips', 'phrases', 'factcheck'][this.tab];
    const ZH = window.__NH_ZH;
    let items = [];
    if (kind === 'tips') items = (this.S.cards || []).filter(id => this.W.cards && this.W.cards[id]).map(id => ({ id, text: tipTitle(id, this.W) }));
    if (kind === 'phrases') items = (this.S.phrases || []).map(p => ({ id: p.zh, p, text: `${p.zh}  ${p.pinyin}  ${p.en}` }));
    if (kind === 'factcheck') items = this.checkedIds().map(id => ({ id, text: claimTitle(id, this.W), verdict: verdictOf(id, this.W.quizzes[id]) }));
    if (!items.length) {
      const empty = {
        tips: ZH ? '还没有存服务卡。旅途中在服务卡上点「存进手册」。' : 'No tips yet. Tap "Save to handbook" on a service card.',
        phrases: ZH ? '还没有学过的中文。路上咩咩会教你！' : 'No phrases yet. Mimi will teach you on the trip!',
        factcheck: ZH ? '还没有核查过的说法。' : 'Nothing checked yet.'
      }[kind];
      later.push(() => this.T({ text: empty, x: 322, y: 180, size: 12, color: '#7A4224', anchor: 'mm' }));
      return;
    }
    const per = P.rows_per_page;
    this.pages = Math.ceil(items.length / per);
    const icon = { tips: 'jr_icon_tips', phrases: 'jr_icon_phrases', factcheck: 'jr_icon_fact' }[kind];
    items.slice(this.page * per, this.page * per + per).forEach((it, k) => {
      const y = P.row_y0 + k * P.row_step;
      this.img('jr_row_frame', P.row_x, y);
      this.img(icon, P.icon.center_x, y + P.icon.center_y_in_row, 0.5);
      if (kind === 'factcheck') this.hit([P.row_x, y, 365, 34], () => this.showFact([it.id], 0));
      else if (this.canOpenCards) this.hit([P.row_x, y, 365, 34], () => this.openItem(kind, it));
      later.push(() => {
        if (kind === 'factcheck') {
          const F = P.factcheck_text;
          this.T({ text: cut(it.text, 34), x: F.claim.x, y: y + F.y_in_row, size: F.size, color: '#4A2414', anchor: 'lm' });
          this.T({ text: ZH ? VERDICTS[it.verdict].zh : it.verdict, x: F.verdict.x, y: y + F.y_in_row, size: F.size, color: VERDICTS[it.verdict].color, anchor: 'rm' });
        } else {
          const C = P.text_centered;
          this.T({ ...C, text: cut(it.text, 40), y: y + C.y_in_row });
        }
      });
    });
    if (this.pages > 1) {
      const G = P.pager;
      this.img('jr_arrow_prev', G.prev.x, G.prev.y).setAlpha(this.page > 0 ? 1 : 0.35);
      this.img('jr_arrow_next', G.next.x, G.next.y).setAlpha(this.page < this.pages - 1 ? 1 : 0.35);
      this.hit([G.prev.x - 8, G.prev.y - 6, 24, 24], () => this.flip(-1));
      this.hit([G.next.x - 8, G.next.y - 6, 24, 24], () => this.flip(1));
      later.push(() => this.T(G.text, { text: `${this.page + 1} / ${this.pages}` }));
    }
  }

  // ---------- 核查卡（12/22 vv）：手册里点一条说法就打开；说法、猜对没有、讲解、出处（点了开原文）。对话中、庙会里也能看 ----------
  showFact(ids, i) {
    this.closeFact();
    const id = ids[i], q = this.W.quizzes[id], ZH = !!window.__NH_ZH;
    if (!q) return;
    sfx(this, 'sfx_click');
    const v = verdictOf(id, q);
    const keep = this.layer;
    this.fact = this.layer = this.add.container(0, 0);   // T / img / hit 都画进这一层
    this.layer.add(this.add.rectangle(0, 0, 640, 360, 0x180E0A, 0.6).setOrigin(0).setInteractive());
    const DX = 52;   // 底图偏左，挪到画面中间
    this.img('jr_fact_' + { FALSE: 'false', TRUE: 'true', 'TRUE, BUT': 'but', 'FOLK SAYING': 'folk' }[v], DX, 0);
    const para = (text, y, size, step, color, max, bold) => {
      const mk = dx => this.add.text(87 + DX + dx, y, text, { fontFamily: this.FONT, fontSize: size + 'px', color, resolution: this.R, lineSpacing: step - size - 2, wordWrap: { width: 352, useAdvancedWrap: ZH } }).setOrigin(0, 0);
      const t = mk(0);
      if (max && t.height > max && size > 10) { t.destroy(); return para(text, y, size - 2, step - 2, color, max, bold); }
      this.layer.add(t);
      if (bold) this.layer.add(mk(1));
      return t;
    };
    para(L(q.question), 78, 16, 20, '#4A2414', 46, true);
    const g = (this.S.guesses || {})[id];
    if (g !== undefined && v !== 'FOLK SAYING') {
      const right = g === (q.answer === true || q.answer === 'true');
      this.T({ text: ZH ? (right ? '你猜对了！' : '你猜错了') : (right ? 'You guessed right!' : 'You guessed wrong'), x: 87 + DX, y: 150, size: 12, color: right ? '#3A5E38' : '#A0461F', anchor: 'lm', bold: true });
    }
    para(L(q.explanation), 186, 12, 17, '#4A2414', 88);
    const s = q.source;
    if (s && s.url) {
      let nm = s.name || s.url;
      const t = this.T({ text: (ZH ? '出处：' : 'Source: ') + nm, x: 87 + DX, y: 293, size: 10, color: '#7A4A12', anchor: 'lm' });
      while (t.width > 218 && nm.length > 6) { nm = nm.slice(0, -2); t.setText((ZH ? '出处：' : 'Source: ') + nm.trim() + '…'); }
      const u = this.add.graphics();
      u.lineStyle(1, 0x8A5A12, 0.9).lineBetween(t.x, 300, t.x + t.width, 300);
      this.layer.add(u);
      this.T({ text: ZH ? '点这里打开原文 ↗' : 'Tap to open the source ↗', x: 87 + DX, y: 308, size: 10, color: '#A0461F', anchor: 'lm' });
      this.hit([80 + DX, 284, 236, 32], () => window.open(s.url, '_blank', 'noopener'));
    }
    this.T({ text: ZH ? '返回' : 'Back', x: 391 + DX, y: 301, size: 16, color: '#FCEBC8', anchor: 'mm', bold: true });
    this.hit([332 + DX, 286, 120, 30], () => this.closeFact());
    if (ids.length > 1) {   // 旅伴的两道题：左右翻
      this.T({ text: (ZH ? '另一题 ▸' : 'Next one ▸') + `  ${i + 1} / ${ids.length}`, x: 440 + DX, y: 326, size: 10, color: '#A0461F', anchor: 'rm', bold: true });
      this.hit([350 + DX, 317, 100, 18], () => this.showFact(ids, (i + 1) % ids.length));
    }
    this.layer = keep;
  }
  closeFact() { if (this.fact) { this.fact.destroy(); this.fact = null; } }

  // 点一行：关掉手册，在地图上打开那张卡，看完再回到手册同一页
  openItem(kind, it) {
    const zone = this.scene.get('Zone');
    if (!zone || !zone.journalShow) return;
    const tab = this.tab, page = this.page;
    this.registry.set('journalClosedAt', Date.now());
    this.scene.stop();
    this.scene.resume('Zone');
    zone.journalShow(kind, it, tab, page);
  }

  close() {
    this.registry.set('journalClosedAt', Date.now());   // 同一下 J 不要又把手册打开
    this.scene.stop();
    if (this.from) this.scene.resume(this.from);
    const from = this.from && this.scene.get(this.from);
    if (from && from.journalHud && from.journalHud.dot.scene) from.journalHud.dot.setVisible(false);
  }
}
