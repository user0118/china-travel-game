# 潮汕 NPC 与年夜饭人物（B-17）+ 北京小孩圆脸版

B 验收通过（2026-11-28）。总览图：`preview_cs_npcs_and_kids.png`（每个人 4 帧）。

规格和其他 NPC 一样：每张 **128 × 48**，横排 4 帧，每帧 32 × 48（站立 → 下沉 1 px → 站立 → 眨眼），frameRate 3，repeat -1，脚底在第 45 行，origin (0.5, 1)。放在 `assets/npc/`。

## 潮汕 6 个 NPC

| 文件 | 角色 | 出场 |
|---|---|---|
| npc_cs_owner.png | 民宿老板：侧分短发、两鬓花白，酒红毛背心配浅蓝衬衫，端一杯工夫茶 | 办入住；年夜饭上说“我们这个区不能放鞭炮”；初一被拜年 |
| npc_cs_owner_wife.png | 老板娘：棕色头发、低马尾（红发圈），红开衫配芥末黄围裙，端一盘红桃粿 | 年夜饭端菜；教“新年好”；初一被拜年 |
| npc_cs_daughter.png | 小女儿（约 9 岁）：两个红发圈小辫子，红棉袄、金色盘扣，捧两个大橘子（潮汕拜年送“大吉”） | 年夜饭上教玩家说“新年好”；初一拜年 |
| npc_cs_grandma.png | 阿嬷：白色卷发短发，墨绿开衫配花衬衫，捧一个红包 | 年夜饭；初一拜年 |
| npc_cs_restaurant_owner.png | 餐馆老板：黑色寸头，白 T 恤配藏青红边围裙，捧一碗牛肉丸汤 | 中午扫码点餐的小店门口（点餐本身是界面） |
| npc_cs_driver.png | 网约车司机：黑色高马尾（红发圈），卡其薄外套、牛仔裤，举着开导航的手机 | 到达潮汕后坐车进汕头市区（如果做成可对话的 NPC） |

- 潮汕春节天气暖，6 个人都穿薄外套、开衫，不穿羽绒服，和北京、西安区分开。
- 潮汕网约车司机和西安的 `npc_xa_driver`（男，灰紫冲锋衣）是两个不同的人，不要混用。
- 小女儿比大人矮约 5 px（头顶在第 9 行），站位还是用脚底坐标，不用另外调整。

### 年夜饭场景

NPC 只有正面站姿，没有坐姿。年夜饭用和机舱一样的做法：**餐桌画在前景层（fg）**，挡住人物下半身，看起来就是围坐在桌边。老板一家四口、玩家、咩咩都放在桌后。餐桌由潮汕地图（B-18）一起画。

## 北京小孩圆脸版（覆盖旧文件）

`npc_kid_pinwheel.png`、`npc_kid_tanghulu.png`、`npc_kid_tigerhat.png`、`npc_kid_lantern.png`：**文件名不变，直接覆盖 `assets/npc/` 里的旧版。**

- 头部改成和大人 NPC 一样的圆脸，身体保持小孩的高度，原来的设计都保留：风车会转、灯笼会晃、糖葫芦、虎头帽（重画成贴合头形，正面有“王”字）。
- 新版小孩比旧版高一些（头顶约在第 2–9 行），脚底基线不变。西安地图 `crowd` 里的 4 个小孩站位已经重新检查过，不会被前景挡住。

## 其他改动

所有用路人模板头部的人物，这次都去掉了耳朵和脸颊之间的深色分隔线、脸侧加粗的轮廓，以及下巴两侧的阴影，脸边更干净。

## Phaser

```js
['owner','owner_wife','daughter','grandma','restaurant_owner','driver'].forEach(n =>
  this.load.spritesheet(`npc_cs_${n}`, `assets/npc/npc_cs_${n}.png`, { frameWidth: 32, frameHeight: 48 }));
['pinwheel','tanghulu','tigerhat','lantern'].forEach(n =>
  this.load.spritesheet(`npc_kid_${n}`, `assets/npc/npc_kid_${n}.png`, { frameWidth: 32, frameHeight: 48 }));
```

## 素材来源

全部自己画，没有用 VectoRaith。脸部沿用 `cabin_pack` 路人的头部模板；阿嬷的卷发纹路借自卷发路人 p03。原型图由 Gemini 生成，只用来参考，没有直接放进游戏。
