# 潮汕地图（B-18）v1：汕头老街 + 民宿室内（年夜饭）

B 验收通过（2026-11-29）。两张图，都是 32 px 一格，整数倍缩放，不要拉伸。图里**没有文字**：春联、横批、招牌、福字都画成洒金红纸，不写字。

## 文件

| 文件 | 说明 |
|---|---|
| `maps/cs_street_bg.png` / `cs_street_fg.png` | ① 汕头老街，**960 × 576**（30 × 18 格），除夕下午 |
| `maps/cs_street_layout.json` | 老街的碰撞格、出生点、触发点、NPC 和路人站位 |
| `maps/cs_home_bg.png` | ② 民宿室内，**640 × 384**（20 × 12 格），除夕夜 |
| `maps/cs_home_table_fg.png` | 年夜饭圆桌 + 前排凳子，**只在年夜饭剧情时显示** |
| `maps/cs_home_layout.json` | 室内的碰撞格、出生点、触发点、老板站位、年夜饭座位 |
| `maps/*_collision_check_x2.png` | 给人看的对照图（红格不能走），不用放进仓库 |
| `preview_*.png` | 放了人物的效果预览，只给人看 |

## ① 汕头老街

- 骑楼老街：楼上是彩色嵌瓷山墙、拱窗、百叶窗、阳台；骑楼下左边是小餐馆，中间是小店，右边是民宿大门（春联、灯笼、两盆年桔）。最下面是停电动车、自行车、工夫茶桌的人行道。
- **白天，人物不加色调。**
- 深度：bg（0）→ 人物（1~9，按 y 排序，origin 0.5,1）→ fg（10）。fg 里是街上方的红灯笼串、门口年桔的上半部分、人行道上的车和盆栽。

| 项目 | 位置（脚底坐标） | 说明 |
|---|---|---|
| 出生点 | (40, 440) | 左边下车 |
| `cs_restaurant_order` | (176, 384)，64 × 32 | 餐馆汤锅前，扫码点餐（界面） |
| `cs_guesthouse_door` | (738, 320)，64 × 32 | 民宿门口：咩咩看到春联 → 抛出烟花爆竹题 → 进门切到 ② |
| 餐馆老板 `npc_cs_restaurant_owner` | (262, 334) | 玻璃柜旁 |
| 网约车司机 `npc_cs_driver` | (72, 430) | 下车的地方 |

`crowd` 列了 8 个路人和小孩的站位（可选），都检查过不会被前景挡住。

## ② 民宿室内

- 门边有鞋柜、落地灯笼、入住柜台；背墙有灯笼、福字、窗外夜景、电视柜、工夫茶桌、年桔、瓷瓶盆栽；中间是铺着地毯的大圆桌，摆满年夜饭；右下角有边柜和年货礼盒。
- **夜晚，所有人物 `setTint(0xFFEEDD)`**（和西安一样）。
- 平常走动：只显示 `cs_home_bg.png`，圆桌整块不能走，桌后 6 把有靠背的椅子空着。

| 项目 | 位置（脚底坐标） | 说明 |
|---|---|---|
| 出生点 | (96, 356) | 门口地垫 |
| 老板 `npc_cs_owner` | (164, 288) | 站在柜台后面（那一格不能走，NPC 不移动） |
| `cs_checkin` | (262, 340)，64 × 32 | 柜台前，办入住 |
| `cs_dinner` | (420, 358)，96 × 24 | 圆桌前，触发年夜饭剧情 |

### 年夜饭剧情

1. 把 6 个人放到 `dinner_seats` 的坐标（从左到右：玩家、阿嬷、老板、老板娘、小女儿、咩咩），都用正面待机帧。
2. 打开 `cs_home_table_fg.png`，深度高于人物。它会挡住腰部以下，配合身后的椅背，看起来就是坐着。
3. 剧情结束后关掉这一层，玩家回到可以走动的状态。

初一拜年（B-27）可以沿用这张图，到时候再出一版白天光线。

## Phaser

```js
this.load.image('cs_street_bg', 'assets/maps/cs_street_bg.png');
this.load.image('cs_street_fg', 'assets/maps/cs_street_fg.png');
this.load.image('cs_home_bg', 'assets/maps/cs_home_bg.png');
this.load.image('cs_home_table_fg', 'assets/maps/cs_home_table_fg.png');

// 老街
this.add.image(0, 0, 'cs_street_bg').setOrigin(0).setDepth(0);
this.add.image(0, 0, 'cs_street_fg').setOrigin(0).setDepth(10);
this.cameras.main.setBounds(0, 0, 960, 576);

// 民宿室内
this.add.image(0, 0, 'cs_home_bg').setOrigin(0).setDepth(0);
const tableFg = this.add.image(0, 0, 'cs_home_table_fg').setOrigin(0).setDepth(10).setVisible(false);
// 年夜饭剧情开始：tableFg.setVisible(true)；人物全部 setTint(0xFFEEDD)
this.cameras.main.setBounds(0, 0, 640, 384);
```

## 素材来源

全部自己画，没有用 VectoRaith。参考图由 Gemini 生成，只用来参考布局和气氛，没有直接放进游戏。嵌瓷、彩绘板、灯笼、金色等用了项目色板以外的颜色。
