# 标题类界面 ui_titles_v1（2026-12-12，B 验收通过）

这个包有三样：
- 章节字幕的新灯笼动画（四座城市共用）
- 进入新地点时出现的地名牌（会往左右展开）
- 北京、成都的城市数据卡

规格跟其他包一样：
- 画布 640×360，只能整数倍放大。
- 图里没有字，字用 Fusion Pixel 写。所有坐标和字的位置都在 `ui_titles_v1_layout.json`。
- 预览在 `preview/`。

## 一、章节字幕（`chapter/`）

**替换掉** beijing_v2 的 `chapter_title.png`。新底图跟旧的有两处不同：
- 灯笼左边那块方形高光去掉了。
- 灯笼中间那一幅可以从中间往上下展开。

| 文件 | 说明 |
|---|---|
| `chapter_title_v2.png` | 全屏底图（展开后的样子） |
| `chapter_title_v2_closed.png` | 全屏底图（中间那一幅收起来） |
| `chapter_lantern_sheet.png` | 动画精灵图：20 帧，每帧 274×98，横排；放在 (194, 190) |

**播放顺序**
1. 先放 `chapter_title_v2_closed.png`，标题、日期、下面那行字一起出现（四段字照旧，坐标见 JSON 的 `text_layout`）。
2. 精灵图第 0–11 帧播一次：
   - 第 1–2 帧：中间亮一道金线。
   - 第 3–6 帧：那一幅往上下展开，上下有金色卷轴边。
   - 第 7 帧起：火花往外喷。
   - 每帧时长照 JSON 的 `durations_ms`。
3. 第 8 帧出数字：
   - 第 8 帧画 60 px（Fusion Pixel 12 的 5 倍）。
   - 第 9 帧起回到 48 px，像盖章。
4. 第 12–19 帧一直循环：八角牌暖光一亮一暗，四周小星星轮流闪。每帧 220 ms。

精灵图的每一帧都是那一块的完整画面，直接盖在底图上就行，不用另外叠。

**每座城市的字**（JSON 的 `cities`）

| 城市 | 字 |
|---|---|
| 上海 | Chapter 1 · Shanghai · Feb 1 · 25th of the 12th lunar month · 4 · days to New Year's Eve |
| 北京 | Chapter 2 · Beijing · Feb 2 · 26th of the 12th lunar month · 3 · days to New Year's Eve |
| 成都 | Chapter 3 · Chengdu · Feb 4 · 28th of the 12th lunar month · 1 · day to New Year's Eve |
| 潮汕 | Chapter 4 · Chaoshan · Feb 5 · Shantou · 0 · New Year's Eve! |

## 二、地名牌（`location/`）

每到一个新地点出现，用来取代现在「一条线 + 大字」的过场画面。

**所有地点一样宽**（B 定的，照北京丰台站）：
- 牌子本体 348 px，整块连飘带 466 px，左上角在 (87, 36)。
- 英文最多 31 个字符（16 px）。超过就要缩短写法。

| 文件 | 说明 |
|---|---|
| `loc_banner_left.png` 108×98 | 左飘带 + 小灯笼 + 牌子左边（含云纹角） |
| `loc_banner_mid.png` 2×98 | 牌子中间，横向拉长。用 nineslice 或 tileSprite，不要 setScale |
| `loc_banner_right.png` 110×98 | 牌子右边 + 右飘带 + 小灯笼 |
| `loc_banner_diamond.png` 8×8 | 中文两边的菱形小装饰 |
| `loc_space_chip.png` 68×24 | 右下角的「▼ Space」小牌子，放在 (564, 328)，字另外写 |

**字和装饰**（坐标见 JSON 的 `location_banner`）
- **英文**：16 px 粗体，#5C2418，居中在 (320, 66)。
- **中文**：12 px，#B23026，居中在 (320, 89)。
- **分隔线**：2 px 高，#E9A150，画在 y 78–79。线在中文上方断开，这是照参考图的设计。左段从 x 171 画到「中文左边 − 10」，右段从「中文右边 + 9」画到 x 466。
- **菱形**：中心在「中文左边 − 16」和「中文右边 + 16」，y 89。
- **Space**：12 px，#FDE4A0，居中在 (604, 340)。

**展开动画**（JSON 的 `unfold`）
- 每帧 60 ms，按顺序把中间那段的宽度设成 `mid_width` 里的数：0 → 20 → 54 → … → 260 → 248。会稍微拉过头再弹回 248。
- 左右两段跟着往外走，整块一直居中在 x 320。
- 展开完才出字、分隔线、菱形和 Space。
- 玩家按 Space 后淡出 200 ms。

## 三、城市数据卡（`city_card/`）

用在 transit_v2 的中国地图上。卡片已经合成好一张，包括九宫格、纸纹、旧地图和城市徽章。卡片左上角在 (城市x − 112, 城市y − 125)，`pin_pointer` 放在 (城市x − 8, 卡片y + 110)。

| 卡 | 字 | 路线 |
|---|---|---|
| `city_card_beijing.png` | Next: Beijing · 北京 / 1/4 · 3 days to New Year's Eve / #2 in inbound travel / bookings, Spring Festival 2026 / Source: Qunar booking data | 上海→北京红色虚线 |
| `city_card_chengdu.png` | Next: Chengdu · 成都 / 2/4 · 1 day to New Year's Eve / #4 in inbound travel / bookings, Spring Festival 2026 / Source: Qunar booking data | 上海→北京、北京→成都都是红色虚线 |

**路线颜色规则**：火车段用红色，飞机段用蓝色，全游戏只有成都→潮汕是蓝色。

成都卡在 chengdu_v1 里本来就有。这次是把北京→成都那段路线改成红色（之前误画成蓝色），chengdu_v1 包也一起更新了。

## 四、来源

- **地名牌**：
  - B 用 ChatGPT 出参考图。我们按参考图自己的像素格（7 px 一格）取样，还原成原始像素图，再整数放大 2 倍，颜色收成 12 色。
  - 字、分隔线、菱形由代码画。Space 小牌子照参考图的样子重画。
- **灯笼动画**：用章节字幕原有的灯笼，代码逐帧绘制。
- 都没有真实品牌或 logo，要记进 AI 使用记录。
