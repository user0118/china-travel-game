# title_v1 开始界面（12/14）

开始界面的全部零件。B 已验收（「很完美了」）。参考 ChatGPT 生成的 2 号参考图 1:1 还原，徽章用 3 号（挥手的咩咩）。

## 放在哪
序章第 5 步：刷视频 → 创建角色 → 穿越（转场 + 梦境视频）→ 空姐叫醒 → **开始界面** → 第 1 章上海。

## 文件
| 文件 | 尺寸 | 用途 |
|---|---|---|
| `ui/title_bg.png` | 640×360 | 背景（已压暗 10%） |
| `ui/logo_200.png` | 188×200 | 游戏里的标题徽章（咩咩挥手 + 年好!） |
| `ui/btn_main_normal / hover / pressed.png` | 249×49 | 主按钮 Start Journey 三个状态 |
| `ui/btn_small_normal / hover / pressed.png` | 115 / 113×34 | Continue、Settings 共用 |
| `ui/chip_lang.png` | 95×33 | 右上角语言切换 EN / 中文 |
| `ui/bottom_ornament_ends.png` | 256×24 | 底部花边（中间那行小字压在上面） |
| `logo/logo_full_1012x1074.png` | 1012×1074 | 透明底大徽章：海报、PPT、网页图标用 |
| `preview/START_x2.png`、`START_states_x2.gif` | — | 预览；gif 是按钮 hover / pressed |

## 摆法
- 坐标、画的顺序、按钮可点范围都在 `title_v1_layout.json`。
- 按钮换状态时位置不变，直接换图。
- 字都由代码画（Fusion Pixel），图里没有字：
  - Start Journey：20 px 粗体，米白，深红描边
  - Continue、Settings：16 px
  - EN / 中文：12 px 粗体
  - 底部「Four cities · One journey」：12 px，金色，深色描边，不加粗
- Continue 没有存档时可以变灰（代码调透明度就好）。
