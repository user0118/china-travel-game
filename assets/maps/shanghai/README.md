# 上海地图（B-07）：机场到达厅 + 豫园

两张图，两个分区。整数倍缩放，别拉伸。图里**没有文字**，只有图标，文字由游戏里用 Fusion Pixel 叠加。

## 1. 机场到达厅（640×384，一屏）
- `sh_airport_bg.png` 背景（深度 0）
- `sh_airport_fg.png` 前景，透明，只有柜台前板。**深度要高于玩家和所有 NPC**，这样站在柜台后面的服务台员工腿会被挡住
- `sh_airport_layout.json` 碰撞框（像素矩形）、出生点、出口、NPC 站位
- `sh_airport_collision_check_x2.png` 对照图（红 = 不能走，绿 = 出口，蓝点 = 出生点）

## 2. 豫园（960×576，比一屏大）
- `sh_yuyuan_bg.png` 背景（深度 0），**没有前景层**
- `sh_yuyuan_layout.json` 碰撞格：`grid` 是 18 行 × 30 列的字符，每个字符 = 一格 32 px，`#` 不能走，`.` 可以走；还有出生点、亭门前任务点、羊灯位置
- `sh_yuyuan_collision_check.png` 对照图（红 = 不能走，绿 = 能走）
- **镜头要跟随玩家，并限制在地图范围内**：`this.cameras.main.setBounds(0, 0, 960, 576); this.cameras.main.startFollow(player);`
- 九曲桥为了画面只画了 6 个弯（真实的有"九曲"），是简化。羊年花灯是原创，可当彩蛋也可只当装饰。

## Phaser 3
```js
// preload
this.load.image('sh_airport_bg', 'assets/maps/sh_airport_bg.png');
this.load.image('sh_airport_fg', 'assets/maps/sh_airport_fg.png');
this.load.image('sh_yuyuan_bg', 'assets/maps/sh_yuyuan_bg.png');
// create（机场）
this.add.image(0, 0, 'sh_airport_bg').setOrigin(0).setDepth(0);
// ... 玩家、NPC 放在 depth 1~9（可按 y 排序）
this.add.image(0, 0, 'sh_airport_fg').setOrigin(0).setDepth(10);
```
NPC 的 origin 用 (0.5, 1)，x/y 是脚底位置。

## 说明
- 碰撞只是建议，按走起来的手感调。
- 地面、房子、盆栽、灯笼立柱来自 VectoRaith（调过色）。**公开仓库前不要放原始素材包**，见进度文档的许可说明。
