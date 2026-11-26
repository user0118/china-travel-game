# 上海 · 机场到达厅（B-07 第一块）

画布 640×384（20×12 格，每格 32 px）。整数倍缩放，别拉伸。

## 文件
- `sh_airport_bg.png` 背景（深度 0）
- `sh_airport_fg.png` 前景，透明，只有柜台前板。**深度必须高于玩家和所有 NPC**，这样站在柜台后面的服务台员工腿会被挡住
- `sh_airport_layout.json` 建议的碰撞框、出生点、出口、NPC 站位（像素坐标，原点左上角）
- `sh_airport_collision_check_x2.png` 把上面的框画在图上给你对照（红 = 不能走，绿 = 出口，蓝点 = 出生点）

## Phaser 3
```js
// preload
this.load.image('sh_airport_bg', 'assets/maps/sh_airport_bg.png');
this.load.image('sh_airport_fg', 'assets/maps/sh_airport_fg.png');
// create
this.add.image(0, 0, 'sh_airport_bg').setOrigin(0).setDepth(0);
// ... 玩家、NPC 放在 depth 1~9（可按 y 排序）
this.add.image(0, 0, 'sh_airport_fg').setOrigin(0).setDepth(10);
```
NPC 的 origin 用 (0.5, 1)，x/y 就是 layout.json 里 npcs 的数字（脚底位置）。

## 说明
- 图里没有任何文字，只有图标。中文 / 英文标签由游戏里用 Fusion Pixel 字体叠上去。
- 碰撞框只是建议，按走起来的手感调。
- 地面和盆栽、立牌来自 VectoRaith（调过色），**公开仓库前不要放原始素材包**，见进度文档的许可说明。
