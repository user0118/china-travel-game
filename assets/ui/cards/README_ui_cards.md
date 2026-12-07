# 新闻快报卡 · 揭晓卡 · 城市数据卡（B-19 扩充）v1

B 验收通过（2026-12-05）。依据 A 的《卡片规格（给 B）》（12/3），**有几处和规格不一样，见第 1 节**。效果图在 `preview/`。

所有素材放进 `assets/ui/cards/`，PNG、透明背景，按原尺寸显示，整个画面统一整数倍放大，不要 setScale。

## 1. 和 A 原规格不一样的地方（请 A 注意）

| 项目 | 原规格 | 现在 | 原因 |
|---|---|---|---|
| 配色 | 奶油白 #F1E8D8 等 11 色 | 复古羊皮纸色，见第 4 节 | B 定的风格，参考 ChatGPT 风格图 |
| 新闻快报卡 | 352 × 208 | **320 × 184** | B 觉得卡太大 |
| 揭晓卡 | 480 × 312 | **宽 432；「官方没错但有坑」高 320，另外两种高 280** | 缩小 + 字距放宽 |
| `tag_news.png` | 64 × 16 | **96 × 24** | 放大，更醒目 |
| 结论条 | `verdict_bar.png` 一张，代码写字 | **`verdict_false / true / but.png` 三张，字已画进图里** | 代码写的字会压到飘带折角，很奇怪 |
| 结论条颜色 | 赤陶 / 墨绿 / 香槟金 | 橙陶 #D2663C / 灰绿 #5A665A / 土黄 #DEA25A | 跟着新配色 |
| 避坑图标 | 灯泡或小羊 | 咩咩头（戴红帽） | B 选定 |
| 城市数据卡文字 | 「most popular city…」 | **照脚本 v2：`#4 in inbound travel bookings, Spring Festival 2026`，出处 Qunar booking data** | 脚本规定不写 most popular |
| 新闻快报出处（成都） | Chengdu Culture & Tourism Bureau | **照脚本 v2：Red Star News、NBD（每日经济新闻）** | 资料库里这条还标着「待补链接」，C 补上后改文字即可 |

## 2. 文件

| 文件 | 尺寸 | 用在哪 |
|---|---|---|
| `card_frame_9slice.png` | 48 × 48，四角各 16 × 16 | 三种卡共用的九宫格边框：深咖粗边、做旧纸边、双层金线、四角金色卷云 |
| `paper_tile.png` | 32 × 32 | 淡祥云纸纹，半透明。在卡片内部 (10, 10) 到 (w−10, h−10) 平铺（TileSprite），盖在边框中心上面 |
| `tag_news.png` | 96 × 24 | 「NEWS」红标签，带铜钱结。字已画好 |
| `stamp_checked.png` | 112 × 32 | 「CHECKED!」印章，斜 3°，背景透明。字已画好 |
| `verdict_false.png` / `verdict_true.png` / `verdict_but.png` | 160 × 24 | 三种结论的飘带，字已画好：FALSE / TRUE / OFFICIALLY TRUE, BUT... |
| `icon_check.png` / `icon_cross.png` | 12 × 12 | 猜对（灰绿底对勾）/ 猜错（橙陶底叉号，不用红色） |
| `icon_tip.png` | 12 × 12 | 避坑提示：咩咩头 |
| `pin_pointer.png` | 16 × 16 | 城市数据卡底部的小尖角，上面 2 行盖住卡片底边 |
| `divider_cloud.png` | 128 × 9 | 中间带如意结的金色分隔线 |
| `deco_newspaper.png` | 40 × 40 | 新闻卡的报纸图标（没有可读文字） |
| `deco_cloud_watermark.png` | 72 × 44 | 新闻卡右上角的淡色水印云 |
| `deco_knot.png` | 14 × 30 | 新闻卡右上角挂的小中国结 |
| `deco_sparkle.png` | 12 × 12 | 揭晓卡上咩咩旁边的小闪光 |
| `deco_mapdoodle.png` | 96 × 64 | 城市数据卡右边的淡色旧地图（虚线路线 + 图钉），半透明 |
| `ui_cards_layout.json` | — | 三种卡的尺寸、每个元素的坐标、文字区宽度和行距 |

揭晓卡上的咩咩直接用现有的大头像 `mimi_portrait_sheet.png`（48 × 48）：**猜对用第 2 帧（眨眼），猜错用第 3 帧（无语）**。咩咩坐在卡片底部的金线上，像从卡片下面探出头。

## 3. 排版要点（详细坐标见 `ui_cards_layout.json`）

**新闻快报卡 320 × 184**：NEWS 标签放在 (10, −10)，压在卡片顶边上；右上角挂中国结。报纸图标在大数字左边；大数字 24px；说明最多 2 行；中间一条分隔线；出处 10px；右下角是「Got it ▶」。

**揭晓卡 432 × 320 / 280**：印章 (18, 22)，结论条 (250, 26)，上面留白。正文 x = 24，宽 384，**行距 18**，从 y = 68 往下排：原说法（粗体，最多 2 行）→ 猜对/猜错 → 分隔线 → 解释（最多 4 行）→ 避坑建议（只有第三种结论才有；宽度缩到 328，给咩咩让位）→ 出处。右下角放咩咩，「Continue ▶」放在咩咩左边。

**城市数据卡 224 × 112**：弹在城市圆点正上方，卡片左上角 = (城市x − 112, 城市y − 125)，`pin_pointer` 放在 (城市x − 8, 卡片y + 110)。左上角放现有的 32 × 32 城市徽章，右边铺旧地图。北京、成都、潮汕三个点上方都放得下。

正文都用 Fusion Pixel，主文字深咖 #3B1E14，次要文字 #7A4224，按钮砖红 #B4402A。

## 4. 配色（卡片专用）

| 用途 | 色号 |
|---|---|
| 描边 | #3B1E14 |
| 纸面 / 做旧纸边 | #F8E2BA / #EFCF9C、#E2B47A |
| 金 / 深金 / 金高光 | #E09A3A / #A8641E / #F6C470 |
| 砖红 / 深红 | #B4402A / #7E2418 |
| 印章 | #BA1C18 |
| 结论条 | 橙陶 #D2663C、灰绿 #5A665A、土黄 #DEA25A |

## 5. Phaser

```js
const C = 'assets/ui/cards/';
['card_frame_9slice','paper_tile','tag_news','stamp_checked','verdict_false','verdict_true','verdict_but',
 'icon_check','icon_cross','icon_tip','pin_pointer','divider_cloud','deco_newspaper','deco_cloud_watermark',
 'deco_knot','deco_sparkle','deco_mapdoodle'].forEach(n => this.load.image(n, C + n + '.png'));

// 九宫格边框 + 纸纹
const frame = this.add.nineslice(x, y, 'card_frame_9slice', null, w, h, 16, 16, 16, 16).setOrigin(0);
const tex = this.add.tileSprite(x + 10, y + 10, w - 20, h - 20, 'paper_tile').setOrigin(0);
```

## 素材来源

风格参考图由 ChatGPT 生成，只用来参考配色和装饰；所有素材都用代码逐像素绘制。印章和 NEWS 的字母用 Noto Sans CJK Black 排出后转成硬边像素。没有用 VectoRaith。
