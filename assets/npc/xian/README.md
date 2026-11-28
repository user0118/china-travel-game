# 西安 NPC（B-12 西安部分）

B 验收通过（2026-11-28）。总览图：`preview_xa_npcs.png`。

6 个新 NPC，规格和其他 NPC 一样：每张 **128 × 48**，横排 4 帧，每帧 32 × 48（站立 → 下沉 1 px → 站立 → 眨眼），frameRate 3，repeat -1，脚底在第 45 行，origin (0.5, 1)。放在 `assets/npc/`。

| 文件 | 角色 | 建议位置 |
|---|---|---|
| npc_xa_tang_performer.png | 唐装仕女（红黄唐装、金步摇、团扇） | 大唐不夜城那一角 |
| npc_xa_hanfu_girl.png | 汉服女游客（粉白汉服、提兔子灯） | 城墙下、灯会里 |
| npc_xa_hanfu_boy.png | 汉服男游客（青绿圆领袍、举手机拍照） | 城墙下、灯会里 |
| npc_xa_lantern_vendor.png | 花灯摊主（针织帽、提兔子灯） | 站在地图里的花灯推车旁 |
| npc_xa_wall_staff.png | 城墙景区工作人员（红马甲、工牌、举手指路） | 城墙入口，可当问路 NPC |
| npc_xa_snack_vendor.png | 小吃摊主（白围裙、捧着肉夹馍） | 站在地图里的小吃推车旁 |

- 花灯推车、小吃推车会画进西安地图的背景（B-13），不在 NPC 图里。
- 之前做好的 `npc_xa_driver.png`（网约车司机）照常使用；`npc_xa_metro_staff.png`（地铁站务员）留着备用，按分工表目前不用。
- 大人路人（`cabin_pack`）和 4 个小孩（`npc_kid_*.png`）可以照北京的做法继续用。
- 唐装仕女是通用角色，不对应任何真实的表演者。

## 夜间色调

西安是夜景，请给西安地图里**所有角色**（玩家、咩咩、NPC、路人、小孩）统一加上很淡的暖色：

```js
sprite.setTint(0xFFEEDD);
```

不要用更橙的色调（例如 `0xFFC799`），角色会偏橙、很突兀。等西安地图画好，会放进真的地图里再确认一次。

## Phaser

```js
['tang_performer','hanfu_girl','hanfu_boy','lantern_vendor','wall_staff','snack_vendor'].forEach(n =>
  this.load.spritesheet(`npc_xa_${n}`, `assets/npc/npc_xa_${n}.png`, { frameWidth: 32, frameHeight: 48 }));
```
