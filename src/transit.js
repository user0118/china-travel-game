// 《年好！》· 城市之间的交通过场（B 的 transit_v2，README_transit.md）
//
// 对话里写 { "transit": { "from": "beijing", "to": "chengdu", "by": "hsr_pm", "card": "city_card_chengdu" } }
//   1. 中国地图：路线从 A 城画到 B 城（高铁红色、飞机蓝色虚线），小火车 / 小飞机沿路线走；
//      到了就在城市圆点上方弹出城市数据卡（card 是 ui 里的界面名，没有就不弹）。点一下或按空格继续
//   2. 交通过场：hsr_am / hsr_pm = 高铁车外 → 车厢内（玩家和咩咩坐着）；plane = 飞机在云海上
//   3. 淡出，接着往下走对话
// 地图依据自然资源部标准地图 GS(2016)2923 号，左下角必须写审图号（城市卡的字里已经有，没有卡时这里补上）。

const T = 'assets/transit_v2/';
const LAYERS = {
  hsr: [['hsr_sky', 0], ['hsr_far', 0.3], ['hsr_mid', 1], ['hsr_viaduct', 2], ['hsr_train', 0], ['hsr_near', 3.2]],
  plane: [['plane_sky', 0], ['plane_wisps', -0.2], ['plane_land', -0.5], ['plane_cloudsea', -1.2], ['plane', 0], ['plane_front', -2.8]]
};

export function loadTransit(scene) {
  const img = (k, f) => { if (!scene.textures.exists(k)) scene.load.image(k, T + f); };
  img('tr_map', 'map/china_map.png');
  img('tr_train', 'map/icon_train.png');
  img('tr_plane', 'map/icon_plane.png');
  if (!scene.textures.exists('tr_marker')) scene.load.spritesheet('tr_marker', T + 'map/city_marker_sheet.png', { frameWidth: 13, frameHeight: 13 });
  scene.load.json('tr_mapjson', T + 'map/china_map.json');
  ['', '_pm'].forEach(pm => LAYERS.hsr.forEach(([k]) => img(k + pm, `hsr_out/${k}${pm}.png`)));
  LAYERS.plane.forEach(([k]) => img(k, `plane/${k}.png`));
  img('hsr_in_outside', 'hsr_in/hsr_in_outside.png');
  img('hsr_in_outside_pm', 'hsr_in/hsr_in_outside_pm.png');
  ['am', 'pm'].forEach(t => { img(`hsr_in_bg_${t}`, `hsr_in/hsr_in_bg_${t}.png`); img(`hsr_in_fg_${t}`, `hsr_in/hsr_in_fg_${t}.png`); });
  if (!scene.textures.exists('tr_pin')) scene.load.image('tr_pin', 'assets/ui/cards/pin_pointer.png');
}

const SEATS = { am: { player: [194, 198], mimi: [232, 198] }, pm: { player: [414, 262], mimi: [376, 262] } };
const ORDER = ['shanghai', 'beijing', 'chengdu', 'chaoshan'];

export const TransitMixin = {
  showTransit(s) {
    const cfg = s.transit;
    this.clearUI();
    this.mode = 'screen';
    if (this.hud) this.hud.setVisible(false);
    const layer = this.add.container(0, 0);
    this.ui.add(layer);
    let step = 0;
    let ticker = null;
    const stopTicker = () => { if (ticker) { ticker.remove(); ticker = null; } };
    const next = () => {
      stopTicker();
      layer.removeAll(true);
      step += 1;
      if (step === 1) return travel();
      this.cameras.main.fadeOut(250, 0, 0, 0);
      this.time.delayedCall(260, () => {
        layer.destroy();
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
            (card.text || []).forEach(t => this.t2(t).forEach(o => box.add(o)));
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
    const travel = () => {
      const plane = cfg.by === 'plane';
      const pm = cfg.by === 'hsr_pm' ? '_pm' : '';
      const parts = plane ? [['plane', '']] : [['hsr', pm], ['inside', pm]];
      let k = 0;
      const show = () => {
        stopTicker();
        layer.removeAll(true);
        const [kind, suf] = parts[k];
        const tiles = [];
        if (kind === 'inside') {
          const t = suf ? 'pm' : 'am';
          const out = this.add.tileSprite(0, -12, 640, 384, 'hsr_in_outside' + suf).setOrigin(0);
          layer.add(out);
          tiles.push([out, 'y', 1.5]);
          layer.add(this.add.image(0, -12, `hsr_in_bg_${t}`).setOrigin(0));
          const seat = SEATS[t];
          const sit = (key, frame, [x, y]) => layer.add(this.add.sprite(x, y - 12, key, frame).setOrigin(0).setCrop(0, 0, 32, 34));
          if (this.textures.exists('player')) sit('player', 1, seat.player);
          sit('mimi', 0, seat.mimi);
          layer.add(this.add.image(0, -12, `hsr_in_fg_${t}`).setOrigin(0));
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
          delay: 16, loop: true, callback: () => tiles.forEach(([ts, ax, v]) => {
            if (ax === 'x') ts.tilePositionX -= v; else ts.tilePositionY += v;
          })
        });
        layer.add(this.continueHint(624, 352));
        const go = () => { k += 1; if (k < parts.length) show(); else next(); };
        this.primary2(null, go);
        const z = this.add.rectangle(0, 0, 640, 360, 0, 0).setOrigin(0).setInteractive();
        z.on('pointerdown', go);
        layer.add(z);
        this.time.delayedCall(2600, () => { if (parts[k] && parts[k][0] === kind && layer.active && step === 1) go(); });
      };
      show();
    };

    map();
    this.events.once('shutdown', stopTicker);
  }
};
