# chaoshan_v1.2（12/14 更新）

这是**完整包**：chaoshan_v1.1 的全部内容 + 12/14 的改动，直接替换 chaoshan_v1.1 整个文件夹（文件夹名改成 chaoshan_v1.2）。
C 12/14 的核查结果已经改进卡片文字；对话台词见 Project 的 `claude/台词与文字定稿_1214_给A.md`。

## 12/14 改了什么

- cs-q1: 揭晓卡文字/图层更新
- cs-q2: 揭晓卡文字/图层更新
- cs-q3: 揭晓卡文字/图层更新
- cs-q4: 揭晓卡文字/图层更新
- cs-c1 Source → MPS, MOFCOM & NIA, 2024
- 对比卡：四行 Red envelopes ≈ / Mandarins = / Lion dance ≠ Yingge / Yee sang ≠ Blood clams（图层含新图标和符号）
- 数据新闻页加第 5 页「In their words」（3 句采访引语 + 麦克风图标、Interview 标签）；5 个点；第 4 页按钮改回 Next
- Source: Ctrip domestic bookings · Spring Festival 2026  →  Source: Ctrip via Yicai, Feb 2026
- Year of the Sheep  →  Year of the Goat
- Source: Ctrip domestic bookings  →  Source: Ctrip via Yicai, 2026
- 数据新闻页现在是 5 页（`data_story.pages.p1~p5`），第 5 页是采访引语
- 对比卡每行中间的 ≈ / = / ≠ 已经画在图层里

---

以下是之前的说明（路径里的版本号已经改成新的）：

# 潮汕完整包 chaoshan_v1.2（2026-12-13，B 验收通过）

这是**完整包**：旧包的东西全部在里面，加上 12/13 新做的。直接用它整个替换旧包，旧包可以删掉。

# 一、12/13 新增

### 一、题目卡 / 揭晓卡（cs-q1 ～ cs-q4）

| 题 | 说法 | 标签 | 结论 |
|---|---|---|---|
| cs-q1 | Firecrackers all night, everywhere | From your check list | FALSE（CS-2 门口抛出，CS-3 年夜饭揭晓） |
| cs-q2 | Guests have to give every kid a red envelope | From your check list | FALSE（暂定） |
| cs-q3 | Any guesthouse can take foreign guests | Mimi's question | TRUE, BUT...（等 C 实测） |
| cs-q4 | Next year is a "blind year" | **Grandma says**（新标签） | **FOLK SAYING**（新的第四种结论） |

**题目卡 / 揭晓卡**（JSON 的 `cards`）
- 题目卡：底图、咩咩、True / False 按钮都用 `beijing_v2.2` 的 `claim_train`（标签 From your check list）或 `claim_temple_fair`（Mimi's question / Grandma says），只换字。
- 揭晓卡：每题一张新图层（`ui/cards/reveal_*.png`），印章、彩带、勾叉、分隔线、小贴士框、Continue 按钮都画进图里，卡片高度跟着内容变（`card_rect`）。咩咩探头用 `beijing_v2.2` 的 `mimi_peek/mimi_peekR_*`：body 在卡片下面、hooves 在卡片上面，位置见 JSON。Continue 的小三角用 `continue_arrow` 代码画。
- **文字都是草稿**，等 C 定稿后只改 JSON 里的字。

- **FOLK SAYING**：紫色印章，结果行写「A folk saying, not a fact!」（#5A3C8A），不画勾叉，咩咩用 curious。题目卡照样有 True / False，选哪个都进这张。

### 二、服务卡 cs-c1：订小民宿先发消息（`ui/service_cs_c1.png`）

版式跟 `service_bj_c2` 一样（3 步），换了大圆章（小民宿）和 3 个小图标（对话、登记表、护照）。cs-q3 揭晓后弹出。文字是草稿。

### 三、捶牛肉丸（`scenes/beefball/`）

- 特写小互动：玩家跟着节奏点 8 下，肉从块 → 碎 → 泥；最后老板捏出丸子，抛进汤锅溅起水花。
- 捶子是**整层图**：`beef_mallets_up / down.png`（640×360，袖子已经接到画面顶端），直接切换。
- 节奏、坐标、抛物线、字见 JSON 的 `beefball`。

### 四、守岁（`scenes/shousui/`）

- 图层：bg → 老板一家（2 倍，站在桌子后面）→ `shousui_table_fg` → 玩家、咩咩（3 倍，前排）→ 泡泡 / 横批 / 字。
- 倒数用小泡泡（`ui/bubble_20x16.png`）：3 女儿、2 女儿 + 老板、1 全家。
- 零点：全家和玩家、咩咩冒「新年好！」泡泡（`ui/bubble_44x16.png`），红纸横批（`ui/banner_red_150x34.png`）从上面垂下来，写金色「新 年 好」；窗外放小烟花；墙上的钟走到 12 点。
- 泡泡里的字 8 px（B 指定的例外）。数值见 JSON 的 `shousui`。

### 五、白天机舱 v2（成都 → 潮汕，`transit/cabin_day_v2/`）

- **替换** `cabin_pack` 的 cabin_day（俯视图）。用序章新机舱改成白天：窗外蓝天云海，后排换了另一班路人。
- 图层、坐姿图跟高铁一样，坐姿图用 `shanghai_v1.2/sprites/` 的 neutral 版（不 tint）；最上面加安全带 `belt_player`、`belt_mimi`。

### 六、数据新闻页 4 页（`ui/data_story/`）

- **替换** chaoshan_v1 的占位 `data_story.png`。每页一张图层（柱子、页码点已经画好），字按 JSON 的 `data_story.pages` 写。
- 数据：A、C 的 YouTube 评论编码（2023–2026 四个春节、131 条视频、6,646 条评论，编码 400 条）。
  1. Comments a year：每年评论数
  2. What people say：评论类型
  3. Claims by topic：说法集中的主题
  4. Visa talk：签证话题（每千条评论）
- 右边对话框写「Key finding」+ 一句结论，人像换成放大镜。第 4 页按钮写 Done。
- C 的采访到了以后，再加第 5 页「What travelers told us」，用回人像，页码点改回 5 个。


# 二、原来 chaoshan_v1 的内容（不变）

第 4 章潮汕（2027-02-05 除夕）+ 尾声（初一）的全部画面。负责：B（美术）。画布 640×360，整数倍放大。**图里没有字**，字按 `chaoshan_v1.2_layout.json` 用 Fusion Pixel 写。总览图：`preview/CS_chapter4_overview.png`。

还没定的内容（底图已经做好，等内容换字）：
- **数据新闻页**：五页的图表数据等 A（Reddit 数据），引语等 C（采访）。现在是参考图的占位字。
- **对比卡**：四行的图标和文字等 C。不一样的那一行，把中间的「=」换成 `ui/layers/icon_neq.png`。
- **核查报告**：数字（14、9/14、3、6、67%）按玩家的结果填。

### 一、潮汕整段的顺序

| 顺序 | 画面 | 用到的素材 |
|---|---|---|
| 1 | 成都 → 潮汕路线过场：中国地图，弹出潮汕城市数据卡 | `transit_v2` 的地图 + `ui/city_card_chaoshan` |
| 2 | 飞机过场 → 白天机舱 | `transit_v2/plane`、`cabin_day`（不在本包） |
| 3 | 章节字幕「Chapter 4 · Chaoshan · Feb 5 · Shantou · 0 · New Year's Eve!」 | `ui/chapter_title` |
| 4 | 新闻快报 TOP 3 | `ui/news_flash` |
| 5 | 网约车：叫车（先空着地址）→ 贴上地址 → 司机到达 | `ui/phone/ride_request_empty`、`ride_request`、`ride_arriving` |
| 6 | **CS-1 下车**：街上，司机在路边；走到餐馆老板面前 | `scenes/scene_cs1_street_bg` |
| 7 | 扫码点餐：菜单（No pork）→ 卤猪脚详情（含猪肉，跳过）→ 购物车 | `ui/phone/order_menu`、`order_detail`、`order_cart` |
| 8 | 民宿聊天：问能不能住外国人，房东发地址 | `ui/phone/guesthouse_chat` |
| 9 | **CS-2 民宿门口**（傍晚）：老板办入住 | `scenes/scene_cs2_guesthouse_bg` |
| 10 | **CS-3 年夜饭**：烟花爆竹题在饭桌上揭晓 | `scenes/scene_cs3_dinner_bg` + `_fg` |
| 11 | 出示卡「新年好」 | `ui/phrase_xinnianhao` |
| 12 | **EP-1 初一街头**：拜年 | `scenes/scene_ep1_street_bg` |
| 13 | **EP-2 英歌表演**（新的画面） | `scenes/scene_ep2_yingge_bg` + 4 个舞者 |
| 14 | 潮汕徽章 4/4 | `ui/badge_collected` |
| 15 | 核查报告 → 数据新闻页 → 分享卡 | `ui/fact_check_report`、`ui/data_story`、`ui/share_card` |
| 16 | 对比卡（马来西亚 vs 潮汕，脚本第 7 步红包题后） | `ui/compare_traditions` |

倒计时 `ui/hud_date_countdown`（Feb 5 · 0）在整个潮汕段都显示在左上角。

### 二、文件

| 文件夹 | 内容 |
|---|---|
| `scenes/` | 5 个场景、6 张图：CS-1 街、CS-2 民宿门口、CS-3 年夜饭（bg + 桌子前景 fg）、EP-1 初一街头、EP-2 英歌街口。没有人物，也没有字 |
| `npc/` | 128×48，4 帧（站、下沉 1 px、站、眨眼），frameRate 3：<br>• 餐馆老板、民宿老板、老板娘（端菜 / 空手 `_nodish`）、阿嬷、女儿、网约车司机、提灯小孩<br>• **英歌舞者 ×4**：`npc_cs_yingge_black / redblack / white / teal`。帧序不一样：0 双槌张开 · 1 双槌胸前交叉（身体下沉 1 px）· 2 张开 · 3 举高。每帧 200 ms，四人各从第 0/1/2/3 帧开始 |
| `crowd/` | 21 套路人行走图，128×192，帧序同 player_pack（0–3 下、4–7 左、8–11 右、12–15 上）；`_old` 是灰发老人 |
| `portraits/` | 6 个大头像，每人笑、大笑、惊讶三张；另有司机的小头像 `_x1`（网约车界面用） |
| `mimi/` | 结局页的咩咩：抱夹板（核查报告）、指着对话框（数据新闻页）、柔和版（对比卡） |
| `ui/` | 10 个不含字的界面，640×360 透明，直接叠在场景上（章节字幕自带全屏背景）。咩咩、徽章已画进出示卡和徽章卡 |
| `ui/phone/` | 7 张手机界面（只有手机本身），放在 JSON 的 x、y |
| `ui/layers/` | 咩咩对话框（右边拉长版）、对比卡的「=」和「≠」 |
| `chaoshan_v1.2_layout.json` | 场景人物、路线、停步点、对白，以及每个界面所有文字的位置和样式 |
| `preview/` | 总览图和几段 GIF，只给人看，不进仓库 |

路人 `npc_passerby_p03 / p07 / p10 / p12` 用仓库里 cabin_pack 已有的。咩咩对话框的大头像 `portrait_mimi_*` 也用仓库里已有的。

### 三、场景（JSON 的 `scenes`）

做法跟 `scenes_v1`、北京一样：
- 锚点 origin (0.5, 46/48)。
- `scale(feet) = 3 × (feet − horizon) / (356 − horizon)`。只站不走的人取整数倍，会走的路人一直用小数。
- 人物按脚底 y 排前后，`setTint(场景 tint)`。

| 场景 | horizon | 要注意的 |
|---|---|---|
| CS-1 街 | 196 | 司机站在路边，玩家走到餐馆老板面前 |
| CS-2 民宿门口 | 170 | 老板站在门口台阶上 |
| CS-3 年夜饭 | — | 固定镜头，人物一律 scale 2。<br>• 桌后三人画在 bg 和 fg 之间。<br>• 两侧坐着的玩家、咩咩画在 fg 之上，只显示上半身（见 JSON 的 `seated_sides`） |
| EP-1 初一街头 | 210 | 一家人站在左边，拜年对话 |
| EP-2 英歌 | 202 | 四个舞者站在前面中间，都是 2 倍。<br>• 老板一家分站两边。<br>• 玩家和咩咩侧站在右前方，朝左看。<br>• 表演 2 秒后咩咩说话 |

### 四、界面要注意的地方

- **手机界面**：字用像素点阵字体（10/12 px 用文泉驿点阵硬边，16 px 用 Unifont）。x、y 相对手机左上角，y 是字身的中线。每张都附咩咩对话框的台词和表情。
- **核查报告**：数字的字号 18 px 是 B 指定的，不在规范的字号里。
- **数据新闻页**：底图里没有柱子，柱子由代码按数据画，颜色和画法见 `ui.data_story.chart`。页码点有 5 个，已画在底图里。
- **分享卡**：
  - 照片背景（民宿门口）已画进底图。玩家（帧 0）和咩咩（帧 2）各放大 3 倍，画在 `photo` 的位置；玩家用自己建的外观。
  - 四个地名和「Year of the Goat」用点阵字（`pixel_text`）：左右按字的墨迹置中，地名上下按大写字母高度置中，四个名字的底线在同一条线上。
  - 羊年固定。飘带上写「New Year, new journeys!」。
- **对比卡**：标题「Festival Traditions」20 px 粗体。
- **城市数据卡**：卡片已经合成一张（九宫格 + 纸纹 + 旧地图 + 潮汕徽章），放在潮汕圆点正上方。文字是 B 选的 A 方案：
  - 第一行：Top 3 fastest-growing
  - 第二行：Spring Festival spots, 2026
  - 出处：Source: Ctrip domestic bookings

### 五、素材来源

- 参考图：UI 由 ChatGPT 生成；大头像、场景、英歌舞者、分享卡照片背景由 Gemini 生成。都照参考图缩小、减色后，再用代码修整。
- 不放真实品牌：手机界面没有真实的 App、支付或网约车平台名字和 logo；车牌打码成「粤D·A**28」，地址用「××路」。
- 英歌脸谱只参考了公开资料的大致样式（黑头巾、大胡子、脸谱各人不同），没有使用百度上带水印的图片。
