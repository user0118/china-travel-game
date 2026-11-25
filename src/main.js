// China Travel 春节游戏 · 主程序
// 画布 640×360，地块 32×32，只按整数倍放大（见资料库「美术与技术规范」）

const GAME_W = 640;
const GAME_H = 360;
const TILE = 32;

// ===== B 调好以后，只改这两个数字 =====
const WALK_SPEED = 28;     // 移动速度：每秒多少像素
const WALK_FRAME_MS = 200; // 走路动画：每帧多少毫秒
// =======================================

// 停下时：朝下播放待机动画；其他方向停在「双脚并拢」那一帧
const STAND = { left: 9, right: 13, up: 17 };

class WalkScene extends Phaser.Scene {
  constructor() {
    super('WalkScene');
  }

  preload() {
    // mimi_sheet.png：128×240，每帧 32×48，共 20 帧（B 提供）
    this.load.spritesheet('mimi', 'assets/mimi_sheet.png', { frameWidth: 32, frameHeight: 48 });
  }

  create() {
    this.drawGround();
    this.makeAnims();

    // 主角站在画面中间；原点设在脚底，方便以后和地图对齐
    this.mimi = this.add.sprite(GAME_W / 2, GAME_H / 2 + 24, 'mimi', 0).setOrigin(0.5, 1);
    this.mimi.play('idle');
    this.facing = 'down';

    this.keys = this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D');
  }

  // 临时地面：米白棋盘格，每格 32×32。等 B 的地块素材做好后换成 Tiled 地图
  drawGround() {
    const g = this.add.graphics();
    for (let y = 0; y < GAME_H; y += TILE) {
      for (let x = 0; x < GAME_W; x += TILE) {
        const even = ((x + y) / TILE) % 2 === 0;
        g.fillStyle(even ? 0xe8d8b9 : 0xdccaa6, 1).fillRect(x, y, TILE, TILE);
      }
    }
  }

  makeAnims() {
    const a = this.anims;
    a.create({
      key: 'idle', repeat: -1, frames: [
        { key: 'mimi', frame: 0, duration: 500 },
        { key: 'mimi', frame: 1, duration: 400 },
        { key: 'mimi', frame: 2, duration: 150 }, // 眨眼
        { key: 'mimi', frame: 3, duration: 400 }
      ]
    });
    [['walk-down', 4], ['walk-left', 8], ['walk-right', 12], ['walk-up', 16]].forEach(([key, start]) => {
      a.create({
        key, frameRate: 1000 / WALK_FRAME_MS, repeat: -1,
        frames: a.generateFrameNumbers('mimi', { start, end: start + 3 })
      });
    });
  }

  update(time, delta) {
    const k = this.keys;
    let dx = 0, dy = 0, dir = null;

    // 一次只走一个方向（和 B 的测试页一致）
    if (k.LEFT.isDown || k.A.isDown) { dx = -1; dir = 'left'; }
    else if (k.RIGHT.isDown || k.D.isDown) { dx = 1; dir = 'right'; }
    else if (k.UP.isDown || k.W.isDown) { dy = -1; dir = 'up'; }
    else if (k.DOWN.isDown || k.S.isDown) { dy = 1; dir = 'down'; }

    const m = this.mimi;
    if (dir) {
      this.facing = dir;
      const step = WALK_SPEED * delta / 1000;
      // 不让 Mimi 走出画面
      m.x = Phaser.Math.Clamp(m.x + dx * step, 16, GAME_W - 16);
      m.y = Phaser.Math.Clamp(m.y + dy * step, 48, GAME_H);
      if (m.anims.currentAnim?.key !== 'walk-' + dir) m.play('walk-' + dir);
    } else if (this.facing === 'down') {
      if (m.anims.currentAnim?.key !== 'idle') m.play('idle');
    } else {
      m.anims.stop();
      m.setFrame(STAND[this.facing]);
    }
  }
}

// 按浏览器窗口算出最大的「整数」放大倍数，保证像素边缘锐利
function bestZoom() {
  const z = Math.floor(Math.min(window.innerWidth / GAME_W, window.innerHeight / GAME_H));
  return Math.max(1, z);
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  width: GAME_W,
  height: GAME_H,
  backgroundColor: '#40332E',
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.NONE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    zoom: bestZoom()
  },
  scene: [WalkScene]
});

// 窗口大小变化时，重新计算放大倍数
window.addEventListener('resize', () => game.scale.setZoom(bestZoom()));