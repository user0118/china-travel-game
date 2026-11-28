# 西安地图（B-13）v1：城墙元宵灯会

B 验收通过（2026-11-28）。

一张图，**960 × 576**（30 × 18 格），比一屏大。整数倍缩放，不要拉伸。图里**没有文字**。夜景：所有人物（玩家、咩咩、NPC、路人）都要 `setTint(0xFFEEDD)`。

## 文件

- `maps/xa_wall_bg.png`：背景，深度 0。
- `maps/xa_wall_fg.png`：前景，透明图，深度要**高于玩家和所有 NPC**。里面放的是灯笼隧道的上半部分、咩咩灯上半身、宫灯灯头、亭子屋顶、各个推车和摊位的上部。人物走到这些东西后面时会被挡住。
- `maps/xa_wall_layout.json`：碰撞格（18 行 × 30 列，`#` 不能走，`.` 可以走）、出生点、打卡触发点、NPC 站位、路人站位。
- `maps/xa_wall_collision_check_x2.png`：给人看的对照图（红格不能走），不用放进仓库。
- `preview_xa_wall_mock.png`：放了人物的效果预览，只给人看。
- `npc/`：本次新增的 3 个人物（见下方）。

## 关键位置（脚底坐标）

| 项目 | 位置 | 说明 |
|---|---|---|
| 出生点 | (480, 556) | 最下面街上，红地毯上 |
| 打卡触发点 `xa_wall_checkin` | (480, 276)，64 × 32 | 城门洞前。城门本身不能进 |
| 城墙工作人员 | (416, 284) | 站在城门左边，发西安徽章 |
| 唐装表演者 | (458, 414) | 灯笼隧道里，玩家从右边经过 |
| 灯笼摊主 | (262, 516) | 左下角大灯笼车旁 |
| 小吃摊主 | (866, 540) | 右下角小吃车旁 |
| 糖葫芦大叔（新） | (566, 530) | 糖葫芦车左边 |
| 福字摊阿姨（新） | (704, 360) | 城墙右边福字摊前 |
| 汉服女孩 / 男孩 | (378, 522) / (408, 524) | 地毯左边街上 |

玩家从出生点沿红地毯往上走，穿过灯笼隧道（6 道灯拱，只有中间能走），到城门口打卡。

## 场景内容

都画在背景里，不是 NPC：
- 城楼、城墙、垛口上整排灯笼。
- 左边：咩咩大灯、荷花灯和两盏石灯笼，以及亭子、兔子灯车、左下角的大灯笼车（车前铺着红布，摆着荷花灯）。
- 中间：灯笼隧道和红地毯。
- 右边：三盏宫灯、挂幡、福字摊、灯谜架、金色唐风楼阁。
- 街上：糖葫芦车、小吃车、小灯笼桩。

## 新人物（`npc/`）

规格和其他 NPC 一样：每张 128 × 48，横排 4 帧（站立 → 下沉 1 px → 站立 → 眨眼），frameRate 3，repeat -1，脚底在第 45 行，origin (0.5, 1)。

| 文件 | 人物 |
|---|---|
| npc_xa_tanghulu_vendor.png | 糖葫芦大叔：红毛线帽、蓝棉袄，右手举一串糖葫芦 |
| npc_xa_fu_vendor.png | 福字摊阿姨：深棕卷发、粉棉袄，双手捧“福”字 |
| npc_xa_passerby_scarf.png | 戴蓝绿头巾的路人（深蓝外套），西安、潮汕街上都能用 |

## 路人（`crowd` 列表，可选）

`layout.json` 里的 `crowd` 列了 17 个路人站位。用的是现有素材：`cabin_pack` 的通用路人 `npc_passerby_p01–p12`、北京包的 4 个小孩 `npc_kid_*`，加上本包的头巾路人。都已检查过不会被前景挡住。不想要可以整组删掉，或者只放一部分。

## Phaser

```js
this.load.image('xa_wall_bg', 'assets/maps/xa_wall_bg.png');
this.load.image('xa_wall_fg', 'assets/maps/xa_wall_fg.png');
this.load.spritesheet('npc_xa_tanghulu_vendor', 'assets/npc/npc_xa_tanghulu_vendor.png', { frameWidth: 32, frameHeight: 48 });
// 其他 NPC 同样加载

this.add.image(0, 0, 'xa_wall_bg').setOrigin(0).setDepth(0);
// 玩家、咩咩、NPC、路人放在 depth 1~9，按 y 排序，origin (0.5, 1)，全部 setTint(0xFFEEDD)
this.add.image(0, 0, 'xa_wall_fg').setOrigin(0).setDepth(10);
this.cameras.main.setBounds(0, 0, 960, 576);
this.cameras.main.startFollow(player);
```

## 素材来源

地图全部自己画，没有用 VectoRaith。三个新人物的头部改自 `cabin_pack` 路人。金色楼阁、灯笼隧道的金橙色用了项目色板以外的颜色。
