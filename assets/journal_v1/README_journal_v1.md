# 旅行手册包 journal_v1（2026-12-12，B 验收通过）

**画面规格**
- 画布 640×360，只用整数倍放大。
- 图里没有字，字由代码按 `journal_v1_layout.json` 用 Fusion Pixel 写。
- 预览图放在 `preview/`。

**版式来源**：照 B 用 ChatGPT 出的参考图，1:1 还原。B 定了两处改动：
- 徽章用我们自己的四枚（beijing_v2 `badges/`），不用参考图里的真实地标。
- 咩咩用现成的探头咩咩 `mimi_peekR_wink`。

## 一、手册怎么打开

- 服务卡上按「Save to handbook」，会把这张卡存进 Tips 页。
- HUD 上要放一个打开手册的小图标，B 之后补。在那之前，A 可以先用按键 J 打开。
- 打开时，场景压暗：颜色 `#180E0A`，透明度 0.45。

## 二、文件

| 文件 | 用在哪里 |
|---|---|
| `ui/journal_badges_page.png` | Badges 页的底图：卡片、标题牌、四个米色分页、徽章区、分隔线、三行（图标已经画进去）、Close 按钮 |
| `ui/journal_list_page.png` | Tips / Phrases / Fact-check 三页共用的底图：内容区是空的 |
| `ui/layers/tab_selected_0–3.png` | 选中的红色分页，盖在对应分页的位置上 |
| `ui/layers/row_frame.png` | 列表的一行（365×34） |
| `ui/layers/icon_tips / icon_phrases / icon_fact.png` | 列表行左边的图标：灯笼、福字、卷轴 |
| `ui/layers/arrow_prev / arrow_next.png` | 翻页箭头 |
| `patch_1212/` | 今天其他地方的小改动，见第五节 |

## 三、画法

**叠图层的顺序（从下到上）**
1. 压暗的场景
2. 咩咩身体 `mimi_peekR_wink_body`
3. 底图（Badges 页或列表页）
4. 选中的红色分页
5. 徽章或行框、图标、箭头
6. 咩咩蹄子 `mimi_peekR_wink_hooves`（跟身体同一坐标）
7. 所有文字

**分页**
- 字是 12 px，不加粗。没选中的用深棕 `#4A2414`，选中的用米白 `#FCEBC8`。

**Badges 页**
- **徽章**：32×32，放大 2 倍（NEAREST），中心点照 JSON。没拿到的城市用 `_locked` 那张。
- **「2 / 4」**：16 px 粗体。
- **下面三行**是三个分页的「最新一条」，字置中，12 px：
  - 灯笼行：最新存的服务卡
  - 福字行：最新学的一句中文
  - 卷轴行：最新核查的说法和结论
  - 还没有内容的行，写「—」。

**列表页**
- 从 y = 96 开始往下排，每行间隔 33 px。
- **有几条就画几行，空的不画。** 超过 5 条才出现翻页：◀ 1 / 2 ▶。
- **Tips 和 Phrases**：字在浅色长框里左右置中。
- **Fact-check**：说法靠左（x 180），结论靠右（x 466）。结论按颜色区分：
  - FALSE：`#A0461F`
  - TRUE, BUT：`#8A5A12`
  - TRUE：`#3A5E38`
- **点一行之后打开的卡**：
  - Tips：那张服务卡
  - Phrases：出示卡
  - Fact-check：那张揭晓卡

  都用现成的卡片。

**存档**
- 手册内容只存在浏览器里（localStorage），读写要包 try/catch。

## 四、要等的

- HUD 上的手册小图标（B）。
- 列表里的字是占位。游戏里换成玩家真的存过、学过、核查过的内容。

## 五、`patch_1212/`：今天其他地方的改动（12/12 B 确认）

| 文件 | 改什么 |
|---|---|
| `reveal_but_v2.png` | 替换 beijing_v2 的 `ui/reveal_but.png`。彩带改成「TRUE, BUT...」，变短了。文字坐标不变 |
| `zodiac_ribbon_Goat.png` | 替换序章包的 `zodiac_ribbon_Sheep.png`，换上以后，生肖名单里的 `Sheep` 也要改成 `Goat`。官方英文用 Year of the Goat |
| `compare_traditions_v2.png` | 替换潮汕包的 `ui/compare_traditions.png`：<br>• 第 3、4 行换了图标（捞生、血蚶、日历）。<br>• 第 1、3、4 行的中间已经画成「≠」，不用另外叠 `icon_neq`。<br>• 字坐标不变，只是换内容：<br>　- 左栏：Married give / Mandarins / Yee sang / Day 9<br>　- 右栏：Elders give / Mandarins / Blood clams / Day 1 |
| `preview_*.png` | 只给人看，不进仓库 |

**只改字、不用换图的地方**
- **北京 HUD**：进 BJ-3 丰台站之前，从「Feb 2 · 3」改成「Feb 3 · 2」。
- **分享卡**：「Year of the Sheep」改成「Year of the Goat」。
- **数据新闻页**：名牌只写国家。五页的引语、受访者国家见 `preview_datastory_quotes.png`；出处写「Source: interview, Dec 2026」。
- **机舱广播**：拆成两框。第一框到 "landing in Shanghai."，第二框从 "If you have not..." 开始。
- **空乘、咩咩第一次出场、北京地铁的台词**：照 C 12/12 的补充资料。

## 来源

- 手册参考图：B 用 ChatGPT 生成，由我们照着还原。要记进 AI 使用记录。
- 徽章、咩咩、行图标：用现成的素材，或者从参考图里取。没有使用真实品牌或地标标志。

v1 · 2026-12-12
