import { sfx } from './audio.js';
// 《年好！》  北京一幕：12306 模拟购票 App（B 的 ui_12306_v2，README_ui_12306.md）
//
// 对话里写 { "phone": "12306" }。流程：
//   ① 车次列表（2/3 北京 → 成都夜车：D965 / D967；下午的 G323 12/17 拿掉了）：点车次卡展开席别，一次只展开一张；拖动 / 滚轮滚动
//       刷新 2 次，或连点 Sold out 3 次 → 咩咩说 bj-25，给三个选项：换车 / 去车站窗口 / 硬买高级动卧
//       点 D965 高级动卧的 Book → 咩咩 bj-25b：Buy it anyway / Let me look again
//   ② 订票确认 → Purchase → Paying… 0.8 秒 → ③ 支付成功 → Done 关手机
// 结果写进 flags：bj-ticket（买到了）、bj-berth（买的是卧铺）、bj-window（去窗口）、bj-deluxe（买了高级动卧）。
// 坐标都在 assets/ui/ui_12306_v2/ui_12306_layout.json；手机里的坐标以手机左上角 (24, 4) 为原点，文字 y 是字的顶边。

const U = 'assets/ui/ui_12306_v2/assets/';
const IMGS = ['phone_frame', 'plaque_title', 'btn_back', 'btn_refresh', 'btn_prev', 'btn_next', 'date_field', 'card_9slice', 'card_active_9slice',
  'seat_panel_9slice', 'btn_book', 'btn_soldout', 'btn_red_9slice', 'btn_outline_9slice', 'tag_9slice', 'train_arrow', 'train_arrow_short',
  'divider_dots', 'ticket_perf', 'success_medallion', 'avatar_frame', 'icon_clock', 'icon_train_small', 'icon_seat', 'icon_verified',
  'icon_berth', 'icon_plus', 'icon_info', 'icon_chevron_down'];
const K = n => 'a12_' + n;
const PX = 24, PY = 4;                     // 手机在画布上的位置
const VIEW = { x: 12, y: 100, w: 256, h: 218 };
const STATION_ZH = { Beijingxi: '北京西', Beijingfengtai: '北京丰台', Chengdudong: '成都东' };
const CLASS_ZH = { 'second-class seat': '二等座', 'first-class seat': '一等座', 'business-class seat': '商务座', 'standing ticket': '无座', 'EMU sleeper': '动卧', 'EMU deluxe sleeper': '高级动卧' };

export function load12306(scene) {
  IMGS.forEach(n => { if (!scene.textures.exists(K(n))) scene.load.image(K(n), U + n + '.png'); });
  if (!scene.textures.exists(K('spinner'))) scene.load.spritesheet(K('spinner'), U + 'spinner_sheet.png', { frameWidth: 16, frameHeight: 16 });
  scene.load.json('a12_layout', 'assets/ui/ui_12306_v2/ui_12306_layout.json');
}

export const App12306Mixin = {
  phone12306(s) {
    const L = this.cache.json.get('a12_layout');
    const P = L.palette;
    const col = c => P[c] || c;
    const zhOn = () => this.S.lang === 'zh';
    const st = n => (zhOn() && STATION_ZH[n]) || n;
    const cls = n => (zhOn() && CLASS_ZH[n]) ? CLASS_ZH[n] : n;
    this.clearUI();
    this.mode = 'screen';
    if (this.hud) this.hud.setVisible(false);
    const ui = this.ui;
    const counts = { refresh: 0, soldout: 0 };
    let talking = false;            // 咩咩在说话、给选项时，手机里不能点
    let scroll = 0, expanded = -1, list = null, listH = 0;

    // ---------- 小工具 ----------
    const tx = (parent, x, y, str, px, color, ox = 0) => {
      const t = this.add.text(x, y, str, { fontFamily: this.FONT, fontSize: px + 'px', color: col(color), resolution: this.res() }).setOrigin(ox, 0);
      parent.add(t);
      return t;
    };
    const img = (parent, x, y, n, frame) => { const o = this.add.image(x, y, K(n), frame).setOrigin(0); parent.add(o); return o; };
    const nine = (parent, x, y, n, w, h, sl) => { const o = this.add.nineslice(x, y, K(n), null, w, h, sl, sl, sl, sl).setOrigin(0); parent.add(o); return o; };
    // 点击区：坐标相对手机；talking 时不响应
    const hits = [];
    const hit = (x, y, w, h, fn, opts = {}) => {
      const z = this.add.zone(PX + x, PY + y, w, h).setOrigin(0).setInteractive({ useHandCursor: !opts.noCursor });
      z.on('pointerup', p => {
        if (talking || this.dragMoved) return;
        if (opts.inView && (uy(p) < PY + VIEW.y || uy(p) > PY + VIEW.y + VIEW.h)) return;
        fn();
      });
      ui.add(z);
      hits.push(z);
      return z;
    };
    const clearHits = () => { hits.forEach(z => z.destroy()); hits.length = 0; };
    // 指针坐标 → 界面坐标（uiCam 放大了 R 倍）
    const uy = p => p.y / ((this.uiCam && this.uiCam.zoom) || 1);
    const ux = p => p.x / ((this.uiCam && this.uiCam.zoom) || 1);
    const shake = o => this.tweens.add({ targets: o, x: o.x + 2, duration: 40, yoyo: true, repeat: 2 });

    // 底：压暗 + 手机
    ui.add(this.add.rectangle(0, 0, 640, 360, 0x180E0A, 0.59).setOrigin(0));
    const phone = this.add.container(PX, PY);
    ui.add(phone);
    const page = this.add.container(0, 0);      // 每一屏的内容
    const side = this.add.container(0, 0);      // 右栏：咩咩的对话框和选项
    ui.add(side);

    const header = (title, opts = {}) => {
      phone.remove(page);          // 先把 page 拿出来，不要跟着一起销毁
      page.removeAll(true);
      phone.removeAll(true);
      img(phone, 0, 0, 'phone_frame');
      img(phone, 72, 40, 'plaque_title');
      phone.add(page);
      clearHits();
      if (title === 'route') {
        // 「Beijing [小火车] Chengdu」整行居中
        const a = zhOn() ? '北京' : 'Beijing', b = zhOn() ? '成都' : 'Chengdu';
        const t1 = tx(phone, 0, 50, a, 12, 'text_main');
        const ic = img(phone, 0, 52, 'icon_train_small');
        const t2 = tx(phone, 0, 50, b, 12, 'text_main');
        const w = t1.width + 3 + 16 + 3 + t2.width;
        t1.x = 140 - w / 2; ic.x = t1.x + t1.width + 3; t2.x = ic.x + 19;
      } else tx(phone, 140, 50, title, 12, 'text_main', 0.5);
      if (opts.back) { img(phone, 12, 12, 'btn_back'); hit(12, 12, 18, 18, opts.back); }
    };

    // ---------- 右栏：咩咩对话框 ----------
    const say = (text, face, choices, then) => {
      talking = true;
      side.removeAll(true);
      const lines = this.add.text(334, 0, this.Lx(text), { fontFamily: this.FONT, fontSize: '12px', color: col('text_main'), resolution: this.res(), wordWrap: { width: 272, useAdvancedWrap: true }, lineSpacing: 4 });
      const n = Math.max(1, Math.round(lines.height / 16));
      const h = 26 + n * 16 + 8, top = 355 - h;
      lines.y = top + 26;
      const box = this.add.graphics();
      box.fillStyle(0x3B1E14).fillRect(320, top, 295, h);
      box.fillStyle(0xE09A3A).fillRect(322, top + 2, 291, h - 4);
      box.fillStyle(0xFCEBC8).fillRect(324, top + 4, 287, h - 8);
      side.add(box);
      const pf = `${this.W.ui2base}portraits/portrait_mimi_${face || 'smile'}.png`;
      const ptop = top - 36;
      if (this.textures.exists('u2:' + pf)) side.add(this.add.image(328, ptop, 'u2:' + pf).setOrigin(0).setScale(0.5));
      side.add(this.add.text(384, top + 8, this.Lx({ en: 'Mimi', zh: '咩咩' }), { fontFamily: this.FONT, fontSize: '12px', color: col('text_train_no'), resolution: this.res() }));
      side.add(lines);
      if (choices && choices.length) {
        choices.forEach((c, i) => {
          const y = ptop - 4 - (choices.length - i) * 26 + 4;
          const b = this.add.nineslice(399, y, K(i === 0 ? 'btn_red_9slice' : 'btn_outline_9slice'), null, 216, 22, 6, 6, 6, 6).setOrigin(0).setInteractive({ useHandCursor: true });
          b.on('pointerup', () => { side.removeAll(true); talking = false; c.fn(); });
          side.add(b);
          side.add(this.add.text(399 + 108, y + 11, this.Lx(c.label), { fontFamily: this.FONT, fontSize: '12px', color: i === 0 ? col('text_on_red') : col('red'), resolution: this.res() }).setOrigin(0.5));
        });
        this.primary2(null, () => { side.removeAll(true); talking = false; choices[0].fn(); });
      } else {
        // 点一下或按空格继续
        const z = this.add.zone(0, 0, 640, 360).setOrigin(0).setInteractive();
        const go = () => { side.removeAll(true); talking = false; (then || (() => {}))(); };
        z.on('pointerup', go);
        side.addAt(z, 0);
        this.primary2(null, go);
      }
    };
    const hint = text => {   // 不挡操作的小提示
      side.removeAll(true);
      const t = this.add.text(334, 0, this.Lx(text), { fontFamily: this.FONT, fontSize: '12px', color: col('text_main'), resolution: this.res(), wordWrap: { width: 272, useAdvancedWrap: true }, lineSpacing: 4 });
      const h = t.height + 16, top = 355 - h;
      t.y = top + 8;
      const g = this.add.graphics();
      g.fillStyle(0x3B1E14).fillRect(320, top, 295, h);
      g.fillStyle(0xFCEBC8).fillRect(322, top + 2, 291, h - 4);
      side.add(g); side.add(t);
      const pf = `${this.W.ui2base}portraits/portrait_mimi_smile.png`;
      if (this.textures.exists('u2:' + pf)) side.add(this.add.image(328, top - 52, 'u2:' + pf).setOrigin(0).setScale(0.5));
    };

    // ---------- 结果 ----------
    const finish = (result) => {
      clearHits();
      this.input.off('wheel', onWheel);
      this.input.off('pointermove', onDrag);
      this.input.off('pointerdown', onDown);
      this.input.off('pointerup', onUp);
      list = null;
      ui.removeAll(true);
      if (this.hud) this.hud.setVisible(true);
      Object.entries(result).forEach(([k, v]) => { if (v) this.S.flags[k] = true; });
      this.next();
    };

    // ---------- 咩咩在 App 里的几段话 ----------
    const soldoutTalk = () => {
      counts.refresh = 0; counts.soldout = 0;
      say({ en: 'Sold out? Only the deluxe sleeper is left, and it costs way more!', zh: '没票？只剩高级动卧，贵得多！' }, 'worried', null, () =>
        say({ en: "It's the Spring Festival rush. Lots of people head home by train, so seats go fast.", zh: '现在是春运，很多人坐火车回家，座位一下就没了。' }, 'worried', null, () =>
          say({ en: "Refreshing won't bring seats back. Try another train, or ask at the station window. Baa.", zh: '一直刷新也刷不出票。试试别的车次，或者去车站窗口问问。咩。' }, 'smile', [
            { label: { en: 'Pick another train', zh: '换一趟车次' }, fn: () => { expand(idx('D967')); hint({ en: 'D967 leaves 5 minutes later. Seats left!', zh: 'D967 晚 5 分钟发车，还有座！' }); } },
            { label: { en: 'Go to the station window', zh: '去北京丰台站窗口' }, fn: () => finish({ 'bj-window': true }) },
            { label: { en: 'Buy the deluxe sleeper (¥1840)', zh: '买高级动卧（¥1840）' }, fn: () => deluxeTalk() }
          ])));
    };
    const deluxeTalk = () => {
      say({ en: "Whoa, ¥1840 for one berth! That's about three times a second-class seat. Still want it? It's your trip!", zh: '哇，一个铺位 1840！差不多是二等座的三倍。还要买吗？你的旅行你做主！' }, 'surprised', [
        { label: { en: 'Buy it anyway', zh: '照买' }, fn: () => book(idx('D965'), T[idx('D965')].seats.findIndex(x => x[0] === 'EMU deluxe sleeper')) },
        { label: { en: 'Let me look again', zh: '我再看看' }, fn: () => { expand(idx('D965')); hint({ en: 'Take your time. Tap a train to see its seats.', zh: '慢慢看。点车次看看席别。' }); } }
      ]);
    };

    // ---------- ① 车次列表 ----------
    // vv 12/17：我们是晚上出发，下午的 G323 不放；美术只画了「高级动卧」和「二等座」两条路线，
    //   所以只有 D965 高级动卧、D967 二等座能买，其他席别都售罄（不改 B 的 layout，这里覆盖）
    const OPEN = { D965: ['EMU deluxe sleeper'], D967: ['second-class seat'] };
    const T = L.data.trains.filter(t => OPEN[t.no]).map(t => ({
      ...t, seats: t.seats.map(s2 => [s2[0], s2[1], OPEN[t.no].includes(s2[0]) ? 'book' : 'sold_out', ...s2.slice(3)])
    }));
    const idx = no => T.findIndex(t => t.no === no);
    const rowH = seat => (seat[3] && typeof seat[3] === 'object') ? 32 : (seat[3] || seat[4]) ? 26 : 22;
    const cardH = i => i === expanded ? 46 + T[i].seats.reduce((a, s2) => a + rowH(s2), 0) + 10 : 46;

    const drawList = () => {
      list.removeAll(true);
      clearHits();
      hit(250, 12, 18, 18, refresh);
      hit(76, 76, 128, 18, () => shake(dateField));
      hit(16, 78, 14, 14, () => shake(dateField));
      hit(250, 78, 14, 14, () => shake(dateField));
      let y = 6;
      T.forEach((t, i) => {
        const h = cardH(i);
        const c = this.add.container(0, y);
        list.add(c);
        nine(c, 0, 0, i === expanded ? 'card_active_9slice' : 'card_9slice', 256, h, 8);
        tx(c, 10, 6, t.dep, 24, 'text_main');
        tx(c, 96, 4, t.no, 12, 'text_train_no', 0.5);
        img(c, 74, 16, 'train_arrow_short');
        const dur = this.add.text(0, 22, t.dur, { fontFamily: this.FONT, fontSize: '10px', color: col('text_secondary'), resolution: this.res() });
        const cx = 96 - (dur.width + 10) / 2;
        img(c, cx, 23, 'icon_clock');
        dur.x = cx + 10; c.add(dur);
        const arr = tx(c, 126, 6, t.arr, 24, 'text_main');
        if (t.plus) tx(c, arr.x + arr.width + 2, 3, t.plus, 8, 'text_price');
        tx(c, 246, 5, zhOn() ? '起' : 'From', 10, 'text_secondary', 1);
        const num = tx(c, 246, 16, t.from, 24, 'text_price', 1);
        tx(c, 246 - num.width - 1, 27, '¥', 12, 'text_price', 1);
        tx(c, 10, 32, st(t.dep_station), 10, 'text_secondary');
        tx(c, 126, 32, st(t.arr_station), 10, 'text_secondary');
        // 点卡片上半部分：展开 / 收起
        hit(VIEW.x, VIEW.y + y - scroll, 256, 46, () => expand(i === expanded ? -1 : i), { inView: true });
        if (i === expanded) {
          const sh = T[i].seats.reduce((a, s2) => a + rowH(s2), 0) + 6;
          nine(c, 8, 46, 'seat_panel_9slice', 240, sh, 6);
          let ry = 49;
          t.seats.forEach((seat, j) => {
            const [name, price, state, extra, left] = seat;
            const berth = extra && typeof extra === 'object';
            const leftTxt = berth ? left : extra;
            const h2 = rowH(seat);
            const Y = berth ? { n: 5, p: 5, l: 17, b: 8 } : leftTxt ? { n: 8, p: 3, l: 16, b: 5 } : { n: 6, p: 6, b: 3 };
            tx(c, 18, ry + Y.n, cls(name), 12, 'text_main');
            tx(c, 180, ry + Y.p, '¥' + price, 12, 'text_price', 1);
            if (leftTxt) tx(c, 180, ry + Y.l, leftTxt, 8, 'text_good', 1);
            if (berth) tx(c, 18, ry + 19, `Upper ¥${extra.upper}  Lower ¥${extra.lower}`, 8, 'text_secondary');
            const btn = img(c, 190, ry + Y.b, state === 'book' ? 'btn_book' : 'btn_soldout');
            tx(c, 214, ry + Y.b + 4, state === 'book' ? (zhOn() ? '预订' : 'Book') : (zhOn() ? '售罄' : 'Sold out'), 10, state === 'book' ? 'text_on_red' : 'soldout_text', 0.5);
            const by = VIEW.y + y + ry + Y.b - scroll;
            hit(VIEW.x + 190, by, 48, 16, () => {
              if (state !== 'book') {
                shake(btn);
                counts.soldout += 1;
                if (counts.soldout >= 3) soldoutTalk();
                return;
              }
              if (t.no === 'D965') return deluxeTalk();
              book(i, j);
            }, { inView: true });
            if (j < t.seats.length - 1) img(c, 14, ry + h2 - 1, 'divider_dots');
            ry += h2;
          });
        }
        y += h + 8;
      });
      listH = y;
      list.y = VIEW.y - scroll;
    };
    let dateField = null;
    const showList = () => {
      header('route');
      img(phone, 250, 12, 'btn_refresh');
      dateField = img(page, 76, 76, 'date_field');
      tx(page, 146, 80, zhOn() ? '2月3日 周三' : L.s1_list.date_text.text, 12, 'text_main', 0.5);
      img(page, 16, 78, 'btn_prev');
      img(page, 250, 78, 'btn_next');
      list = this.add.container(VIEW.x, VIEW.y);
      page.add(list);
      const m = this.make.graphics({ add: false });
      m.fillStyle(0xffffff).fillRect(PX + VIEW.x, PY + VIEW.y, VIEW.w, VIEW.h);
      list.setMask(m.createGeometryMask());
      drawList();
    };
    const clampScroll = () => { scroll = Math.max(0, Math.min(scroll, Math.max(0, listH - VIEW.h))); };
    const expand = i => {
      expanded = i;
      if (i >= 0) {
        // 展开后把整张卡滚进来：卡底在视口底上 4 px，不越过卡顶
        let top = 6;
        for (let k = 0; k < i; k++) top += cardH(k) + 8;
        const bottom = top + cardH(i);
        if (bottom - scroll > VIEW.h - 4) scroll = bottom - VIEW.h + 4;
        if (top < scroll) scroll = top;
      }
      drawList();
      clampScroll();
      drawList();
    };
    const refresh = () => {
      counts.refresh += 1;
      this.tweens.add({ targets: list, alpha: 0.3, duration: 120, yoyo: true });
      if (counts.refresh >= 2) this.time.delayedCall(260, soldoutTalk);
    };
    // 滚轮、拖动
    const inView = p => ux(p) >= PX + VIEW.x && ux(p) <= PX + VIEW.x + VIEW.w && uy(p) >= PY + VIEW.y && uy(p) <= PY + VIEW.y + VIEW.h;
    const onWheel = (p, o, dx, dy) => { if (!list || talking || !inView(p)) return; scroll += dy * 0.4; clampScroll(); drawList(); };
    let dragFrom = null;
    const onDown = p => { this.dragMoved = false; dragFrom = list && inView(p) ? { y: p.y, s: scroll } : null; };
    const onDrag = p => {
      if (!dragFrom || !p.isDown || talking) return;
      const d = (dragFrom.y - p.y) / ((this.uiCam && this.uiCam.zoom) || 1);
      if (Math.abs(d) > 3) this.dragMoved = true;
      if (this.dragMoved) { scroll = dragFrom.s + d; clampScroll(); list.y = VIEW.y - scroll; }
    };
    this.input.on('wheel', onWheel);
    this.input.on('pointerdown', onDown);
    this.input.on('pointermove', onDrag);
    const onUp = () => { if (this.dragMoved) { drawList(); this.time.delayedCall(0, () => { this.dragMoved = false; }); } };
    this.input.on('pointerup', onUp);

    // ---------- ② 订票确认 ----------
    const tripRows = (c, t, y) => {
      const no = tx(c, 10, y, t.no, 12, 'text_train_no');
      tx(c, no.x + no.width + 8, y + 1, zhOn() ? '2月3日 周三' : L.data.date.replace(' (2027)', ''), 10, 'text_secondary');
      const dur = tx(c, 246, y + 1, t.dur, 10, 'text_secondary', 1);
      img(c, 246 - dur.width - 11, y + 2, 'icon_clock');
      tx(c, 10, y + 16, t.dep, 24, 'text_main');
      img(c, 106, y + 26, 'train_arrow');
      tx(c, 234, y + 16, t.arr, 24, 'text_main', 1);
      if (t.plus) tx(c, 236, y + 13, t.plus, 8, 'text_price');
      tx(c, 10, y + 42, st(t.dep_station), 10, 'text_secondary');
      tx(c, 246, y + 42, st(t.arr_station), 10, 'text_secondary', 1);
    };
    const book = (i, j) => {
      const t = T[i], seat = t.seats[j];
      const berth = seat[3] && typeof seat[3] === 'object';
      header(zhOn() ? '预订' : 'Book', { back: () => { header('route'); showList(); } });
      side.removeAll(true);
      const S2 = L.s2_book;
      const card = this.add.container(12, 80); page.add(card);
      nine(card, 0, 0, 'card_9slice', 256, 90, 8);
      tripRows(card, t, 6);
      nine(card, 8, 60, 'seat_panel_9slice', 240, 24, 6);
      img(card, 16, 66, berth ? 'icon_berth' : 'icon_seat');
      const ct = tx(card, 32, 66, cls(seat[0]), 12, 'text_main');
      img(card, 32 + ct.width + 4, 71, 'icon_chevron_down');
      tx(card, 238, 66, '¥' + seat[1], 12, 'text_price', 1);
      tx(page, 16, 178, zhOn() ? '乘客' : 'Passengers', 12, 'text_main');
      const pc = this.add.container(12, 194); page.add(pc);
      nine(pc, 0, 0, 'card_9slice', 256, 44, 8);
      img(pc, 8, 8, 'avatar_frame');
      if (this.textures.exists('player')) {
        // 玩家角色的头：第 1 帧裁 x 6–25、y 4–23，圆形遮罩
        const head = this.add.image(12 - 6, 12 - 4, 'player', 1).setOrigin(0).setCrop(6, 4, 20, 20);
        pc.add(head);
        const mg = this.make.graphics({ add: false });
        mg.fillStyle(0xffffff).fillCircle(PX + 12 + 12 + 10, PY + 194 + 12 + 10, 10);
        head.setMask(mg.createGeometryMask());
      }
      const name = [this.profile.name, this.profile.family].filter(Boolean).join(' ') || 'Traveler';
      tx(pc, 44, 8, name, 12, 'text_main');
      nine(pc, 44, 25, 'tag_9slice', 38, 14, 3);
      tx(pc, 63, 28, zhOn() ? '成人' : 'Adult', 8, 'text_secondary', 0.5);
      tx(pc, 88, 26, zhOn() ? '护照' : 'Passport', 10, 'text_secondary');
      img(pc, 136, 26, 'icon_verified');
      tx(pc, 149, 26, zhOn() ? '已核验' : 'Verified', 10, 'text_good');
      nine(page, 12, 244, 'btn_outline_9slice', 256, 22, 6);
      const ae = tx(page, 0, 249, zhOn() ? '添加 / 编辑乘客' : 'Add/edit passengers', 12, '#B4402A');
      const aw = 11 + 4 + ae.width;
      img(page, 140 - aw / 2, 249 + 1, 'icon_plus');
      ae.x = 140 - aw / 2 + 15;
      const pol = tx(page, 16, 274, zhOn() ? '购票须知' : 'Ticketing policy', 10, 'text_secondary');
      img(page, pol.x + pol.width + 3, 275, 'icon_info');
      nine(page, 12, 288, 'btn_red_9slice', 256, 24, 6);
      tx(page, 140, 294, zhOn() ? '提交订单' : 'Purchase', 12, 'text_on_red', 0.5);
      const pay = () => paying(t, seat, berth);
      hit(12, 288, 256, 24, pay);
      this.primary2(null, pay);
    };
    const paying = (t, seat, berth) => {
      clearHits();
      const PO = L.s2_book.paying_overlay;
      page.add(this.add.rectangle(7, 74, 266, 264, 0x3B1E14, 0.55).setOrigin(0));
      nine(page, 80, 170, 'card_active_9slice', 120, 56, 8);
      const sp = this.add.sprite(80 + 52, 170 + 10, K('spinner'), 0).setOrigin(0);
      page.add(sp);
      let f = 0;
      const ev = this.time.addEvent({ delay: 100, loop: true, callback: () => { f = (f + 1) % 8; if (sp.active) sp.setFrame(f); } });
      tx(page, 140, 170 + 34, zhOn() ? '支付中…' : 'Paying...', 12, 'text_main', 0.5);
      this.primary2(null, () => {});
      this.time.delayedCall(PO.duration_ms || 800, () => { ev.remove(); success(t, seat, berth); });
    };

    // ---------- ③ 支付成功 ----------
    const success = (t, seat, berth) => {
      sfx(this, 'sfx_pay_success');
      header(zhOn() ? '支付结果' : 'Payment');
      img(page, 108, 76, 'success_medallion');
      tx(page, 140, 140, zhOn() ? '支付成功' : 'Payment successful', zhOn() ? 12 : 24, 'text_main', 0.5);
      tx(page, 140, 166, zhOn() ? '车票已出。' : 'Your ticket is ready.', 10, 'text_secondary', 0.5);
      tx(page, 140, 178, zhOn() ? '进站时出示护照。' : 'Show your passport at the station.', 10, 'text_secondary', 0.5);
      const c = this.add.container(12, 190); page.add(c);
      nine(c, 0, 0, 'card_9slice', 256, 96, 8);
      tripRows(c, t, 6);
      img(c, 0, 60, 'ticket_perf');
      img(c, 10, 71, berth ? 'icon_berth' : 'icon_seat');
      tx(c, 26, 71, cls(seat[0]), 12, 'text_main');
      tx(c, 246, 72, berth ? 'Car 01  Berth 5 Upper' : 'Car 05  Seat 8F', 10, 'text_secondary', 1);
      tx(c, 10, 85, 'Order No. NH0203-0001', 8, 'text_secondary');
      nine(page, 12, 292, 'btn_outline_9slice', 124, 24, 6);
      tx(page, 74, 298, zhOn() ? '订单详情' : 'Order details', 12, '#B4402A', 0.5);
      nine(page, 144, 292, 'btn_red_9slice', 124, 24, 6);
      tx(page, 206, 298, zhOn() ? '完成' : 'Done', 12, 'text_on_red', 0.5);
      const done = () => finish({ 'bj-ticket': true, 'bj-berth': berth, 'bj-deluxe': t.no === 'D965' });
      hit(144, 292, 124, 24, done);
      this.primary2(null, done);
    };

    showList();
    hint({ en: 'Evening of Feb 3, Beijing → Chengdu. Tap a train to see its seats!', zh: '2 月 3 日晚上，北京 → 成都。点车次看看有没有票！' });
    this.events.once('shutdown', () => { this.input.off('wheel', onWheel); this.input.off('pointermove', onDrag); this.input.off('pointerdown', onDown); });
  }
};
