# 上海补充包 shanghai_v1.1（2026-12-13，B 验收通过）

画布 640×360，只用整数倍放大。**图里没有字**，字按 layout JSON 用 Fusion Pixel 写；y 是大写字母高度的中线，bold = 画两次（第二次 x + 1 px）。这是**补充包**：原来的包照旧用，这包只放新做的和要替换的。

## 一、题目卡 / 揭晓卡（sh-q2 ～ sh-q7）

| 题 | 说法 | 标签 | 结论 |
|---|---|---|---|
| sh-q2 | China is 100% cashless | From your check list | FALSE |
| sh-q3 | Only English name is Chinese New Year | From your check list | FALSE |
| sh-q4 | Everything shuts down for a week | From your check list | FALSE（暂定） |
| sh-q5 | Foreign visitors can pay with Alipay | Mimi's question | TRUE, BUT... |
| sh-q6 | Visa-free entry ends in 2026 | From your check list | FALSE（在 SH-0 边检揭晓） |
| sh-q7 | Tax refund only in Shanghai | Mimi's question | FALSE（在 SH-3 地铁站退税点揭晓） |

**题目卡 / 揭晓卡**（JSON 的 `cards`）
- 题目卡：底图、咩咩、True / False 按钮都用 `beijing_v2` 的 `claim_train`（标签 From your check list）或 `claim_temple_fair`（Mimi's question / Grandma says），只换字。
- 揭晓卡：每题一张新图层（`ui/cards/reveal_*.png`），印章、彩带、勾叉、分隔线、小贴士框、Continue 按钮都画进图里，卡片高度跟着内容变（`card_rect`）。咩咩探头用 `beijing_v2` 的 `mimi_peek/mimi_peekR_*`：body 在卡片下面、hooves 在卡片上面，位置见 JSON。Continue 的小三角用 `continue_arrow` 代码画。
- **文字都是草稿**，等 C 定稿后只改 JSON 里的字。

## 二、服务卡 sh-c1：用手机支付付款（`ui/service_sh_c1.png`）

- 版式跟 `service_bj_c1`、sh-c2 一样（标题两行 + 4 步 + Watch out 两行 + 出处），换了大圆章（手机）和 4 个小图标（下载、护照、银行卡 + 加号、二维码）。
- 四步文字是 A 的实测；标题、Watch out、出处是草稿，等 A 确认。出处那行比北京版低 5 px（B 指定）。

## 三、出示卡「你好」、上海徽章 1/4

都用 `beijing_v2` 的版式，只换字（JSON 的 `phrase_nihao`、`badge_1of4`）。徽章那一排只有上海亮，其他三枚用 `_locked`。

## 四、高铁车厢 v2（`transit/hsr_in_v2/`）

- **替换** `transit_v2` 的 hsr_in（俯视图）。车外那段 hsr_out 不变。
- 画法跟序章新机舱一样：正面透视，玩家坐右边前排靠走道，咩咩坐中间。前排座位的位置跟机舱完全对齐，所以坐姿图和坐标照用。
- **图层**：bg → 玩家整张 → 咩咩整张 → `hsr_in_fg_armrests` → 玩家只画第 0～109 行 → 咩咩只画第 0～95 行。
- **坐姿图**：`sprites/player_sit_neutral/`（435 张）、`sprites/mimi_sit_neutral.png`。这是去掉序章暖色的版本；高铁里 `setTint(0xFFF6EC)`。序章机舱继续用 prologue_v1 那套。潮汕的白天机舱也用这套（不 tint）。
- 高铁没有安全带，不画。
