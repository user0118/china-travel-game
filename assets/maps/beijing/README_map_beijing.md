# 北京地图（B-10）v2：胡同年货街 + 庙会门口

B 验收通过（2026-11-28）。取代 v1（`map_beijing_v1.zip` 作废）。

一张图，**960 × 576**（30 × 18 格），比一屏大。整数倍缩放，不要拉伸。图里**没有文字**，警示牌只有“!”符号。

## 文件

- `bj_street_bg.png`：背景，深度 0。
- `bj_street_fg.png`：前景，透明图，只有街上空的彩旗串。**深度要高于玩家和所有 NPC。**
- `bj_street_layout.json`：碰撞格（18 行 × 30 列，`#` 不能走，`.` 可以走）、出生点、触发点、NPC 站位、摊位名单。
- `bj_street_collision_check.png`：对照图（红色不能走、绿色能走），给人看的，不用放进仓库。
- `npc/npc_kid_*.png`：4 个小孩 NPC（见下方）。

## 关键位置（脚底坐标）

| 项目 | 位置 | 说明 |
|---|---|---|
| 出生点 | (24, 370) | 左边街口 |
| 庙会剧情触发点 | (816, 440) | 牌楼施工围挡前的广场。触发“庙会还没开”：咩咩说明庙会初一才开，开幕前可能闭园布展 |
| 春联摊主 | (64, 366) | 1 号春联福字摊前的街上，站在彩旗下方（不会被前景彩旗挡住），origin (0.5, 1)，买春联任务在这里 |

牌楼正面和左侧都有施工围挡，玩家进不去牌楼后面。

## 摊位

- 上排（左 → 右）：1 春联福字、2 宫灯、3 风车墙、4 兔儿爷
- 下排（左 → 右）：5 京剧脸谱、6 糖葫芦、7 干果年货、8 窗花年画

牌楼、围挡、折梯、灯笼箱、三轮车、大白菜、自行车、灯笼杆都画在背景里，不是 NPC。

## 路人和小孩（请 A 放进游戏）

- 大人路人：用 `cabin_pack` 里的 12 个通用路人，放 6 个左右。
- 小孩：本包 `npc/` 里的 4 个，都放进去。

| 文件 | 小孩 | 动画 |
|---|---|---|
| npc_kid_pinwheel.png | 举风车的女孩（红棉袄、两个小发髻） | 风车会转 |
| npc_kid_tanghulu.png | 拿糖葫芦的男孩（蓝外套） | 待机 |
| npc_kid_tigerhat.png | 戴虎头帽的小孩（金黄棉袄） | 待机 |
| npc_kid_lantern.png | 提红灯笼的小孩（灰紫外套） | 灯笼轻晃 |

- 规格和其他 NPC 一样：每张 128 × 48，横排 4 帧（站立 → 下沉 1 px → 站立 → 眨眼），frameRate 3，repeat -1，脚底在第 45 行。
- 小孩可以在北京、西安、潮汕的街上通用。
- 站在碰撞格 `.` 的格子上即可，不要挡住出生点到触发点的路。

## Phaser

```js
this.load.image('bj_street_bg', 'assets/maps/bj_street_bg.png');
this.load.image('bj_street_fg', 'assets/maps/bj_street_fg.png');
this.load.spritesheet('npc_kid_pinwheel', 'assets/npc/npc_kid_pinwheel.png', { frameWidth: 32, frameHeight: 48 });
// 其他三个小孩同样加载

this.add.image(0, 0, 'bj_street_bg').setOrigin(0).setDepth(0);
// 玩家、咩咩、NPC、路人、小孩放在 depth 1~9，按 y 排序，origin (0.5, 1)
this.add.image(0, 0, 'bj_street_fg').setOrigin(0).setDepth(10);
this.cameras.main.setBounds(0, 0, 960, 576);
this.cameras.main.startFollow(player);
```

## 素材来源

这一版全部自己画，没有用 VectoRaith。牌楼的蓝绿彩绘、三轮车的灰篷、大白菜的绿色用了项目色板以外的颜色。
