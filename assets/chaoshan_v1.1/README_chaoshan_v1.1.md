# 潮汕补充包 chaoshan_v1.1（2026-12-13，B 验收通过）

画布 640×360，只用整数倍放大。**图里没有字**，字按 layout JSON 用 Fusion Pixel 写；y 是大写字母高度的中线，bold = 画两次（第二次 x + 1 px）。这是**补充包**：原来的包照旧用，这包只放新做的和要替换的。

## 一、题目卡 / 揭晓卡（cs-q1 ～ cs-q4）

| 题 | 说法 | 标签 | 结论 |
|---|---|---|---|
| cs-q1 | Firecrackers all night, everywhere | From your check list | FALSE（CS-2 门口抛出，CS-3 年夜饭揭晓） |
| cs-q2 | Guests have to give every kid a red envelope | From your check list | FALSE（暂定） |
| cs-q3 | Any guesthouse can take foreign guests | Mimi's question | TRUE, BUT...（等 C 实测） |
| cs-q4 | Next year is a "blind year" | **Grandma says**（新标签） | **FOLK SAYING**（新的第四种结论） |

**题目卡 / 揭晓卡**（JSON 的 `cards`）
- 题目卡：底图、咩咩、True / False 按钮都用 `beijing_v2` 的 `claim_train`（标签 From your check list）或 `claim_temple_fair`（Mimi's question / Grandma says），只换字。
- 揭晓卡：每题一张新图层（`ui/cards/reveal_*.png`），印章、彩带、勾叉、分隔线、小贴士框、Continue 按钮都画进图里，卡片高度跟着内容变（`card_rect`）。咩咩探头用 `beijing_v2` 的 `mimi_peek/mimi_peekR_*`：body 在卡片下面、hooves 在卡片上面，位置见 JSON。Continue 的小三角用 `continue_arrow` 代码画。
- **文字都是草稿**，等 C 定稿后只改 JSON 里的字。

- **FOLK SAYING**：紫色印章，结果行写「A folk saying, not a fact!」（#5A3C8A），不画勾叉，咩咩用 curious。题目卡照样有 True / False，选哪个都进这张。

## 二、服务卡 cs-c1：订小民宿先发消息（`ui/service_cs_c1.png`）

版式跟 `service_bj_c2` 一样（3 步），换了大圆章（小民宿）和 3 个小图标（对话、登记表、护照）。cs-q3 揭晓后弹出。文字是草稿。

## 三、捶牛肉丸（`scenes/beefball/`）

- 特写小互动：玩家跟着节奏点 8 下，肉从块 → 碎 → 泥；最后老板捏出丸子，抛进汤锅溅起水花。
- 捶子是**整层图**：`beef_mallets_up / down.png`（640×360，袖子已经接到画面顶端），直接切换。
- 节奏、坐标、抛物线、字见 JSON 的 `beefball`。

## 四、守岁（`scenes/shousui/`）

- 图层：bg → 老板一家（2 倍，站在桌子后面）→ `shousui_table_fg` → 玩家、咩咩（3 倍，前排）→ 泡泡 / 横批 / 字。
- 倒数用小泡泡（`ui/bubble_20x16.png`）：3 女儿、2 女儿 + 老板、1 全家。
- 零点：全家和玩家、咩咩冒「新年好！」泡泡（`ui/bubble_44x16.png`），红纸横批（`ui/banner_red_150x34.png`）从上面垂下来，写金色「新 年 好」；窗外放小烟花；墙上的钟走到 12 点。
- 泡泡里的字 8 px（B 指定的例外）。数值见 JSON 的 `shousui`。

## 五、白天机舱 v2（成都 → 潮汕，`transit/cabin_day_v2/`）

- **替换** `cabin_pack` 的 cabin_day（俯视图）。用序章新机舱改成白天：窗外蓝天云海，后排换了另一班路人。
- 图层、坐姿图跟高铁一样，坐姿图用 `shanghai_v1.1/sprites/` 的 neutral 版（不 tint）；最上面加安全带 `belt_player`、`belt_mimi`。

## 六、数据新闻页 4 页（`ui/data_story/`）

- **替换** chaoshan_v1 的占位 `data_story.png`。每页一张图层（柱子、页码点已经画好），字按 JSON 的 `data_story.pages` 写。
- 数据：A、C 的 YouTube 评论编码（2023–2026 四个春节、131 条视频、6,646 条评论，编码 400 条）。
  1. Comments a year：每年评论数
  2. What people say：评论类型
  3. Claims by topic：说法集中的主题
  4. Visa talk：签证话题（每千条评论）
- 右边对话框写「Key finding」+ 一句结论，人像换成放大镜。第 4 页按钮写 Done。
- C 的采访到了以后，再加第 5 页「What travelers told us」，用回人像，页码点改回 5 个。
