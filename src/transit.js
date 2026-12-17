import { ambience, zoneAmbience } from './audio.js';
// 《年好！》  城市之间的交通过场（B 的 transit_v2，README_transit.md）
//
// 对话里写 { "transit": { "from": "beijing", "to": "chengdu", "by": "hsr_pm", "card": "city_card_chengdu" } }
//   1. 中国地图：路线从 A 城画到 B 城（高铁红色、飞机蓝色虚线），小火车 / 小飞机沿路线走；
//      到了就在城市圆点上方弹出城市数据卡（card 是 ui 里的界面名，没有就不弹）。点一下或按空格继续
//   2. 交通过场：hsr_am / hsr_pm = 高铁车外 → 车厢内（玩家和咩咩坐着，shanghai_v1.2 的 hsr_in_v2）；
//      plane = 飞机在云海上 → 白天机舱（chaoshan_v1.2 的 cabin_day_v2）；
//      sleeper = 动卧 B32 v2（beijing_v2.2）：丰台站站台走上车 → 夜里的包厢 → 成都东站站台走下车
//      hsr2 = 北京 → 成都二等座夜车（B hsr2_bj_cd_v2，12/17）：丰台站站台（夜）走上车 → 夜里车厢坐着、窗外灯光往后跑
//             → 清晨车厢 → 成都东站站台（清晨）走下车。两个站台跟动卧共用
//      写 "by_seat": "hsr2" 的话，没买卧铺（flags 里没有 bj-berth）就走二等座这条
//   3. 淡出，接着往下走对话
// 地图依据自然资源部标准地图 GS(2016)2923 号，左下角必须写审图号（城市卡的字里已经有，没有卡时这里补上）。

const T = 'assets/transit_v2/';
const LAYERS = {
  hsr: [['hsr_sky', 0], ['hsr_far', 0.3], ['hsr_mid', 1], ['hsr_viaduct', 2], ['hsr_train', 0], ['hsr_near', 3.2]],
  plane: [['plane_sky', 0], ['plane_wisps', -0.2], ['plane_land', -0.5], ['plane_cloudsea', -1.2], ['plane', 0], ['plane_front', -2.8]]
};

export function loadTransit(scene) {
  const img = (k, f) => { if (!scene.textures.exists(k)) scene.load.image(k, T + f); };
  // 12/17：china_map_v2 = 原图只改了海和陆地的颜色、海岸外加一像素阴影；所有界线、海岛、断续线的像素一个都没动（标准地图不能改界线）
  img('tr_map', 'map/china_map_v2.png');
  img('tr_train', 'map/icon_train.png');
  img('tr_plane', 'map/icon_plane.png');
  if (!scene.textures.exists('tr_marker')) scene.load.spritesheet('tr_marker', T + 'map/city_marker_sheet.png', { frameWidth: 13, frameHeight: 13 });
  scene.load.json('tr_mapjson', T + 'map/china_map.json');
  ['', '_pm'].forEach(pm => LAYERS.hsr.forEach(([k]) => img(k + pm, `hsr_out/${k}${pm}.png`)));
  LAYERS.plane.forEach(([k]) => img(k, `plane/${k}.png`));
  // 12/13：车厢里、机舱里改成正面透视（跟序章机舱一样坐着），动卧换 B32 v2
  const abs = (k, f) => { if (!scene.textures.exists(k)) scene.load.image(k, f); };
  abs('hsr2_bg', SH + 'transit/hsr_in_v2/hsr_in_bg.png');
  abs('hsr2_fg', SH + 'transit/hsr_in_v2/hsr_in_fg_armrests.png');
  abs('mimi_sit_n', SH + 'sprites/mimi_sit_neutral.png');
  ['cabin_day_bg', 'cabin_day_fg_armrests', 'belt_player', 'belt_mimi'].forEach(n => abs('cd2_' + n, CS + 'transit/cabin_day_v2/' + n + '.png'));
  ['platform_beijing', 'platform_chengdu', 'room_night_glassless'].forEach(n => abs('b32_' + n, BJ + 'transit/b32_v2/b32v2_' + n + '.png'));
  ['carriage_night_glassless', 'carriage_night_fg_armrests', 'carriage_dawn_bg', 'carriage_dawn_fg_armrests'].forEach(n => abs('h2_' + n, BJ + 'transit/hsr2_bj_cd/hsr2_' + n + '.png'));
  if (!scene.textures.exists('tr_pin')) scene.load.image('tr_pin', 'assets/ui/cards/pin_pointer.png');
}

const SH = 'assets/shanghai_v1.2/', CS = 'assets/chaoshan_v1.2/', BJ = 'assets/beijing_v2.2/';
// 坐着的玩家（不带暖色那套）：按底边中点 (428, 342) 放；咩咩左上角 (476, 216)；扶手前面只再画上半身
const SIT = { px: 428, pb: 342, pKeep: 109, m: [476, 216], mKeep: 95 };
export function sitNeutralFile(look) {
  const color = look.hair === 'hijab' ? 'none' : look.hairColor;
  return `${SH}sprites/player_sit_neutral/player_sit_${look.hair}_${color}_${look.skin}_${look.coat}.png`;
}
const ORDER = ['shanghai', 'beijing', 'chengdu', 'chaoshan'];

export const TransitMixin = {
  showTransit(s) {
    const cfg = s.transit;
    this.clearUI();
    ambience(this, cfg.by === 'plane' ? 'sfx_cabin_engine' : 'sfx_train_interior');   // 路上：火车 / 飞机的声音
    this.mode = 'screen';
    if (this.hud) this.hud.setVisible(false);
    let layer = this.add.container(0, 0);
    this.ui.add(layer);
    let step = 0;
    let ticker = null;
    const stopTicker = () => { if (ticker) { ticker.remove(); ticker = null; } };
    const next = () => {
      stopTicker();
      layer.removeAll(true);
      step += 1;
      if (step === 1) return travel();
      this.stopFacts();
      this.cameras.main.fadeOut(250, 0, 0, 0);
      this.time.delayedCall(260, () => {
        layer.destroy();
        ambience(this, zoneAmbience(this.zoneId));
        this.cameras.main.fadeIn(300, 0, 0, 0);
        this.next();
      });
    };
    const skip = () => { if (this.mode === 'screen') next(); };

    // ---------- 1. 地图 ----------
    const map = () => {
      const mj = this.cache.json.get('tr_mapjson');
      const C = mj.cities;
      layer.add(this.add.image(0, 0, 'tr_map').setOrigin(0));
      const from = C[cfg.from], to = C[cfg.to];
      const plane = cfg.by === 'plane';
      // 城市标记：去过的金色、要去的红色、还没去的灰色
      const toIdx = ORDER.indexOf(cfg.to);
      ORDER.forEach((c, i) => {
        if (!C[c]) return;
        const f = c === cfg.to ? 1 : i < toIdx ? 2 : 0;
        layer.add(this.add.image(C[c][0], C[c][1], 'tr_marker', f).setOrigin(0.5));
      });
      // 城市名牌（中文模式显示中文）：要去的城市红底，去过的米色，还没去的灰
      const TAG = { shanghai: [10, 0, 'Shanghai'], beijing: [10, -2, 'Beijing'], chengdu: [-10, 0, 'Chengdu'], chaoshan: [10, 2, 'Chaoshan'] };
      ORDER.forEach((c, i) => {
        if (!C[c] || !TAG[c]) return;
        const [ox, oy, name] = TAG[c];
        const cur = c === cfg.to, done = i < toIdx || c === cfg.from;
        const t = this.t2({ text: name, x: 0, y: 0, size: 10, color: cur ? '#FCEBC8' : done ? '#5A2A1A' : '#8A7A6A', anchor: 'lm' })[0];
        const w = Math.ceil(t.width) + 8, h = 13;
        const x0 = ox < 0 ? C[c][0] + ox - w : C[c][0] + ox, y0 = C[c][1] + oy - h / 2;
        const bg = this.add.graphics();
        bg.fillStyle(cur ? 0xB8412E : done ? 0xFCEBC8 : 0xE6DDCC, cur || done ? 0.95 : 0.85).fillRoundedRect(x0, y0, w, h, 3);
        bg.lineStyle(1, cur ? 0x7A2418 : 0xA0805A, 0.9).strokeRoundedRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1, 3);
        t.setPosition(x0 + 4, y0 + h / 2);
        layer.add(bg); layer.add(t);
      });
      // 走过的路段先画好（火车红、飞机蓝，全游戏只有成都→潮汕是飞机）
      const past = this.add.graphics();
      layer.add(past);
      for (let i = 0; i < ORDER.indexOf(cfg.from); i++) {
        const a = C[ORDER[i]], b = C[ORDER[i + 1]];
        if (!a || !b) continue;
        past.lineStyle(2, ORDER[i + 1] === 'chaoshan' ? 0x3D6FB6 : 0xB8412E, 0.8);
        const L2 = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let d = 0; d < L2; d += 8) {
          const e = Math.min(d + 5, L2);
          past.lineBetween(a[0] + (b[0] - a[0]) * d / L2, a[1] + (b[1] - a[1]) * d / L2, a[0] + (b[0] - a[0]) * e / L2, a[1] + (b[1] - a[1]) * e / L2);
        }
      }
      // 路线：虚线一段一段画出来，小图标跟着走
      const g = this.add.graphics();
      layer.add(g);
      const color = plane ? 0x3D6FB6 : 0xB8412E;
      const dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy);
      const icon = this.add.image(from[0], from[1], plane ? 'tr_plane' : 'tr_train').setOrigin(0.5);
      if (plane) icon.setRotation(Math.atan2(dy, dx));
      else if (dx < 0) icon.setFlipX(true);
      layer.add(icon);
      const credit = mj.credit_text || { text: '审图号：GS(2016)2923号', x: 10, y: 342 };
      const card = cfg.card && this.W.ui2[cfg.card];
      if (!card) layer.add(this.add.text(credit.x, credit.y, credit.text, { fontFamily: this.FONT, fontSize: '12px', color: '#6A3A2A', resolution: this.res() }).setOrigin(0, 0));
      const prog = { t: 0 };
      this.tweens.add({
        targets: prog, t: 1, duration: 1800, ease: 'Sine.inOut',
        onUpdate: () => {
          g.clear();
          g.lineStyle(2, color, 1);
          const d = prog.t * len;
          for (let a = 0; a < d; a += 8) {
            const b = Math.min(a + 5, d);
            g.lineBetween(from[0] + dx * a / len, from[1] + dy * a / len, from[0] + dx * b / len, from[1] + dy * b / len);
          }
          icon.setPosition(from[0] + dx * prog.t, from[1] + dy * prog.t);
        },
        onComplete: () => {
          if (card) {
            const [cx, cy] = card.card_xy;
            const box = this.add.container(0, 0).setAlpha(0);
            box.add(this.add.image(cx, cy, this.tk(card, card.layer)).setOrigin(0));
            // 卡下面的小尖角指着城市（城市x − 8, 卡片y + 110）
            if (card.pin_pointer && this.textures.exists('tr_pin')) box.add(this.add.image(card.pin_pointer[0], card.pin_pointer[1], 'tr_pin').setOrigin(0));
            // B 北京卡上的日期写成了 1/4（北京那天是 2 月 2 日），先在这里改，B 改图层文字后删掉
            //   出处按 C 12/15：去哪儿的春节预订排名是紫牛新闻 2025 年 12 月发的
            const FIX = { "1/4  3 days to New Year's Eve": "2/2  3 days to New Year's Eve", "1/4 · 3 days to New Year's Eve": "2/2  3 days to New Year's Eve",
              'Source: Qunar booking data': 'Source: Qunar via Ziniu News, Dec 2025', 'Source: Qunar via Ziniu News': 'Source: Qunar via Ziniu News, Dec 2025' };
            (card.text || []).forEach(t => this.t2(FIX[t.text] ? { ...t, text: FIX[t.text] } : t).forEach(o => box.add(o)));
            layer.add(box);
            this.tweens.add({ targets: box, alpha: 1, duration: 300 });
          }
          layer.add(this.continueHint(624, 352));
          this.primary2(null, skip);
          const z = this.add.rectangle(0, 0, 640, 360, 0, 0).setOrigin(0).setInteractive();
          z.on('pointerdown', skip);
          layer.add(z);
        }
      });
    };

    // ---------- 2. 交通过场 ----------
    // 坐着：底图 → 玩家整张 → 咩咩整张 → 扶手 → 玩家、咩咩只画上半身 →（飞机）安全带
    const seated = (bg, fg, belts, tint, under) => {
      layer.add(this.add.image(0, 0, bg).setOrigin(0));
      if (under) under();   // 底图和人中间如果要再垫一层（现在没用到）
      const ps = this.textures.exists('player_sit_n') ? this.textures.get('player_sit_n').getSourceImage() : null;
      const px = ps ? Math.floor(SIT.px - ps.width / 2) : 0, py = ps ? SIT.pb - ps.height : 0;
      const parts2 = [];
      if (ps) parts2.push(this.add.image(px, py, 'player_sit_n').setOrigin(0));
      parts2.push(this.add.image(SIT.m[0], SIT.m[1], 'mimi_sit_n').setOrigin(0));
      parts2.forEach(o => layer.add(o));
      layer.add(this.add.image(0, 0, fg).setOrigin(0));
      if (ps) parts2.push(layer.add(this.add.image(px, py, 'player_sit_n').setOrigin(0).setCrop(0, 0, ps.width, SIT.pKeep)) && layer.last);
      parts2.push(layer.add(this.add.image(SIT.m[0], SIT.m[1], 'mimi_sit_n').setOrigin(0).setCrop(0, 0, 200, SIT.mKeep)) && layer.last);
      if (tint) parts2.forEach(o => o.setTint(tint));
      (belts || []).forEach(b => layer.add(this.add.image(0, 0, b).setOrigin(0)));
    };
    // 站台上往右走：每 160 ms 换一帧、往右 8 px，3 倍大
    const walkers = (bg, P2, M2) => {
      layer.add(this.add.image(0, 0, bg).setOrigin(0));
      const who = [];
      who.push([this.add.sprite(M2.x_start, M2.top_y, 'mimi', 12).setOrigin(0).setScale(M2.scale || 3), 12]);
      if (this.textures.exists('player')) who.push([this.add.sprite(P2.x_start, P2.top_y, 'player', 8).setOrigin(0).setScale(P2.scale || 3), 8]);
      who.forEach(([o]) => layer.add(o));
      let f = 0;
      return () => { f += 1; who.forEach(([o, base]) => { o.setFrame(base + (f % 4)); o.x += 8; }); };
    };
    // 二等座夜车车厢（B hsr2_bj_cd_v2）：窗玻璃挖空了，最底层铺 #0E142C，画往左跑的灯点和电线杆影子
    //   （大小、速度、颜色跟动卧一样；窗户比动卧宽四倍多，灯点也多放几倍，密度才一样），再叠车厢和坐着的人。
    //   night = 夜里（坐姿偏冷），否则清晨（窗外是画好的，坐姿偏暖）；每秒车厢往下晃 1 px
    const carriage2 = night => {
      const W0 = { x: 12, y: 133, w: 615, h: 118 };
      const back = this.add.container(0, 0);
      const lights = [];
      let pole = null;
      if (night) {
        back.add(this.add.rectangle(W0.x, W0.y, W0.w, W0.h, 0x0E142C).setOrigin(0));
        for (let i = 0; i < 56; i++) {
          const near = i % 3 === 0;
          const r = this.add.rectangle(W0.x + Math.random() * W0.w, 140 + Math.random() * 100, near ? 7 : 1, 1, i % 2 ? 0xFFD68C : 0xFFAA6E).setOrigin(0);
          lights.push([r, near ? 160 : 40]);
          back.add(r);
        }
        pole = this.add.rectangle(W0.x + W0.w, W0.y, 4, W0.h, 0x080C1A).setOrigin(0);
        back.add(pole);
        layer.add(back);
      }
      const inner = this.add.container(0, 0);
      layer.add(inner);
      const outer = layer;
      layer = inner;   // seated() 往 layer 里加，暂时指到车厢这一层
      if (night) seated('h2_carriage_night_glassless', 'h2_carriage_night_fg_armrests', null, 0xC8CEE2);
      else seated('h2_carriage_dawn_bg', 'h2_carriage_dawn_fg_armrests', null, 0xFFF0DC);
      layer = outer;
      let t = 0;
      return dt => {
        t += dt;
        lights.forEach(([r, v]) => { r.x -= v * dt / 1000; if (r.x < W0.x - 8) { r.x = W0.x + W0.w; r.y = 140 + Math.random() * 100; } });
        if (pole) { pole.x -= 260 * dt / 1000; if (pole.x < W0.x - 400) pole.x = W0.x + W0.w; }
        const dy = (t % 1000) < 120 ? 1 : 0;
        inner.y = dy; back.y = dy;
      };
    };
    // 动卧包厢：窗玻璃挖空了，后面铺深蓝，再画往左跑的灯点、电线杆影子；每秒车厢往下晃 1 px
    const room = () => {
      const W0 = { x: 460, y: 55, w: 144, h: 92 };
      const back = this.add.container(0, 0);
      back.add(this.add.rectangle(W0.x, W0.y, W0.w, W0.h, 0x0E142C).setOrigin(0));
      const lights = [];
      for (let i = 0; i < 14; i++) {
        const near = i % 3 === 0;
        const r = this.add.rectangle(W0.x + Math.random() * W0.w, W0.y + 8 + Math.random() * (W0.h - 16), near ? 7 : 1, 1, i % 2 ? 0xFFD68C : 0xFFAA6E).setOrigin(0);
        lights.push([r, near ? 160 : 40]);
        back.add(r);
      }
      const pole = this.add.rectangle(W0.x + W0.w, W0.y, 4, W0.h, 0x080C1A).setOrigin(0);
      back.add(pole);
      layer.add(back);
      const fg = this.add.image(0, 0, 'b32_room_night_glassless').setOrigin(0);
      layer.add(fg);
      let t = 0;
      return dt => {
        t += dt;
        lights.forEach(([r, v]) => { r.x -= v * dt / 1000; if (r.x < W0.x - 8) { r.x = W0.x + W0.w; r.y = W0.y + 8 + Math.random() * (W0.h - 16); } });
        pole.x -= 260 * dt / 1000;
        if (pole.x < W0.x - 400) pole.x = W0.x + W0.w;
        const dy = (t % 1000) < 120 ? 1 : 0;
        fg.y = dy; back.y = dy;
      };
    };
    const travel = () => {
      this.startFacts();   // 路上：顶部轮播新年小知识（12/17）
      const by = cfg.by_seat && !this.S.flags['bj-berth'] ? cfg.by_seat : cfg.by;
      const plane = by === 'plane';
      const pm = by === 'hsr_pm' ? '_pm' : '';
      const B32 = (this.W.b32 || {});
      const parts = by === 'sleeper' ? [['b32_bj', ''], ['b32_room', ''], ['b32_cd', '']]
        : by === 'hsr2' ? [['h2_bj', ''], ['h2_night', ''], ['h2_dawn', ''], ['h2_cd', '']]
        : plane ? [['plane', ''], ['cabin', '']] : [['hsr', pm], ['inside', pm]];
      let k = 0;
      const show = () => {
        stopTicker();
        layer.removeAll(true);
        layer.y = 0;
        const [kind, suf] = parts[k];
        const tiles = [];
        let tick = null, hold = 4200;   // 12/17：拉长一点，让人看得完小知识（原来 2.6 秒）
        if (kind === 'inside') {
          seated('hsr2_bg', 'hsr2_fg', null, 0xFFF6EC);
        } else if (kind === 'cabin') {
          seated('cd2_cabin_day_bg', 'cd2_cabin_day_fg_armrests', ['cd2_belt_player', 'cd2_belt_mimi'], null);
        } else if (kind === 'h2_night' || kind === 'h2_dawn') {
          tick = carriage2(kind === 'h2_night');
          hold = kind === 'h2_night' ? 5600 : 4200;
        } else if (kind === 'b32_bj' || kind === 'b32_cd' || kind === 'h2_bj' || kind === 'h2_cd') {
          // 二等座夜车的两个站台直接用动卧的（B hsr2_bj_cd_v2），走路数值一样
          const bj = kind === 'b32_bj' || kind === 'h2_bj';
          const P0 = bj ? (B32.platform_beijing || {}) : (B32.platform_chengdu || {});
          const bgKey = bj ? 'b32_platform_beijing' : 'b32_platform_chengdu';
          const step = walkers(bgKey,
            P0.player || { x_start: bj ? 196 : 380, top_y: 208, scale: 3 },
            P0.mimi || { x_start: bj ? 120 : 300, top_y: 210, scale: 3 });
          let acc = 0;
          tick = dt => { acc += dt; while (acc >= 160) { acc -= 160; step(); } };
          hold = 4000;
        } else if (kind === 'b32_room') {
          tick = room();
          hold = 5200;
        } else {
          LAYERS[kind].forEach(([key, speed]) => {
            const tex = key + suf;
            const src = this.textures.get(tex).getSourceImage();
            if (speed === 0) {
              const pos = key === 'hsr_train' ? [110, 149] : key === 'plane' ? [170, 150] : [0, 0];
              layer.add(this.add.image(pos[0], pos[1] - 12, tex).setOrigin(0));
            } else {
              const ts = this.add.tileSprite(0, -12, 640, src.height, tex).setOrigin(0);
              layer.add(ts);
              tiles.push([ts, 'x', speed]);
            }
          });
        }
        ticker = this.time.addEvent({
          delay: 16, loop: true, callback: () => {
            tiles.forEach(([ts, ax, v]) => { if (ax === 'x') ts.tilePositionX -= v; else ts.tilePositionY += v; });
            if (tick) tick(16);
          }
        });
        layer.add(this.continueHint(624, 352));
        const go = () => { k += 1; if (k < parts.length) show(); else next(); };
        this.primary2(null, go);
        const z = this.add.rectangle(0, 0, 640, 360, 0, 0).setOrigin(0).setInteractive();
        z.on('pointerdown', go);
        layer.add(z);
        const mine = k;
        this.time.delayedCall(hold, () => { if (k === mine && layer.active && step === 1) go(); });
      };
      show();
    };

    this.cameras.main.fadeIn(450, 0, 0, 0);   // 地图淡入，不再硬切
    map();
    this.events.once('shutdown', stopTicker);
  }
};
