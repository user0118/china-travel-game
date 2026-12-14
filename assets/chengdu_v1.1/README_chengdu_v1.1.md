# chengdu_v1.1（12/14 更新）

这是**完整包**：chengdu_v1 的全部内容 + 12/14 的改动，直接替换 chengdu_v1 整个文件夹（文件夹名改成 chengdu_v1.1）。
C 12/14 的核查结果已经改进卡片文字；对话台词见 Project 的 `claude/台词与文字定稿_1214_给A.md`。

## 12/14 改了什么

- 订位手机界面：拿掉「候补」；12:00 Open、17:00 / 19:00 Full；按钮 Book lunch；咩咩台词改
- Source: NBD, Red Star News · Spring Festival 2026  →  Source: Chengdu Tourism Bureau, 2026
- Full? Join the waitlist, or try lunch.  →  Full? Try lunch or an off-peak slot.
- Some restaurants close or only  →  Some close early or only serve
- serve set menus that night.  →  set menus that night.
- Source: Qunar booking data  →  Source: Qunar via Ziniu News
- 服务卡 Source → Sichuan Daily, Jan 2026
- cd-q1: 揭晓卡文字/图层更新
- cd-q2: 揭晓卡文字/图层更新
- cd-q3: 揭晓卡文字/图层更新
- cd-q4: 揭晓卡文字/图层更新
- 4 张揭晓卡改成完整版，放在 `cards`（跟上海、潮汕一样的格式），原来的 `ui.reveal_q1~q4` 删掉了
- 咩咩探头图用 beijing_v2.2 的 `mimi_peek/`
- cd-q1 Source → CGTN, Feb 2026（2026 武侯祠大庙会，资料库 N17）

---

以下是之前的说明（路径里的版本号已经改成新的）：

# 成都包 chengdu_v1.1（2026-12-11，B 验收通过）

第 3 章成都（2027-02-04 腊月廿八，距除夕 1 天）的全部画面。负责：B（美术），内容 C。

- 画布 640×360，只用整数倍放大。
- **图里没有字**，字按 `chengdu_v1.1_layout.json` 用 Fusion Pixel 写。
- 预览图在 `preview/`。

**文字都是占位草稿**，等 C 定稿后只换 JSON 里的字。底图不用改。
- 台词草稿：Project 的 `claude/成都_台词草稿_1211.md`。
- 还缺的出处：cd-q1 官方攻略链接、cd-q2 的出处、cd-q4 的依据、服务卡的 Source。

## 一、成都整段的顺序

| 顺序 | 画面 | 用到的素材 |
|---|---|---|
| 1 | 北京 → 成都路线过场：中国地图，弹出成都城市数据卡 | `transit_v2` 的地图 + `ui/city_card_chengdu` |
| 2 | 动卧夜车过场：北京丰台站坐卧铺 → 夜行 → 包厢夜 / 晨 → 清晨到成都东站 | `transit_b32_v1`（不在本包） |
| 3 | 章节字幕「Chapter 3 · Chengdu · Feb 4 · 1 · day to New Year's Eve」 | `ui/chapter` |
| 4 | 新闻快报 77,000 | `ui/news` |
| 5 | 题目卡 cd-q1（庙会都是初一才开？） | `ui/claim_q1` |
| 6 | **CD-1 武侯祠大庙会**（白天），走到庙会工作人员面前 → 揭晓 | `scenes/scene_cd1_temple_fair_bg` → `ui/reveal_q1` |
| 7 | 题目卡 cd-q4（公共场所什么都能拍？） | `ui/claim_q4` |
| 8 | **CD-2 熊猫灯会**（晚上），三国扮演者讲哪里不能拍 → 揭晓 | `scenes/scene_cd2_lantern_festival_bg` → `ui/reveal_q4` |
| 9 | 题目卡 cd-q2（年夜饭不用订？）→ 订位手机界面（除夕全满，只能候补） | `ui/claim_q2` → `ui/phone/booking` |
| 10 | **CD-3 川菜馆**，服务员：订满了，递热水 → 揭晓 → 服务卡 | `scenes/scene_cd3_restaurant_bg` → `ui/reveal_q2` → `ui/service` |
| 11 | 题目卡 cd-q3（中餐算不上非遗？）→ 揭晓 | `ui/claim_q3` → `ui/reveal_q3` |
| 12 | 出示卡「不辣」 | `ui/phrase` |
| 13 | 成都徽章 3/4 | `ui/badge` |

- 倒计时 `ui/hud`（Feb 4 · 1）在整个成都段都显示在左上角。
- 5–11 的先后顺序是我按脚本排的。如果脚本另有顺序，照脚本来。

## 二、文件

| 文件夹 | 内容 |
|---|---|
| `scenes/` | 3 个场景底图：CD-1 庙会、CD-2 灯会、CD-3 川菜馆。图里没有人物，没有字，也没有前景层 |
| `npc/` | 8 个成都 NPC（B-29），128×48，4 帧。**脚底已经挪到第 46 行**（原图在第 45 行），跟其他 NPC 一样 |
| `crowd/` | 22 套路人行走图，128×192，帧序同 player_pack；`_old` 是灰发老人 |
| `portraits/` | 3 个大头像：庙会工作人员、三国扮演者、服务员。每人都有笑、大笑、惊讶三张 |
| `ui/` | 沿用北京版式的界面（咩咩、徽章、图标都已画进底图）：章节字幕、HUD、新闻快报、4 张题目卡、4 张揭晓卡（都是 False）、服务卡、出示卡、徽章；还有成都城市卡 |
| `ui/phone/booking.png` | 订位手机界面（照 ChatGPT 参考图 1:1 还原），191×349，放在 (62, 4) |
| `ui/layers/` | `dialog_box_mimi.png`（手机界面旁咩咩的对话框，拉长版）、`badge_chengdu.png` |
| `preview/` | 三个场景的走路 GIF 和对话框图，以及所有界面的 x2 预览 |

## 三、场景怎么摆（`scenes.*`）

**通用规则**
- 锚点 origin (0.5, 46/48)；`scale(feet) = 3 × (feet − horizon) / (356 − horizon)`，按脚底 y 排前后，`setTint(场景 tint)`。
- **说话的 NPC 和停步点都在脚底 y ≈ 300**，scale(300) = 2，跟玩家、咩咩一样大。这是 B 要求的。
- `npcs` 里没写 `scale` 的，取整数倍（最少 1）。写了的照写的用：
  - 小吃摊老板、灯笼摊老板是 1.5 倍（B 定的）。
  - 变脸演员在戏台上是 1 倍。
- **不要用小于 1 的倍数去缩 NPC**：像素图会被抽掉几行，五官会变形。
- 路人（`walkers`）都会走：停一会儿，在附近走两步，再停。会走的人用小数倍，所以跟旁边的人一样大。

**`clip_below_y`：从这一行往下不画（脚下影子也不画）**，用 Phaser 的 `setCrop` 或遮罩。
- CD-3 的 4 位客人站在桌子后面，只画到桌面后沿（左桌 y 229、右桌 y 228），看起来就是坐着吃饭。
- 不用前景层：之前试过把桌子抠成前景，会盖住走道上咩咩的头。
- 客人用正面待机两帧（帧 0、1），每帧 533 ms 交替。

**对话**：走到停步点后转向 `face_after_stop`，出对话框。对话框同北京：`dialog_box_right` 拉长到 x 60–580，头像站在第 350 行。

| 场景 | horizon | tint | 说话的 NPC | 台词（占位） |
|---|---|---|---|---|
| CD-1 庙会 | 186 | #FFF6EC | 庙会工作人员 (196, 300) | The fair opened two days ago! / Come on in, it's on all week. |
| CD-2 灯会 | 188 | #FFEEDD | 三国扮演者 (400, 300)，站在路上，不在水里 | Photos? Go ahead! Just not / inside that hall over there. |
| CD-3 川菜馆 | 186 | #FFEEDD | 服务员 (240, 300) | Sorry, New Year's Eve is fully / booked. Here, have some hot water! |

## 四、界面（`ui.*`）

**沿用北京版式的界面**
- 文字坐标、字号同 `beijing_v2.2`，`same_layout_as` 写着对应的是北京哪一张。
- 题目卡有两种：
  - q1 用「Mimi's question」那款（庙会底图）。
  - q2、q3、q4 用「From your check list」那款，对应序章收藏的帖子 pr-p09、pr-p08。
- 揭晓卡四张都是 `reveal_false`（Not quite!）。如果 C 定的结论不是「错」，换成 `reveal_true` 或 `reveal_but` 的版式。

**服务卡**（年夜饭要早订）
- 底图是北京 `service_bj_c2` 的版式，图标重画了：大圆章是火锅，三个小格子是日历（格子都打了叉）、手机、沙漏。
- 画法照原图：大图标 4 px 一格，小图标 2 px 一格。

**订位手机界面**
- 标题 Book a Table。
- 日期 Feb 4 / **Feb 5**（选中）/ Feb 6。
- 时段：
  - 17:00 Full
  - 19:00 Full
  - 21:00 Waitlist / 12 ahead
- 按钮：Join waitlist / Back。
- 字号：时间和 Full 12 px；Waitlist / 12 ahead 用 8 px，这是 B 指定的，在规范外。
- 背景用川菜馆压暗。旁边是咩咩的对话框：New Year's Eve is all full... / Only the waitlist is left.

**城市卡**
- 卡片 = `ui_cards_v1` 九宫格 + 纸纹 + 旧地图 + 成都徽章，已经合成一张图。
- 位置照 transit README：左上角 (城市x − 112, 城市y − 125)。
- 文字：Next: Chengdu · 成都 / #4 in inbound travel bookings, Spring Festival 2026 / Source: Qunar booking data。
- 北京→成都是红色虚线（火车段；12/12 改，之前误写成蓝色），由程序画。

## 五、AI 与素材说明

- 三张场景底图、三个 NPC 大头像：B 用 Gemini 出图，再像素化。
- 订位手机界面：B 用 ChatGPT 出参考图，Claude 照着 1:1 还原，字由代码写。
- 服务卡图标：Claude 照北京服务卡的画法手绘。
- 成都 NPC 和徽章：B-29（B 画）。路人从 player_pack 换色。
- 新闻数据来源：成都 2026 年春节接待入境游客 7.7 万人次，增长 47.2%（每日经济新闻、红星新闻，资料库 N16）。去哪儿的「入境游预订第 4」待 C 补链接。
