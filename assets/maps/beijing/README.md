# 北京地图（B-10）：胡同年货街 + 庙会门口

B 验收通过（2026-11-28）。

一张图，**960 × 576**（30 × 18 格），比一屏大。整数倍缩放，不要拉伸。图里**没有文字**，需要的标签请用 Fusion Pixel 字体在游戏里叠上去。

## 文件

- `bj_street_bg.png`：背景，深度 0。
- `bj_street_fg.png`：前景，透明图，只有街上空的两串灯笼。**深度要高于玩家和所有 NPC**，这样玩家走过时灯笼在头上。
- `bj_street_layout.json`：碰撞格（18 行 × 30 列，`#` 不能走，`.` 可以走）、出生点、剧情触发点、NPC 站位。
- `bj_street_collision_check.png`：对照图（红色不能走、绿色能走），给人看的，不用放进仓库。

## 关键位置（脚底坐标）

| 项目 | 位置 | 说明 |
|---|---|---|
| 出生点 | (40, 282) | 左边胡同口 |
| 庙会剧情触发点 | (800, 282) | 牌楼路障前。走到这里触发“庙会还没开”：咩咩说明庙会初一才开，开幕前可能闭园布展 |
| 春联摊主 | (400, 254) | 2 号摊右边，origin (0.5, 1)，买春联的任务在这里 |

摊位从左到右：上排 1 灯笼、2 春联、3 糖葫芦和干果；下排 4 福字和红包、5 年货零食。牌楼、工人、灯笼箱都画在背景里，不是 NPC。

## 请 A 加路人

用 `cabin_pack` 里的 12 个通用路人，在街上放 4–6 个，播放待机动画。建议放在摊位前面和牌楼路障外面，像在看庙会布展。站在碰撞格 `.` 的格子上即可，不要挡住出生点到触发点的路。

## Phaser

```js
this.load.image('bj_street_bg', 'assets/maps/bj_street_bg.png');
this.load.image('bj_street_fg', 'assets/maps/bj_street_fg.png');
this.add.image(0, 0, 'bj_street_bg').setOrigin(0).setDepth(0);
// 玩家、咩咩、NPC、路人放在 depth 1~9，按 y 排序
this.add.image(0, 0, 'bj_street_fg').setOrigin(0).setDepth(10);
this.cameras.main.setBounds(0, 0, 960, 576);
this.cameras.main.startFollow(player);
```

## 素材来源

- 地砖、胡同房子、年货铺、灯笼柱来自 VectoRaith：房子的墙改成灰砖、门和柱改成红色，地砖调成暖灰，灯笼柱调暗。**公开仓库前不要放原始素材包。**
- 牌楼、红墙、脚手架、工人、摊位、灯笼、推车、树、灯笼箱、积雪都是自己画的。
