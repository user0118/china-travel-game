# 成都 NPC + 成都徽章（B-29）

B 验收通过（2026-12-03）。总览图：`preview_b29.png`。12/2 方案把西安换成了成都，本包取代西安 NPC（`npc_xa_*`）和西安徽章（`badge_xian` / `badge_mini_xian`）。

## NPC

规格和其他 NPC 一样：每张 **128 × 48**，横排 4 帧，每帧 32 × 48（站立 → 下沉 1 px → 站立 → 第 4 帧），frameRate 3，repeat -1，脚底在第 45 行，origin (0.5, 1)。放在 `assets/npc/`。

| 文件 | 角色 | 来源 | 建议位置（成都地图 B-28 画好后再定坐标） |
|---|---|---|---|
| npc_cd_bianlian_performer.png | 川剧变脸演员（红金戏服、披风、头冠，胸前捧折扇）| 新画 | 庙会戏台 |
| npc_cd_sanguo_performer.png | 三国扮演者（纶巾、雾蓝长袍、白羽扇）| 新画 | 武侯祠门口 / 红墙下 |
| npc_cd_waiter.png | 餐馆服务员（暗红立领衫、黑围裙，提水壶、端纸杯）| 新画 | 年夜饭预订题；「递热水」彩蛋 |
| npc_cd_fair_staff.png | 庙会工作人员（红上衣、金色工牌，举手指路）| 西安城墙工作人员改工牌颜色 | 庙会入口，可当问路 NPC |
| npc_cd_snack_vendor.png | 川味小吃摊主（白围裙，捧一钵钵钵鸡）| 西安小吃摊主换道具 | 小吃摊旁 |
| npc_cd_lantern_vendor.png | 熊猫灯摊主（针织帽、墨绿毛衣，提熊猫灯）| 西安花灯摊主换灯、换毛衣颜色 | 花灯摊旁 |
| npc_cd_hanfu_girl.png | 汉服女游客（粉白汉服，提熊猫灯）| 西安版换灯 | 灯会里 |
| npc_cd_hanfu_boy.png | 汉服男游客（青绿圆领袍，举手机拍照）| 西安版原样沿用，只改文件名 | 灯会里 |

- **变脸演员的第 4 帧是「变脸」，不是眨眼**：脸谱从红色变成青绿色。按 frameRate 3 播放，大约每 1.3 秒变一次，不用写额外的代码。
- 两个表演者都是通用角色，不对应任何真实的演员或历史人物扮演者。
- 大人路人（`cabin_pack`）和 4 个小孩（`npc_kid_*.png`）照北京的做法继续用。
- `npc_xa_driver.png`（网约车司机）和 `npc_xa_metro_staff.png`（地铁站务员）成都章用不到，留着备用。

### 夜间色调

成都地图和西安一样是夜景，请给成都地图里**所有角色**统一加上很淡的暖色：

```js
sprite.setTint(0xFFEEDD);
```

### Phaser

```js
['bianlian_performer','sanguo_performer','waiter','fair_staff','snack_vendor','lantern_vendor','hanfu_girl','hanfu_boy'].forEach(n =>
  this.load.spritesheet(`npc_cd_${n}`, `assets/npc/npc_cd_${n}.png`, { frameWidth: 32, frameHeight: 48 }));
```

## 成都徽章（替换西安徽章）

| 文件 | 说明 |
|---|---|
| `badge_chengdu.png` | 32 × 32，熊猫头，赤陶底 #B96C4D，外圈和其他三枚相同 |
| `badge_mini_chengdu.png` | 5 × 5，迷你版，中心色仍是赤陶（和西安版同色，只改了文件名） |
| `mimi_portrait_badges.json` | 把 `xian` 改成 `chengdu`，坐标不变：成都迷你徽章 (14, 42) |

- 请删掉 `assets/ui/` 里的 `badge_xian.png`、`badge_mini_xian.png`，用本包的 json 覆盖旧的 json。
- 代码里的城市列表改为 `['shanghai', 'beijing', 'chengdu', 'chaoshan']`：

```js
const MINI = { shanghai: [14, 36], beijing: [29, 36], chengdu: [14, 42], chaoshan: [29, 42] };
```

## 素材来源

变脸演员、三国扮演者、餐馆服务员的参考图由 Gemini 生成，只用来参考服装和道具，像素图用代码逐像素重画，脸和身体沿用项目自己的 NPC 模板。其余 5 个 NPC 和徽章都在项目已有素材上修改。没有用 VectoRaith。
