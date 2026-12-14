# beijing_v2.2（12/14 更新）

这是**完整包**：beijing_v2.1 的全部内容 + 12/14 的改动，直接替换 beijing_v2.1 整个文件夹（文件夹名改成 beijing_v2.2）。
C 12/14 的核查结果已经改进卡片文字；对话台词见 Project 的 `claude/台词与文字定稿_1214_给A.md`。

## 12/14 改了什么

- claim_temple_fair 题目卡说法："Beijing's big fairs open before New Year."
- claim_train 题目卡说法："Train tickets? Station window only."
- bj-q1 揭晓卡（reveal_but）Tip、Source 更新
- bj-c1、bj-c2 服务卡：步骤、Watch out 换成 C 定稿（图层的步骤图标也跟着换）
- bj-q2: 揭晓卡文字/图层更新
- Source: Qunar booking data · as of 2026  →  Source: Qunar via Ziniu News, 2025
- bj-q2 揭晓卡改用 `cards.bj-q2`（完整版：解释 + 小贴士 + Source），`ui.reveal_false` 短版不再用

---

以下是之前的说明（路径里的版本号已经改成新的）：

# 北京完整包 beijing_v2.2（2026-12-13，B 验收通过）

这是**完整包**：旧包的东西全部在里面，加上 12/13 新做的。直接用它整个替换旧包，旧包可以删掉。

# 一、12/13 新增

### 北京 → 成都：动卧 B32 v2（`transit/b32_v2/`）

旧的动卧过场 B 不满意、没打过包，这次重做。三段：

1. **丰台站站台（夜）**：玩家和咩咩 3 倍、向右走上车（咩咩 mimi_sheet 第 12–15 帧，玩家第 8–11 帧），每帧右移 8 px、160 ms。
2. **包厢（夜）**：用 `b32v2_room_night_glassless.png`（窗玻璃已挖空）。窗后面先铺 #0E142C，再画往左跑的灯点和一闪而过的电线杆影子；每秒包厢往下晃 1 px。数值见 JSON。
3. **成都东站站台（清晨）**：同样往右走下车。

`b32v2_room_night.png` 是没挖空的原图，只给参考。位置见 JSON 的 `b32_v2`。


# 二、原来 beijing_v2.2 的内容（不变）

**v1 和 v1.1 合并成一个包，并修好了探头咩咩。** 直接整包放进仓库，不用再对照两个包覆盖。之前发过的 `beijing_v1.2.zip` 作废。

**v2 和 v1.2 的区别（12/9 下午）：**
- 探头咩咩放大到 1.4 倍（116×153），边缘重新描了一圈深色线，去掉白边；小手修掉了毛刺和手腕的灰点；无语咩咩的汗滴重画。
- 三张揭晓卡往左挪了 4 px（卡片加咩咩整体居中），所以 `reveal_but / false / true` 的底图、文字坐标、咩咩坐标都变了，以 JSON 为准。
- 题目卡的咩咩坐标也跟着变了。

- 图片：`ui/` 里 v1 的 12 个界面加 v1.1 的 9 个界面，同名的题目卡用了新版；`ui/phone/` 是手机界面；`ui/layers/` 是小图层和对话框零件；`scenes/`、`npc/`、`crowd/` 来自 v1；`portraits/`、`mimi_peek/`、`badges/`、`fx/` 来自 v1.1。
- 数据：只剩一份 `beijing_v2.2_layout.json`。`scenes`（场景、路线、停步点）和 `ui`（所有界面的文字坐标，共 26 个）、`dialog`、`bonk`、`portraits` 都在里面。
- 已经删掉的旧文件：`ui/layers/mimi_peek_body.png`、`ui/layers/mimi_peek_hooves.png`、v1 的旧草稿预览（`BJU_notice`、`BJU_lucky_fu_a/b`）。
- `preview/` 只给人看，不进仓库。
- 还没定的：庙会揭晓卡的正式文字（等 2027 年庙会公告）、扫码金额 ¥30（占位）、告示卡日期（等 12 月底公告）。

下面第一部分是场景和 v1 的界面说明，第二部分是 v1.1 的说明。两部分的规矩相同：画布 640×360，整数倍放大，图里没有字，字用 Fusion Pixel 叠上去。

---

### 第一部分　场景 · NPC · 路人 · 12 个界面（原 v1，12/8）

负责：B（美术）　日期：2026-12-08　画布 640×360
所有画面 B 都已验收。总览图：`preview/Beijing_overview.png`。

### 一、北京整段的顺序

| 顺序 | 画面 | 用到的素材 |
|---|---|---|
| 1 | 章节字幕：全屏 | `ui/chapter_title` |
| 2 | **BJ-1 庙会门口**（白天）：点大门 → 走到护栏前 → 咩咩翻车台词 | `scenes/scene_bj1_temple_gate_bg`，糖葫芦摊主 |
| 3 | 点公告栏 → 弹出告示卡 | `ui/notice_temple_fair` |
| 4 | 题目卡「庙会过年前就开了」 → 揭晓卡 → 服务卡 bj-c2 | `ui/claim_temple_fair`、`ui/service_bj_c2` |
| 5 | 地铁过场 | 共用 `scenes_v1` 的车厢和隧道层，只换台词 |
| 6 | **BJ-2 年货街**：点春联摊主 → 对话 → 吉祥话卡（提问 → 揭晓） | `scenes/scene_bj2_street_bg`，春联摊主，`ui/lucky_fu_question` / `ui/lucky_fu_reveal` |
| 7 | 出示卡「谢谢」 | `ui/phrase_xiexie` |
| 8 | 题目卡「高铁票只能去车站买」 → 12306 手机界面（路线 A） | `ui/claim_train`；12306 见 `ui_12306_v2`，不在本包 |
| 9 | 地铁过场（夜） | 同上 |
| 10 | **BJ-3 北京丰台站**（夜）：路线 B 去窗口买票；两条路线都在检票员这里进站 | `scenes/scene_bj3_fengtai_bg`，窗口工作人员，检票员 |
| 11 | 进站界面：选证件 → 核验通过 → 揭晓卡 → 服务卡 bj-c1 | `ui/station_select` / `ui/station_done`、`ui/service_bj_c1` |
| 12 | 动卧夜车过场 | `transit_b32_v1`，不在本包 |

倒计时 `ui/hud_date_countdown` 在整个北京段都显示在左上角。

### 二、文件

| 文件夹 | 内容 |
|---|---|
| `scenes/` | 3 张背景，640×360，统一色板，没有人物也没有文字 |
| `npc/` | 新 NPC，128×48，4 帧（站、下沉 1 px、站、眨眼），frameRate 3：<br>• `npc_bj_tanghulu_vendor`：糖葫芦摊主，藏青毛线帽、绿格袄<br>• `npc_bj_couplet_vendor`：春联摊主，双手拿春联<br>• `npc_bj_window_clerk`：窗口工作人员，藏青制服<br>检票员用仓库里现有的 `npc_bj_ticket_helper` |
| `crowd/` | 23 套路人行走图，128×192，帧序同 player_pack：0–3 下、4–7 左、8–11 右、12–15 上。文件名结尾 `_old` 是灰发老人，`_kid` 是小孩（身体矮 4 行，画的时候再乘 `size` 0.82） |
| `ui/` | 12 个界面的**不含字底图**，640×360，透明背景，直接叠在场景上（章节字幕自带全屏背景） |
| `ui/layers/` | 单独的小图层：<br>• 咩咩身体和小手（出示卡用的开心版）<br>• CHECKED 印章 |
| `beijing_v2.2_layout.json` | 场景坐标、路线，以及每个界面所有文字的位置和样式 |
| `preview/` | 游戏截图 ×2，加三段走上前的 GIF。只给人看，不进仓库 |

### 三、场景（JSON 的 `scenes`）

### 1. 通用做法

通用做法和 `scenes_v1` 一样：
- **锚点**：origin (0.5, 46/48)。
- **缩放**：`scale(feet) = 3 × (feet − horizon) / (356 − horizon)`。
- **遮挡**：人物按脚底 y 排前后。
- **光线**：`setTint(场景 tint)`，脚下放影子。

### 2. 北京新增的东西

- **`objects`（可以点的物件）**：
  - BJ-1 的大门：点了触发翻车。
  - BJ-1 的公告栏：点了弹出告示卡。
  - 都有 click 范围和停步点。
- **柜台后的人**：BJ-3 的窗口工作人员固定 scale 1.3，画法见 JSON 的 `behind_counter`：
  1. 先把他画在背景上。
  2. 用柜台多边形把背景像素盖回去，挡住下半身。
  3. 玻璃多边形以 72/255 的透明度叠在他身上。
- **结伴的路人**：结伴的路人（一家人、老夫妻）在 JSON 里是两条一样的路线，只差几个像素的偏移，并且同时出发。
- **`keep_clear`**：每个停步点周围半径 30 px 的范围。
  - 玩家走上前、对话的时候，路线会经过这个范围的路人先停下，等对话结束再走。
  - 这样路人不会挤到玩家和咩咩身上。预览 GIF 是模拟的，游戏里要靠这条规则。
- **`floor_polygon`**：能站人的地面。脚底一定要在里面，而且要低于旁边家具（柜台、讲台、闸机、栏杆）的底边，不然会像悬空。
- **停步点**：BJ-1 公告栏的停步点是建议值，预览里没有演，A 可以按手感调。

### 四、界面（JSON 的 `ui`）

### 1. 叠法

每个界面按这个顺序叠：

1. 场景（压暗约 28%）
2. 咩咩身体（如果有）
3. `layer` 底图
4. 咩咩小手（如果有）
5. 印章（如果有）
6. `text` 里的所有文字

### 2. 文字

- **坐标**：x / y 是游戏像素，y 是大写字母的垂直中心。
- **对齐**：`anchor: lm` 是左对齐，`mm` 是居中。
- **字体**：`font: latin` 用 Fusion Pixel 的西文，`cjk` 用 Fusion Pixel 12 的中文。
- **字号**：只用 12、16、20、24、36、40 这几档；中文大字（"谢谢" 36、"福" 40）是 Fusion Pixel 12 的整数倍。
- **粗体**：`bold: true` 的字画两次，第二次往右挪 1 px（例如标题牌）。
- **旋转**：「福」的 `rotate: 180` 表示倒过来画。

### 3. 动画建议（可选）

- 问号：上下浮动 1 px。
- CHECKED 印章：先放大一点再弹回，像盖章。
- 吉祥话卡：点 Why? 换成揭晓那一层。

### 4. 咩咩

- **题目卡**：探头咩咩已换成第二部分的 `mimi_peek/mimi_peekL_curious_*`（旧的 `mimi_peek_body / hooves` 已删除）。
- **出示卡**：开心版（`mimi_happy_*_x1.5`），已经放大 1.5 倍，直接用，不用再缩放。
- **场景里的咩咩**：卡片弹出时，场景里那只咩咩建议先隐藏。

### 五、待定 / 要别人确认的

1. **告示卡日期**：现在写「拟于正月初一至初七举办，布展期间闭园」，具体闭园日期要等 12 月底地坛、龙潭公园的正式公告（bj-03）。
2. **文字核对（C）**：
   - 服务卡 bj-c1 从 6 步合并成 4 步，草稿里删掉了两条：「名字要和护照一模一样」「北京有好几个大站，看清楚是哪一站」，要不要放进揭晓卡由 C 决定。
   - bj-c2 的三步也要核对。
   - 吉祥话卡的谐音解释（倒 / 到、鱼 / 余）。
   - 两张题目卡上的说法。
3. **年年有余**：年年有余卡这一版没有画，B 只定了倒福这张的样式；要做的话照倒福卡的版式换图和字。
4. **地铁台词**：地铁里咩咩的台词是占位；如果要讲「用手机扫码坐地铁」，要先查官方出处。
5. **路线 A 玩家**：路线 A（手机买票）的玩家在丰台站不用去窗口，窗口工作人员可以点、也可以不点。

### 六、来源与 AI 使用说明

- **场景背景**：3 张由 Gemini 生成，B 挑图。Claude 缩到 640×360、统一色板，没有重画。
- **羊印章**：Gemini 生成，按像素格还原成 84×84。
- **咩咩**：探头好奇版、开心版由 ChatGPT 生成，按 8 px 像素格还原。改动只有三处：
  - 统一色板。
  - 腮红改成浅粉。
  - 题目卡那只的帽子换成开心版的瓜皮帽。
- **界面**：照 B 用 ChatGPT 生成的风格图，由 Claude 用代码一比一画（不是 AI 图直接用）。
- **NPC 与路人**：
  - 糖葫芦摊主：由原糖葫芦摊主改色。
  - 窗口工作人员：由西安地铁员工改色。
  - 路人：由 player_pack 改外套色、头发变灰、身体缩短。
- **AI 使用记录要加**：
  - BJ-1、BJ-3 背景，各一行。
  - 地铁车厢背景（如果 scenes_v1 还没记）。
  - 羊印章。
  - 探头咩咩两张。
  - 各界面风格参考图。

---

### 第二部分　新界面 · 对话框 v2 · 大头像 · 探头咩咩 · 手机界面（原 v1.1，12/9）

B 验收通过（2026-12-09）。这一部分是 v1 之后新做和改过的。题目卡两张已经替换，旧的 `mimi_peek_*` 已删除，**本包不需要再合并 v1**。效果图在 `preview/`。

规矩和 v1 一样：
- 画布 640×360，整数倍放大，不用 setScale。
- 图里没有字，字用 Fusion Pixel 叠上去。坐标、字号、颜色都写在 `beijing_v2.2_layout.json`。
- 文字的 y 是大写字母高度的中线；bold 的做法是画两次，第二次 x + 1 px。
- 所有文字对比度 ≥ 4.5。

### 1. 文件

| 文件夹 | 内容 |
|---|---|
| `ui/` | 640×360 的界面层：`lucky_fish_question / reveal`（年年有余卡，v1 漏了）、`claim_temple_fair / claim_train`（题目卡，换了咩咩）、`reveal_but / false / true`（三种揭晓卡）、`news_flash`（新闻快报）、`badge_collected`（获得徽章） |
| `ui/phone/` | 手机界面层，手机在 (24, 4)：`signup_form / fail / ok`（12306 护照注册）、`pay_scan / pay / confirm / paid`（扫码付款，上海便利店共用） |
| `ui/layers/` | 对话框零件：`dialog_box_bottom`、`dialog_box_right`、`name_plate_9slice`（切边 6）、`choice_btn_on / off`、`dialog_next`；获得徽章用的开心咩咩 `mimi_happy_*_mirrored` |
| `portraits/` | 对话框大头像，原尺寸显示：4 个 NPC 各三种表情（smile / laugh / surprised）；咩咩 6 种（smile / surprised / worried / bonk / deadpan / wink） |
| `mimi_peek/` | 探头咩咩 wink / deadpan / curious。`peekR` 用在卡片右边（揭晓卡），`peekL` 用在卡片左边（题目卡）。每个都分 body（放在卡片下面）和 hooves（放在卡片上面）两层 |
| `badges/` | 四枚徽章 32×32，加灰色的未解锁版 `_locked` |
| `fx/` | 顶头特效：`bonk_burst`、`bonk_star`、`bonk_motion_lines` |

### 2. 和 v1 不一样的地方

- **题目卡**：咩咩换成 B 新生成的"疑惑"探头版（`mimi_peek/mimi_peekL_curious_*`），底边贴着卡片底边。v1 里的 `ui/layers/mimi_peek_body / hooves` 不再使用。
- **对话框改成 v2**：
  - 宽、矮，一框两行 16 px 字。
  - 大头像站在框最外面那条深色线上，名牌放在头像右边，间隔 2 px。
  - 有选项时，选项按钮叠在框的右上方。
  - 打开手机时用右边的小对话框（`dialog_box_right`），字 12 px，行距 16。
- **大头像**：都是原尺寸，不要放大。名牌宽 = max(96, 6 × 字数 + 28)。

### 3. 各界面要点

**揭晓卡**
- 卡片高度跟着内容变，`card_rect` 记了这三张的实际尺寸。
- 印章、彩带、打勾/打叉、小贴士框（含咩咩小头像）都画进了图里。
- 「OFFICIALLY TRUE, BUT...」的彩带是拱形的，字也跟着拱。
- FALSE / TRUE 两张卡只有印章，没有彩带。
- 咩咩用 `peekR`：「有坑」卡、TRUE 卡用 wink，FALSE 卡用 deadpan。body 放在卡片下面，hooves 放在卡片上面，坐标相同。
- 卡片往左偏，给右边的咩咩留位置，卡片加咩咩整体居中。

**新闻快报**
- "#2"、NEWS 斜标签、中国结、报纸都画进了图里。
- 其他城市的数字不一样，要另出一张图。
- 出处在分隔线下面一行，Got it 按钮在右下角。

**获得徽章**
- 大徽章用 `badges/badge_{city}.png` 放大 3 倍。
- 下面一排四枚，每枚 48×48（1.5 倍，用 NEAREST）：已拿到的用原图，没拿到的用 `_locked`。
- "2 / 4" 跟着进度改。
- 开心咩咩放在卡片右边：body 在卡片下面，hooves 在卡片上面。

**12306 护照注册（bj-22、bj-23）**
- 流程：填表 → 按 Verify → 名字填错就到 `signup_fail` 并播顶头 → 改对后到 `signup_ok` → Continue 进 12306 v2 的车次列表。
- 护照号码只显示 E••••••••，不显示真号码。

**顶头（手机版）**
- 手机这一层用 `signup_fail`，由代码让整个手机 container 转 5°，左右抖 ±3 px 共 300 ms，再在 400 ms 内转回 0°。
- 特效：`bonk_burst` 在 (236, 18)，先弹出再淡出；两颗星在 (96, 4)、(134, 1)，绕着转圈；晃动线闪两下。具体时间写在 JSON 的 `bonk` 里。
- 对话用 `dialog_box_right`，头像是 `portrait_mimi_bonk`。
- 第二次再填错：不播顶头，只把两个名字栏标红。

**扫码付款**
- 四屏的顺序：扫码 → 输入金额（键盘）→ 确认（上半屏变暗，下面弹出付款单）→ 支付成功。
- 店主头像是摊位 NPC 第 0 帧的证件照截法，和进站界面一样，露到脖子。
- 金额 ¥30 是占位，等 B 实测春联价格后改字就行。
- 上海便利店用这套时，换店名、头像、金额。
- 没有用任何真实支付 App 的名称或配色。

### 4. Phaser 要点

```js
// 探头咩咩：先画 body，再画卡片，再画 hooves（同一坐标）
this.add.image(m.body.x, m.body.y, 'mimi_peekR_wink_body').setOrigin(0).setDepth(9);
this.add.image(0, 0, 'reveal_but').setOrigin(0).setDepth(10);
this.add.image(m.hooves.x, m.hooves.y, 'mimi_peekR_wink_hooves').setOrigin(0).setDepth(11);
// 对话框名牌：nineslice，切边 6
this.add.nineslice(px + pw + 2, boxY - 10, 'name_plate_9slice', null, Math.max(96, 6 * name.length + 28), 22, 6, 6, 6, 6).setOrigin(0);
// 顶头：整个手机 container 转 5°，抖一下再回正
this.tweens.add({ targets: phone, angle: -5, duration: 80, onComplete: () =>
  this.tweens.add({ targets: phone, x: phone.x + 3, yoyo: true, repeat: 2, duration: 50, onComplete: () =>
    this.tweens.add({ targets: phone, angle: 0, duration: 400 }) }) });
```

### 素材来源

- 风格参考图由 ChatGPT 生成（B 提供，12/9）：揭晓卡、新闻卡、徽章弹窗、注册页、扫码页、顶头。界面零件用代码逐像素绘制。
- 探头咩咩、撞头 / 无语 / 眨眼大头像、NPC 大头像由 ChatGPT 生成，代码取色还原成像素图、抠图后使用。
- 揭晓卡、题目卡上的探头咩咩是从 1248 宽原图平滑缩到 1.4 倍（B 定的大小），再描深色外边、修小手。
- 印章、彩带、NEWS 标签、"#2" 用 Noto Sans CJK Black 排字，再转成硬边像素。
- 扫码页取景框里的画面取自 BJ-2 年货街背景。
- 没有用 VectoRaith，没有真实 App 或品牌的标志。

以上要记进 AI 使用记录。
