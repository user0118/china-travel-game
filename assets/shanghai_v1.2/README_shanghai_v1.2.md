# shanghai_v1.2（12/14 更新）

这是**完整包**：shanghai_v1.1 的全部内容 + 12/14 的改动，直接替换 shanghai_v1.1 整个文件夹（文件夹名改成 shanghai_v1.2）。
C 12/14 的核查结果已经改进卡片文字；对话台词见 Project 的 `claude/台词与文字定稿_1214_给A.md`。

## 12/14 改了什么

- sh-q2: 揭晓卡文字/图层更新
- sh-q3: 揭晓卡文字/图层更新
- sh-q4: 揭晓卡文字/图层更新
- sh-q5: 揭晓卡文字/图层更新
- sh-q6: 揭晓卡文字/图层更新
- sh-q7: 揭晓卡文字/图层更新
- Source: Qunar booking data · as of 2026  →  Source: Qunar via Ziniu News, 2025
- sh-c2 退税服务卡：搬进上海包（原在 main_patch_1213），4 步、Watch out、Source 换成 C 定稿
- 新增 ui.arrival_card（从序章包搬来，SH-0 边检大厅填）
- `main_patch_1213` 里的 sh-c2 退税服务卡已经并进这个包（`service_sh_c2`），以这里为准

---

以下是之前的说明（路径里的版本号已经改成新的）：

# 上海完整包 shanghai_v1.2（2026-12-13，B 验收通过）

这是**完整包**：旧包的东西全部在里面，加上 12/13 新做的。直接用它整个替换旧包，旧包可以删掉。

# 一、12/13 新增

### 一、题目卡 / 揭晓卡（sh-q2 ～ sh-q7）

| 题 | 说法 | 标签 | 结论 |
|---|---|---|---|
| sh-q2 | China is 100% cashless | From your check list | FALSE |
| sh-q3 | Only English name is Chinese New Year | From your check list | FALSE |
| sh-q4 | Everything shuts down for a week | From your check list | FALSE（暂定） |
| sh-q5 | Foreign visitors can pay with Alipay | Mimi's question | TRUE, BUT... |
| sh-q6 | Visa-free entry ends in 2026 | From your check list | FALSE（在 SH-0 边检揭晓） |
| sh-q7 | Tax refund only in Shanghai | Mimi's question | FALSE（在 SH-3 地铁站退税点揭晓） |

**题目卡 / 揭晓卡**（JSON 的 `cards`）
- 题目卡：底图、咩咩、True / False 按钮都用 `beijing_v2.2` 的 `claim_train`（标签 From your check list）或 `claim_temple_fair`（Mimi's question / Grandma says），只换字。
- 揭晓卡：每题一张新图层（`ui/cards/reveal_*.png`），印章、彩带、勾叉、分隔线、小贴士框、Continue 按钮都画进图里，卡片高度跟着内容变（`card_rect`）。咩咩探头用 `beijing_v2.2` 的 `mimi_peek/mimi_peekR_*`：body 在卡片下面、hooves 在卡片上面，位置见 JSON。Continue 的小三角用 `continue_arrow` 代码画。
- **文字都是草稿**，等 C 定稿后只改 JSON 里的字。

### 二、服务卡 sh-c1：用手机支付付款（`ui/service_sh_c1.png`）

- 版式跟 `service_bj_c1`、sh-c2 一样（标题两行 + 4 步 + Watch out 两行 + 出处），换了大圆章（手机）和 4 个小图标（下载、护照、银行卡 + 加号、二维码）。
- 四步文字是 A 的实测；标题、Watch out、出处是草稿，等 A 确认。出处那行比北京版低 5 px（B 指定）。

### 三、出示卡「你好」、上海徽章 1/4

都用 `beijing_v2.2` 的版式，只换字（JSON 的 `phrase_nihao`、`badge_1of4`）。徽章那一排只有上海亮，其他三枚用 `_locked`。

### 四、高铁车厢 v2（`transit/hsr_in_v2/`）

- **替换** `transit_v2` 的 hsr_in（俯视图）。车外那段 hsr_out 不变。
- 画法跟序章新机舱一样：正面透视，玩家坐右边前排靠走道，咩咩坐中间。前排座位的位置跟机舱完全对齐，所以坐姿图和坐标照用。
- **图层**：bg → 玩家整张 → 咩咩整张 → `hsr_in_fg_armrests` → 玩家只画第 0～109 行 → 咩咩只画第 0～95 行。
- **坐姿图**：`sprites/player_sit_neutral/`（435 张）、`sprites/mimi_sit_neutral.png`。这是去掉序章暖色的版本；高铁里 `setTint(0xFFF6EC)`。序章机舱继续用 prologue_v1 那套。潮汕的白天机舱也用这套（不 tint）。
- 高铁没有安全带，不画。


# 二、原来 shanghai_v1 的内容（不变）

画布 640×360，整数放大。图里没有字，所有文字由代码用 Fusion Pixel 写，坐标在 `shanghai_v1.2_layout.json`。
UI 都是透明底的图层，后面的场景要压暗（#180E0A，透明度约 0.30–0.45，跟北京一样）。

**这个包没放的东西：**
- 浦东到达厅 SH-1、豫园 SH-2 两个场景：在 `scenes_v1`。
- 入境卡、生肖卡：已经放进 `prologue_v1`，因为是在飞机上填的。
- 对话框 v2 的零件：在 `beijing_v2.2` 里，照用。

### 1. 场景 `scenes/` + `npc/` + `crowd/`

| 场景 | 背景 | 可以点的人 | 说明 |
|---|---|---|---|
| SH-0 边检大厅 | scene_sh0_border_hall_bg.png | 边检官员（中间柜台后面，1.5 倍） | 柜台挡住下半身，玻璃以 72/255 的透明度叠在他身上，多边形坐标见 JSON。左右柜台前有旅客背对镜头排队，慢慢往前挪。对话完进边检界面 |
| SH-3 豫园地铁站退税点 | scene_sh3_metro_taxrefund_bg.png | 退税员（右边柜台后面，1.5 倍） | 柜台挡住下半身。有人进出闸机，一对母子，一个路人在等。B 特意没放春节装饰（地铁站很少挂）。对话完进退税界面 |

- **新的 NPC**：
  - `npc_sh_border_officer`：藏青外套，深色领带。
  - `npc_sh_taxrefund_staff`：黑发内扣，酒红西装，白色 V 领。
- **路人**：路人图和路线写法都跟北京一样，速度单位是精灵像素/秒。
- **点人和停步点**：每个场景都有点击区域和停步点，玩家走上前的做法也跟北京一样。

### 2. 界面 `ui/`

| 图层 | 什么时候出现 | 说明 |
|---|---|---|
| border_check_before / _stamped | SH-0 和边检官员对话之后 | 按「Hand over passport」切到盖章状态。ENTRY 印章和「Welcome to China!」彩带已经画进 stamped 图层里。护照照片和右边头像框的位置在 `slots`，A 可以换成玩家头像 |
| wallet_a / wallet_b | SH-1 机场服务台 | 两部手机并排：a 是 Wallet 首页 + Add card，b 是 Verify + Done。护照号以 A 开头（马来西亚）。b 加一个对话框（机场工作人员头像，单行时上下居中），位置见 JSON |
| news_flash_sh | 上海章开头 | 「#1」已经画进图里 |
| phone/pay_scan / pay / confirm / paid | SH-1 便利店 | 照北京的扫码付款四屏，换成机场便利店的画面、店员头像和「Convenience Store」。金额是占位 |
| tax_shopping | SH-2 豫园年货店 | 购物小票：三样年货加总价，下面是「Get tax refund」。品名和价格是占位 |
| tax_refund_cash / _card | SH-3 退税点 | 退税单。点 Cash 或 Card 切换两张图层。金额是占位 |

### 3. 大头像 `portraits/`

5 个上海 NPC，每个 3 个表情（smile / laugh / surprised）：
- 边检官员（他的 laugh 是温和的笑）
- 机场工作人员
- 便利店店员
- 退税员
- 豫园摊主

尺寸和北京的大头像一样，对话框用 v2。

### 4. 预览 `preview/`

SH-0 和 SH-3 走上前对话的动图，以及每个界面的 x2 预览。

### 待补（等 A、C）

- **服务卡**：sh-c1（A 实测支付宝）、sh-c2（C 给退税步骤）。版式照北京，每一步的小图等步骤定了再画。
- **6 道题**：题目卡、揭晓卡照北京版式，文字等 C。sh-q4（春节商店关门一周）也是前测题，要先定。
- **金额**：退税门槛、退税金额、付款金额，等 C。
- **出示卡「你好」、上海徽章**：照北京的做法，换字就行。

### 来源

- 边检大厅、地铁站背景由 Gemini 生成。界面参考图由 ChatGPT 生成，由我们照着重画，图标从参考图里按格取样还原。要记进 AI 使用记录。
- 没有使用真实的支付 App、银行或航空公司的名字和标志。

v1 · 2026-12-10
