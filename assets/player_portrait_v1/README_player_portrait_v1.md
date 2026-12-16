# player_portrait_v1：玩家对话头像（2026-12-16）

新包，每一章都用，所以单独一个包，不放进城市包。

## 用途
玩家自己说话时，对话框左边也放头像，跟 NPC 一样（之前玩家说话没有头像）。

## 内容
| 路径 | 说明 |
|---|---|
| `portraits/` | 435 张 `portrait_player_{发型}_{发色}_{肤色}_{外套}.png`，命名跟 player_pack、`player_sit_neutral` 一一对应（头巾的发色写 `none`） |
| `preview/PP_dialog_you_x2.png` | 机舱里玩家说话的效果 |
| `preview/PP_wide_hair_check_x2.png` | 卷发、脏辫没有被切到 |
| `preview/PP_vs_npc_x3.png` | 玩家头像和 NPC 头像并排 |
| `player_portrait_v1_layout.json` | 尺寸、放法、名牌规则 |

## 规则
- **尺寸** 82×104，1 倍，不缩放。比 NPC 头像（77 宽）宽 5px，因为卷发、脏辫比较宽。放在跟 NPC 头像同一个位置，**按底边中点对齐**。
- **来源** 由 `shanghai_v1.2/sprites/player_sit_neutral/` 截第 0～103 行，以头为中心；不加 tint。
- **表情** 只有一种，不分笑、大笑、惊讶（B 定）。
- **画风** 比 NPC 头像粗一些，B 定：接受。
- **名牌** 用跟 NPC 一样的 `name_plate_9slice`，文字代码画：
  - 玩家在上海海关填入境卡之前：写 `You`
  - 填了之后：写入境卡上填的名字
- 玩家换装后，头像按同样的四个参数换文件即可。
