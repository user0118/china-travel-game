// 《年好！》  标题类界面（B 的 ui_titles_v1，README_ui_titles_v1.md）
//
//   章节字幕：{ "subtitle": …, "screen": "chapter_title" } 改播新的灯笼动画（四城共用，只换字）
//     底图 chapter_title_v2_closed → 精灵图 0–11 帧播一次（第 8 帧数字 60 px，第 9 帧起 48 px，像盖章）→ 12–19 帧循环
//   地名牌：只有 subtitle 的步骤（进新地点）改成往左右展开的横幅，取代以前「一条线 + 大字」的过场
//     中间那段用 tileSprite 拉宽（不用 setScale），每 60 ms 换一次宽度；展开完再出字、分隔线、菱形和 Space
// 坐标都在 assets/ui/ui_titles_v1/ui_titles_v1_layout.json；文字 y 是字身中线。

const D = 'assets/ui/ui_titles_v1/';

export function loadTitles(scene) {
  const img = (k, f) => { if (!scene.textures.exists(k)) scene.load.image(k, D + f); };
  img('tt_closed', 'chapter/chapter_title_v2_closed.png');
  img('tt_open', 'chapter/chapter_title_v2.png');
  if (!scene.textures.exists('tt_lantern')) scene.load.spritesheet('tt_lantern', D + 'chapter/chapter_lantern_sheet.png', { frameWidth: 274, frameHeight: 98 });
  ['left', 'mid', 'right', 'diamond'].forEach(n => img('tt_loc_' + n, `location/loc_banner_${n}.png`));
  img('tt_space', 'location/loc_space_chip.png');
  scene.load.json('tt_layout', D + 'ui_titles_v1_layout.json');
}

const MONTHS = { January: 'Jan', February: 'Feb' };
const ord = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');

export const TitlesMixin = {
  titlesReady() { return !!this.cache.json.get('tt_layout') && this.textures.exists('tt_lantern'); },

  // ---------- 章节字幕 ----------
  showChapterAnim(s) {
    const L = this.cache.json.get('tt_layout').chapter_title;
    const city = this.zone && this.zone.city;
    const base = L.cities[city] || L.cities.beijing;
    const t = { ...base };
    // 同一章的第二天（北京 2/3）：日期和倒计时照这一步的字幕改；农历：2/1 = 腊月廿五
    const m = /^(\w+) (\d+), \d{4}\W+(\d+) days? to/.exec(en(s.subtitle) || '');
    if (m && MONTHS[m[1]] && !base.date.startsWith(`${MONTHS[m[1]]} ${m[2]} `)) {
      const day = Number(m[2]);
      t.date = `${MONTHS[m[1]]} ${day}  ${ord(24 + day)} of the 12th month`;
      t.number = m[3];
      t.countdown = m[3] === '1' ? "day to New Year's Eve" : "days to New Year's Eve";
    }
    this.clearUI();
    this.mode = 'screen';
    if (this.hud) this.hud.setVisible(false);
    const ui = this.ui;
    ui.add(this.add.image(0, 0, 'tt_closed').setOrigin(0));
    const TL = L.text_layout;
    const word = [t.chapter, t.city, t.date, null, t.countdown];
    TL.forEach((o, i) => { if (word[i]) this.t2({ ...o, text: word[i] }).forEach(x => ui.add(x)); });
    // 中文字幕开着时，城市名下面加一行小字
    //   12/15：只写地点（日期下面的牌子已经有了），往上挪进框里
    if (this.S.lang === 'zh' && zh(s.subtitle)) {
      const zp = zh(s.subtitle).split(/\s{2,}/);
      const place = /\d{4}/.test(zp[0]) ? zp.slice(2).join('  ') : zp.join('  ');
      const cityZh = { shanghai: '上海', beijing: '北京', chengdu: '成都', chaoshan: '潮汕' }[city];
      if (place && place !== cityZh) ui.add(this.t2({ text: place, x: 320, y: 119, size: 12, color: '#7A4224', anchor: 'mm' })[0]);
    }
    const spr = this.add.sprite(L.anim.pos[0], L.anim.pos[1], 'tt_lantern', 0).setOrigin(0);
    ui.add(spr);
    const numO = TL[3];
    const num = this.t2({ ...numO, text: t.number, size: 60 })[0].setVisible(false);
    ui.add(num);
    const dur = L.anim.durations_ms;
    let f = 0, timer = null, done = false;
    const step = () => {
      spr.setFrame(f);
      if (f === 8) num.setVisible(true).setFontSize(60);
      if (f === 9) num.setFontSize(48);
      const ms = dur[f];
      f = f >= 19 ? L.anim.loop_from_frame : f + 1;
      timer = this.time.delayedCall(ms, step);
    };
    step();
    const go = () => {
      if (done) return;
      done = true;
      if (timer) timer.remove();
      this.next();
    };
    // 动画播到第 12 帧前按空格：直接跳到展开好的样子；之后再按就继续
    const skipOrGo = () => {
      if (f < 12 && f !== 0) { if (timer) timer.remove(); f = 12; spr.setFrame(12); num.setVisible(true).setFontSize(48); step(); return; }
      go();
    };
    this.primary2(null, skipOrGo);
    const z = this.add.zone(0, 0, 640, 360).setOrigin(0).setInteractive();
    z.on('pointerup', skipOrGo);
    ui.add(z);
    ui.add(this.continueHint(624, 352));
  },

  // ---------- 地名牌 ----------
  showLocation(sub) {
    const L = this.cache.json.get('tt_layout').location_banner;
    const parts = en(sub).split(/\s{2,}/);
    const hasDate = /\d{4}/.test(parts[0]);
    if (hasDate) { this.S.hud.date = parts.slice(0, 2).join('  '); this.drawHud(); }
    let enText = (hasDate ? parts.slice(1) : parts).join('  ');
    const zparts = (zh(sub) || '').split(/\s{2,}/);
    let zhText = zh(sub) ? (hasDate ? zparts.slice(1) : zparts).join('  ') : '';
    // 中文模式：牌子上只写中文一行
    if (this.S.lang === 'zh' && zhText) { enText = zhText; zhText = ''; }
    this.clearUI();
    this.mode = 'screen';
    if (this.hud) this.hud.setVisible(false);
    const ui = this.ui;
    const box = this.add.container(0, 0);
    ui.add(box);
    const top = L.top, lw = L.pieces.left_size[0], rw = L.pieces.right_size[0];
    const left = this.add.image(0, top, 'tt_loc_left').setOrigin(0);
    const mid = this.add.tileSprite(0, top, 1, 98, 'tt_loc_mid').setOrigin(0);
    const right = this.add.image(0, top, 'tt_loc_right').setOrigin(0);
    box.add([left, mid, right]);
    const place = w => {
      const x0 = Math.round(320 - (lw + w + rw) / 2);
      left.x = x0;
      mid.x = x0 + lw;
      mid.setVisible(w > 0);
      if (w > 0) mid.setSize(w, 98);
      right.x = x0 + lw + w;
    };
    const widths = L.unfold.mid_width;
    let i = 0, ready = false;
    place(widths[0]);
    const tick = () => {
      i += 1;
      if (i < widths.length) { place(widths[i]); this.time.delayedCall(L.unfold.frame_ms, tick); return; }
      words();
    };
    this.time.delayedCall(L.unfold.frame_ms, tick);
    const words = () => {
      const [te, tz] = L.text;
      // 英文 16 px 粗体；超过牌子宽度（248 px）就改 12 px
      let e = this.t2({ ...te, text: enText });
      if (e[0].width > 248) { e.forEach(o => o.destroy()); e = this.t2({ ...te, text: enText, size: 12 }); }
      e.forEach(o => box.add(o));
      const g = this.add.graphics();
      g.fillStyle(0xE9A150);
      box.add(g);
      if (zhText) {
        const c = this.t2({ ...tz, text: zhText })[0];
        box.add(c);
        const cl = 320 - c.width / 2, cr = 320 + c.width / 2;
        g.fillRect(171, 78, cl - 10 - 171, 2);
        g.fillRect(cr + 9, 78, 466 - (cr + 9), 2);
        box.add(this.add.image(cl - 16, 89, 'tt_loc_diamond').setOrigin(0.5));
        box.add(this.add.image(cr + 16, 89, 'tt_loc_diamond').setOrigin(0.5));
      } else g.fillRect(171, 78, 466 - 171, 2);
      box.add(this.add.image(L.space_chip.pos[0], L.space_chip.pos[1], 'tt_space').setOrigin(0));
      box.add(this.t2(L.space_chip.text)[0]);
      ready = true;
    };
    let gone = false;
    const go = () => {
      if (!ready || gone) return;
      gone = true;
      this.tweens.add({ targets: box, alpha: 0, duration: 200, onComplete: () => this.next() });
    };
    this.primary2(null, go);
    const z = this.add.zone(0, 0, 640, 360).setOrigin(0).setInteractive();
    z.on('pointerup', go);
    ui.add(z);
  }
};

function en(v) { return v == null ? '' : typeof v === 'string' ? v : (v.en || ''); }
function zh(v) { return v == null ? '' : typeof v === 'string' ? '' : (v.zh || ''); }
