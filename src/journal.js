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
  'sh-q7': { en: 'Tax refund only in Shanghai?', zh: '只能在上海退税？' },
  'bj-q1': { en: 'Train tickets only at the station?', zh: '火车票只能去窗口买？' },
  'bj-q2': { en: 'Temple fairs open before New Year?', zh: '庙会过年前就开？' },
  'cd-q1': { en: "Every fair opens on New Year's Day?", zh: '庙会都是初一开？' },
  'cd-q2': { en: 'No need to book NYE dinner?', zh: '年夜饭不用订？' },
  'cd-q3': { en: "Chinese food isn't heritage?", zh: '中餐不算遗产？' },
  'cd-q4': { en: 'Film anything in public?', zh: '公共场所随便拍？' },
  'cs-q1': { en: 'Firecrackers allowed anywhere?', zh: '哪里都能放鞭炮？' },
  'cs-q2': { en: 'Guests must give red envelopes?', zh: '客人一定要给红包？' },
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
    const line2 = `${window.__NH_ZH ? tabZh[item[0]] : item[0]}  ${cut(item[1], 22)}`;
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
    img('jr_badges_page', J + 'ui/journal_badges_page.png');
    img('jr_list_page', J + 'ui/journal_list_page.png');
    [0, 1, 2, 3].forEach(i => img('jr_tab' + i, J + `ui/layers/tab_selected_${i}.png`));
    ['row_frame', 'icon_tips', 'icon_phrases', 'icon_fact', 'arrow_prev', 'arrow_next'].forEach(n => img('jr_' + n, J + 'ui/layers/' + n + '.png'));
    CITIES.forEach(c => { img('jr_badge_' + c, BADGE_DIR + `badge_${c}.png`); img('jr_badge_' + c + '_locked', BADGE_DIR + `badge_${c}_locked.png`); });
    img('jr_peek_body', PEEK + 'mimi_peekR_wink_body.png');
    img('jr_peek_hooves', PEEK + 'mimi_peekR_wink_hooves.png');
  }

  create() {
    const cfg = this.registry.get('cfg');
    this.R = cfg.R; this.FONT = cfg.font;
    this.cameras.main.setZoom(this.R).centerOn(320, 180);
    this.L = this.cache.json.get('journal_layout');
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
    ['J', 'ESC'].forEach(n => k.on('keydown-' + n, () => this.close()));
    k.on('keydown-LEFT', () => this.flip(-1));
    k.on('keydown-RIGHT', () => this.flip(1));
    k.on('keydown-TAB', e => { if (e.preventDefault) e.preventDefault(); this.setTab((this.tab + 1) % 4); });
    ['ONE', 'TWO', 'THREE', 'FOUR'].forEach((n, i) => k.on('keydown-' + n, () => this.setTab(i)));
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

  setTab(i) { if (i === this.tab && !this.view) return; this.tab = i; this.page = 0; this.view = null; this.render(); }
  flip(d) {
    const p = Phaser.Math.Clamp(this.page + d, 0, (this.pages || 1) - 1);
    if (p !== this.page) { this.page = p; this.render(); }
  }

  // 图层从下到上：咩咩身体 → 底图 → 选中的分页 → 内容 → 咩咩蹄子 → 字
  render() {
    this.layer.removeAll(true);
    this.pages = 1;
    const L = this.L;
    this.img('jr_peek_body', L.mimi.x, L.mimi.y);
    const g20 = this.tab === 0 && this.view === 'g20';
    this.img(this.tab === 0 && !g20 ? 'jr_badges_page' : 'jr_list_page', 0, 0);
    const tb = L.tabs[this.tab];
    this.img('jr_tab' + this.tab, tb.x, tb.y);
    const later = [];
    if (g20) this.g20Page(later); else if (this.tab === 0) this.badges(later); else this.list(later);
    this.img('jr_peek_hooves', L.mimi.x, L.mimi.y);
    // 字
    this.T(L.title, { text: window.__NH_ZH ? '我的旅行手册' : L.title.text });
    const tabZh = ['徽章', '服务卡', '学过的中文', '核查'];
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
    // G20 旅伴（12/21）：左下角一个按钮，点开一页 21 个成员的来华入境政策，帮过的旅伴亮起来
    const G = (this.W.g20 && this.W.g20.travelers) || [];
    if (G.length) {
      const met = G.filter(t => (this.S.flags || {})[t.id]).length;
      const g = this.add.graphics();
      g.fillStyle(0x2E4F3C, 1).fillRoundedRect(150, 300, 196, 24, 6);
      g.fillStyle(0x3F6B55, 1).fillRoundedRect(150, 300, 196, 21, 6);
      this.layer.add(g);
      this.hit([150, 300, 196, 24], () => { sfx(this, 'sfx_click'); this.view = 'g20'; this.render(); });
      later.push(() => this.T({ text: `${ZH ? 'G20 旅伴' : 'G20 travel buddies'}  ${met} / ${G.length}  ▸`, x: 248, y: 311, size: 12, color: '#FCEBC8', anchor: 'mm', bold: true }));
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

  // ---------- G20 旅伴页（12/21）：21 个成员（19 国 + 欧盟 + 非盟），圆点颜色 = 来华入境政策，帮过的旅伴加金底 ----------
  g20Page(later) {
    const ZH = window.__NH_ZH;
    const G = this.W.g20 || { members: [], travelers: [], policy: {} };
    const flags = this.S.flags || {};
    const metCodes = new Set(G.travelers.filter(t => flags[t.id]).map(t => t.code));
    const COLOR = { visa_free: 0x3A5E38, transit: 0x8A5A12, visa: 0xA0461F, host: 0x6A4C9C, varies: 0x9A8470 };
    const g = this.add.graphics();
    this.layer.add(g);
    const cols = [140, 258, 376], y0 = 128, dy = 20;
    G.members.forEach((m, i) => {
      const x = cols[Math.floor(i / 7)], y = y0 + (i % 7) * dy;
      if (metCodes.has(m.code)) g.fillStyle(0xF3CF7A, 1).fillRoundedRect(x - 4, y - 9, 112, 18, 5);
      g.fillStyle(COLOR[m.policy] || 0x9A8470, 1).fillCircle(x + 5, y, 4);
      later.push(() => this.T({ text: (ZH ? m.zh : m.en) + (metCodes.has(m.code) ? ' ★' : ''), x: x + 14, y, size: 12, color: '#4A2414', anchor: 'lm', bold: metCodes.has(m.code) }));
    });
    // 图例：两行
    const legend = ['visa_free', 'transit', 'visa', 'host', 'varies'];
    const pos = [[140, 274], [262, 274], [384, 274], [140, 290], [262, 290]];
    legend.forEach((k, i) => {
      const [x, y] = pos[i];
      g.fillStyle(COLOR[k], 1).fillCircle(x + 5, y, 4);
      const t = G.policy[k] || {};
      later.push(() => this.T({ text: L(t), x: x + 13, y, size: 10, color: '#7A4224', anchor: 'lm' }));
    });
    const met = metCodes.size;
    later.push(() => {
      this.T({ text: ZH ? `G20 旅伴：帮了 ${met} / ${G.travelers.length} 位    来华入境政策（截至 2026 年 12 月）` : `G20 buddies helped: ${met} / ${G.travelers.length}    Entry to China, Dec 2026`, x: 312, y: 104, size: 12, color: '#4A2414', anchor: 'mm', bold: true });
    });
    // 返回徽章页
    const b = this.add.graphics();
    b.fillStyle(0x2E4F3C, 1).fillRoundedRect(150, 300, 96, 24, 6);
    b.fillStyle(0x3F6B55, 1).fillRoundedRect(150, 300, 96, 21, 6);
    this.layer.add(b);
    this.hit([150, 300, 96, 24], () => { sfx(this, 'sfx_click'); this.view = null; this.render(); });
    later.push(() => this.T({ text: ZH ? '◂ 返回' : '◂ Back', x: 198, y: 311, size: 12, color: '#FCEBC8', anchor: 'mm', bold: true }));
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
      if (this.canOpenCards) this.hit([P.row_x, y, 365, 34], () => this.openItem(kind, it));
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
