// 第一个场景：用来确认 Phaser 能正常运行
class HelloScene extends Phaser.Scene {
  constructor() {
    super('HelloScene');
  }

  create() {
    // 画一个红色方块，代表以后的主角
    this.player = this.add.rectangle(240, 135, 16, 16, 0xB23A2E);

    // 显示一行文字
    this.add.text(240, 60, 'China Travel', {
      fontFamily: 'monospace',
      fontSize: '20px',
      color: '#F5E6C8'
    }).setOrigin(0.5);

    this.add.text(240, 220, '用方向键移动红色方块', {
      fontSize: '12px',
      color: '#F5E6C8'
    }).setOrigin(0.5);

    // 读取键盘方向键
    this.cursors = this.input.keyboard.createCursorKeys();
  }

  update() {
    // 每一帧检查方向键，按下就移动 2 个像素
    const speed = 2;
    if (this.cursors.left.isDown)  this.player.x -= speed;
    if (this.cursors.right.isDown) this.player.x += speed;
    if (this.cursors.up.isDown)    this.player.y -= speed;
    if (this.cursors.down.isDown)  this.player.y += speed;
  }
}

// 游戏总设置
const config = {
  type: Phaser.AUTO,
  width: 480,           // 游戏画面宽（像素），等和 B 定好分辨率再改
  height: 270,          // 游戏画面高，480×270 是 16:9
  backgroundColor: '#2E4A3F',
  pixelArt: true,       // 像素风必须开：放大时不会变模糊
  scale: {
    mode: Phaser.Scale.FIT,               // 自动缩放适应屏幕
    autoCenter: Phaser.Scale.CENTER_BOTH  // 居中
  },
  scene: [HelloScene]
};

new Phaser.Game(config);