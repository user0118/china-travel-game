# 12306 模拟界面（北京一幕）v1

B 验收通过（2026-12-07）。北京一幕玩家用手机买「北京西 → 成都东」的票。像素简化版，风格照 ChatGPT 风格图（红色天空顶栏 + 金框标题牌 + 羊皮纸 + 红色八角按钮 + 城市剪影），信息顺序照 B 实测的 12306 英文版截图。效果图在 `preview/`。

所有素材放进 `assets/ui/12306/`，PNG、透明背景，按原尺寸显示，整个画面整数倍放大，不要 setScale。**图里没有文字**，文字用 Fusion Pixel 叠加（12 px；小字 10 / 8 px；24 px = 12 px 字体的 2 倍）。坐标全部在 `ui_12306_layout.json`。

## 1. 和规范不一样的地方

| 项目 | 规范 | 现在 | 原因 |
|---|---|---|---|
| 配色 | 美术规范 11 色 | 卡片 UI 的复古羊皮纸色（同 `ui/README_ui_cards.md`），另加价格红 #A63A26、车次号深金 #8C5018、售罄灰米 #D6C6A6 / #4E3E2E | B 选定照风格图 |
| Sold out | 风格图是红色「SOLD OUT」印章 | 灰米按钮 + 深棕字（同真实 App） | 不用红色表示失败 |
| 标题牌 | 风格图写「12306 Train Tickets」 | 写路线 / 页面名，不写 12306 | 不放真实 App 名称标志 |

所有文字对比度 ≥ 4.5（JSON 的 `palette.contrast`）。

## 2. 屏和流程

```
① 车次列表 ──点车次卡──▶ 展开席别（同一屏）
     │ 点 Book（G323 / D15 二等座，或 G4183 商务座）
     ▼
② Book 确认 ──Purchase──▶ Paying… 0.8 秒 ──▶ ③ 支付成功 ──Done──▶ 关手机，回地图（bj-27）
```

- **① 车次列表**：2/3（周三）北京西 → 成都东，三趟车：G323 15:00、D15 17:00、G4183 20:40。G4183 的二等座、一等座、无座都是 Sold out，商务座 ¥2503 剩 2 张。列表可以拖动 / 滚轮滚动，一次只展开一张卡，展开时自动滚到能看见整张卡。
- **翻车点 2（bj-24 → bj-25）**：按右上角刷新 2 次，或者连点 Sold out 3 次 → 咩咩说 bj-25，弹出 bj-25a 两个选项。刷新时列表闪一下，结果不变。点 Sold out 按钮左右抖 2 px，不进下一屏。
- **三条路**：A 换车（G323 或 D15 有二等座）→ ②；B 去窗口 → 关手机，走窗口剧情（bj-26a）；硬买商务座 → 咩咩先说「Whoa, ¥2503 for one seat!…」，选 Buy it anyway 进 ②，选 Let me look again 回 ①。
- **② Book 确认**：车次摘要、席别、乘客（玩家头像 + Traveler + Adult + Passport ✓ Verified，**不显示证件号**）、Purchase。Add/edit passengers 和 Ticketing policy 只是摆设，不能点。返回键回 ①。
- **Paying…**：盖在 ② 上，转圈 8 帧、10 fps，0.8 秒后进 ③。真实的支付平台 / 银行列表不画。
- **③ 支付成功**：没有返回键。车票卡写席别、车厢座位、订单号（游戏编的格式 NH0203-0001，不像真实订单）。Order details 不能点，Done 关手机。
- 选的是哪趟车、哪个席别，② ③ 的文字跟着换（数据见 JSON 的 `data`）。

## 3. 文件

| 文件 | 尺寸 | 用在哪 |
|---|---|---|
| `phone_frame.png` | 280 × 352 | 手机外框 + 顶栏（天空、高铁、天坛、城门、电视塔）+ 云纹带 + 羊皮纸底 + 底部剪影。放在画布 (24, 4) |
| `plaque_title.png` | 136 × 32 | 标题牌，压在顶栏和云纹带之间，标题一行居中 |
| `btn_back.png` / `btn_refresh.png` | 18 × 18 | 红色八角按钮（返回 / 刷新） |
| `btn_prev.png` / `btn_next.png` | 14 × 14 | 日期左右（本幕只有 2/3，点了日期框抖一下） |
| `date_field.png` | 128 × 18 | 日期框（日历图标 + 下拉箭头） |
| `card_9slice.png` / `card_active_9slice.png` | 24 × 24，边 8 | 车次卡 / 展开中的卡（金边）、Paying 小框 |
| `seat_panel_9slice.png` | 16 × 16，边 6 | 卡内席别区、② 的席别条 |
| `btn_book.png` / `btn_soldout.png` | 48 × 16 | Book / Sold out 按钮 |
| `btn_red_9slice.png` / `btn_outline_9slice.png` | 16 × 16，边 6 | Purchase、Done / Add/edit passengers、Order details |
| `tag_9slice.png` | 9 × 9，边 3 | 「Adult」小标签 |
| `train_arrow.png` / `train_arrow_short.png` | 48 × 5 / 44 × 5 | ② ③ 车次摘要 / ① 车次卡 |
| `divider_dots.png` | 228 × 1 | 席别行之间的点线 |
| `ticket_perf.png` | 256 × 7 | ③ 车票撕线（两头半圆缺口） |
| `success_medallion.png` | 64 × 64 | ③ 灰绿对勾 + 金光 + 梅花 |
| `spinner_sheet.png` | 128 × 16（8 帧 × 16） | Paying 转圈 |
| `avatar_frame.png` | 28 × 28 | 乘客头像金框；里面放玩家角色头部（第 1 帧裁 x 6–25、y 4–23，圆形遮罩） |
| `icon_clock` 8 · `icon_train_small` 16×7 · `icon_seat` 12 · `icon_verified` 10 · `icon_plus` 11 · `icon_info` 9 · `icon_chevron_down` 7×4 | | 小图标 |
| `ui_12306_layout.json` | — | 全部坐标、文字区、颜色、车次数据 |

## 4. 排版要点

- 画面左右两栏：手机在左 (24, 4)；右栏 x 320–615 放咩咩对话框，底边和手机底边对齐（y 355），48 头像压在对话框左上角，选项在头像上方、右边和对话框对齐。打开手机时地图压暗（#180E0A，不透明度 0.59）。
- **车次卡 256 × 46**：出发时间 (10, 6) 24px → 车次号 / 箭头 / 历时居中在 x 96 → 到达时间 (126, 6) 24px，后面上标「+1」→ 右边价格：小字 From 在上，「¥」12px + 数字 24px。第二行是站名 10px。中文字幕开着时，站名换成「北京西 / 成都东」，位置不变。
- **席别行** 22px 高（有「2 left」的行 26px）：席别名 (18) → 价格右对齐 x 180 → 按钮 (190)。
- 列表视口 (12, 100, 256, 218)，要用遮罩裁掉。

## 5. 车次数据（要 B 在 12306 核对）

| 车次 | 时间 | 二等座 | 一等座 | 商务座 | 本幕状态 |
|---|---|---|---|---|---|
| G323 | 15:00 → 22:28（7h28m） | ¥872 | ¥1394 | ¥2721 | 有票，无座售罄 |
| D15 | 17:00 → 次日 14:18（21h18m） | ¥356（座） | 二等卧 ¥554 | 一等卧 ¥827 | 只有二等座有票 |
| G4183 | 20:40 → 次日 06:03（9h23m） | ¥808 | ¥1294 | ¥2503 | 只剩商务座 2 张 |

来源：携程时刻 / 票价快照（2026 年）。12306 现在票价浮动，春运价格可能不同；另有时刻表网站写 G4183 终到内江北，要以 12306 为准。数字都在 JSON 里，改数字不用重画。

## 6. Phaser

```js
const U = 'assets/ui/12306/';
['phone_frame','plaque_title','btn_back','btn_refresh','btn_prev','btn_next','date_field','card_9slice','card_active_9slice',
 'seat_panel_9slice','btn_book','btn_soldout','btn_red_9slice','btn_outline_9slice','tag_9slice','train_arrow','train_arrow_short',
 'divider_dots','ticket_perf','success_medallion','avatar_frame','icon_clock','icon_train_small','icon_seat','icon_verified',
 'icon_plus','icon_info','icon_chevron_down'].forEach(n => this.load.image(n, U + n + '.png'));
this.load.spritesheet('spinner', U + 'spinner_sheet.png', { frameWidth: 16, frameHeight: 16 });

const phone = this.add.container(24, 4);           // 手机里的东西都放进这个 container
phone.add(this.add.image(0, 0, 'phone_frame').setOrigin(0));
// 车次卡：nineslice，展开时换 card_active_9slice 并改高度
const card = this.add.nineslice(0, 0, 'card_9slice', null, 256, 46, 8, 8, 8, 8).setOrigin(0);
// 列表遮罩
const mask = this.make.graphics().fillRect(24 + 12, 4 + 100, 256, 218).createGeometryMask();
```

## 素材来源

风格参考图由 ChatGPT 生成，只参考配色和装饰；所有素材都用代码逐像素绘制。乘客头像用玩家自己的角色图。没有用 VectoRaith，没有真实 App 或铁路的 logo。预览图里的背景（胡同夜景）、咩咩头像、字体都是替身。
