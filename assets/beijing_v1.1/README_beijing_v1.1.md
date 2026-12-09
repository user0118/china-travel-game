# 北京包 v1.1（2026-12-09）

B 验收通过（2026-12-09）。这是 `beijing_v1` 之后新做和改过的部分，**v1 的文件照旧用**。有两处要用本包的文件替换 v1：题目卡两张，以及 v1 的 `mimi_peek_*`（见第 2 节）。效果图在 `preview/`。

规矩和 v1 一样：
- 画布 640×360，整数倍放大，不用 setScale。
- 图里没有字，字用 Fusion Pixel 叠上去。坐标、字号、颜色都写在 `beijing_v1.1_layout.json`。
- 文字的 y 是大写字母高度的中线；bold 的做法是画两次，第二次 x + 1 px。
- 所有文字对比度 ≥ 4.5。

## 1. 文件

| 文件夹 | 内容 |
|---|---|
| `ui/` | 640×360 的界面层：`lucky_fish_question / reveal`（年年有余卡，v1 漏了）、`claim_temple_fair / claim_train`（题目卡，换了咩咩）、`reveal_but / false / true`（三种揭晓卡）、`news_flash`（新闻快报）、`badge_collected`（获得徽章） |
| `ui/phone/` | 手机界面层，手机在 (24, 4)：`signup_form / fail / ok`（12306 护照注册）、`pay_scan / pay / confirm / paid`（扫码付款，上海便利店共用） |
| `ui/layers/` | 对话框零件：`dialog_box_bottom`、`dialog_box_right`、`name_plate_9slice`（切边 6）、`choice_btn_on / off`、`dialog_next`；获得徽章用的开心咩咩 `mimi_happy_*_mirrored` |
| `portraits/` | 对话框大头像，原尺寸显示：4 个 NPC 各三种表情（smile / laugh / surprised）；咩咩 6 种（smile / surprised / worried / bonk / deadpan / wink） |
| `mimi_peek/` | 探头咩咩 wink / deadpan / curious。`peekR` 用在卡片右边（揭晓卡），`peekL` 用在卡片左边（题目卡）。每个都分 body（放在卡片下面）和 hooves（放在卡片上面）两层 |
| `badges/` | 四枚徽章 32×32，加灰色的未解锁版 `_locked` |
| `fx/` | 顶头特效：`bonk_burst`、`bonk_star`、`bonk_motion_lines` |

## 2. 和 v1 不一样的地方

- **题目卡**：咩咩换成 B 新生成的"疑惑"探头版（`mimi_peek/mimi_peekL_curious_*`），底边贴着卡片底边。v1 里的 `ui/layers/mimi_peek_body / hooves` 不再使用。
- **对话框改成 v2**：
  - 宽、矮，一框两行 16 px 字。
  - 大头像站在框最外面那条深色线上，名牌放在头像右边，间隔 2 px。
  - 有选项时，选项按钮叠在框的右上方。
  - 打开手机时用右边的小对话框（`dialog_box_right`），字 12 px，行距 16。
- **大头像**：都是原尺寸，不要放大。名牌宽 = max(96, 6 × 字数 + 28)。

## 3. 各界面要点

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

## 4. Phaser 要点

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

## 素材来源

- 风格参考图由 ChatGPT 生成（B 提供，12/9）：揭晓卡、新闻卡、徽章弹窗、注册页、扫码页、顶头。界面零件用代码逐像素绘制。
- 探头咩咩、撞头 / 无语 / 眨眼大头像、NPC 大头像由 ChatGPT 生成，代码取色还原成像素图、抠图后使用。
- 揭晓卡上的探头咩咩是从 1248 宽原图平滑缩到 1.3 倍，这是 B 定的大小。
- 印章、彩带、NEWS 标签、"#2" 用 Noto Sans CJK Black 排字，再转成硬边像素。
- 扫码页取景框里的画面取自 BJ-2 年货街背景。
- 没有用 VectoRaith，没有真实 App 或品牌的标志。

以上要记进 AI 使用记录。
