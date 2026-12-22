# 照相亭 photobooth_v1（2026-12-22，B 验收通过）

新功能「年好照相亭」：玩家用设备相机（或上传照片）拍人生四格，选相框、字体、滤镜，下载成一张图。原来用游戏角色拍的四宫格**保留**，作为第三种模式。参考网站：he1zy.pages.dev（B 指定）。

- **单位**：JSON 里的坐标都是像素图的原始尺寸（下称「格」）。导出时乘 `export_scale = 4`。
- **画法**：相框背景、贴纸都是像素图，**只用最近邻放大**。照片按导出分辨率直接画，不像素化，选了 Pixel 滤镜的除外。
- **字**：照相亭导出的图**破例不用 Fusion Pixel**，用 `fonts/` 里的细字体，这是 B 定的 ins 风格。游戏画面里其他地方的字照旧。
- 版式坐标、相框列表、字体样式都在 `photobooth_v1_layout.json`。

## 一、文件

| 路径 | 说明 |
|---|---|
| `assets/photobooth/frames/<相框>/bg_<版式>.png` | 20 款相框 × 5 种版式的背景，原始尺寸 |
| `assets/photobooth/frames/g20_hello/overlay_<版式>_x4.png` | 「各国你好」文字底纹，已经是导出尺寸（×4），透明底 |
| `assets/photobooth/stickers/<主题>/sticker_XX.png` | 6 个主题的像素贴纸，共 51 个；最后一步「贴贴纸」也用这些 |
| `assets/photobooth/fonts/` | 6 个字体文件和授权（见第五节） |
| `code/photobooth_filters.js` | 10 种滤镜和 3 种效果，可以直接 import |
| `preview/` | 全部相框、各版式、3 种字体的预览（×2） |

## 二、版式（5 种）

| id | 名字 | 原始尺寸 | 照片格 | 照片比例 | 底部文字 |
|---|---|---|---|---|---|
| `strip4` | 竖条 4 格（主推） | 200×620 | 4 | 4:3 横 | 居中两行 |
| `strip3` | 竖条 3 格 | 200×484 | 3 | 4:3 横 | 居中两行 |
| `grid2x2` | 2×2 方格 | 376×330 | 4 | 4:3 横 | 居中两行 |
| `row4` | 横条 4 格 | 528×218 | 4 | 3:4 竖 | 第一行靠左，第二行靠右 |
| `instant` | 拍立得 | 216×268 | 1 | 1:1 | 居中两行 |

- `windows`：每格照片的 [x, y, w, h]。照片要**裁切填满**（cover），不要拉伸。
- `foot`：底部文字区的 [x, y, w, h]；`foot_mode` 是 `stack`（居中堆叠）或 `side`（左右分开）。

## 三、相框（20 款）

| 组 | id |
|---|---|
| 主题 6 款 | lantern 大红灯笼、goat 羊年咩咩、g20 G20 旅伴、fireworks 烟花夜空、porcelain 青花瓷、peach 桃花 |
| 纯色 3 款 | white、black、maroon |
| 波点 4 款 | dots_pink、dots_red、dots_navy、dots_mint |
| 蕾丝 2 款 | lace_pink、lace_cream（蕾丝圈已经按每种版式的照片格画好） |
| G20 hello | g20_hello |
| 方格纸 4 款 | grid_brown、grid_pink、grid_sage、grid_cream |

每款在 JSON 里有：
- `paper`：纸色。
- `text_color`：字的颜色。
- `default_style`：默认字体。
- `text_backing`：字后面垫底块的颜色；`null` 就不垫。
- `tag`：`#G20` 或 `null`。
- `stickers`：自动贴的 2 个贴纸。
- `bg`、`overlay`：各版式的图片路径。

**两款 G20 相框**（`g20`、`g20_hello`）都有 `#G20` 胶囊标签，这是 B 要的，用来一眼认出 G20 款。

## 四、合成顺序（导出时）

1. **背景**：`bg_<版式>.png` 最近邻放大 4 倍。
2. **文字底纹**：有 `overlay` 就叠上去（只有 g20_hello 有）。
3. **照片**：滤镜和效果先套在每张照片上，再裁切填满各自的 `windows × 4`。
4. **自动贴纸**（最近邻 ×4，可以压在照片上）：
   - 第 1 个贴在**第一张照片的右上角**：x = 照片右边 − 贴纸宽 + 5，y = 照片顶 − 5。
   - 第 2 个贴在**最后一张照片的左下角**：x = 照片左边 − 6，y = 照片底 − 贴纸高 + 6。
5. **字**（`styles`，大小、字距都以格为单位，乘 4）：
   - 字距 `tracking` 是字号的倍数，每个字之后加 `字号 × tracking`。
   - 两行之间空 `text_gap` = 3 格。
   - `stack`：整块文字在 `foot` 里上下、左右都居中；有 `tag` 时整块再往下移 6 格。
   - `side`：第一行左边距 12 格，第二行右边距 12 格，两行都按第一行上下居中。
6. **垫底块**：`text_backing` 不是 null 时，先在字后面画圆角矩形，再写字。
   - `stack`：宽 = 最宽那行 + 16 格；从第一行顶往上 4 格（有标签时 18 格）画到最后一行底往下 4 格；圆角 4 格。
   - `side`：每行各画一块，四周留 4 格。
7. **#G20 标签**：画在第一行上面 3 格。
   - 胶囊底色 = `text_color`，字色 #FFF8EC。
   - 字体 Poppins Medium 5.5 格；左右各留 4 格，上下各留 2 格。
8. **用户贴纸**：玩家在最后一步自己加的贴纸。

**三种字体**（玩家可以给任何相框换字体）

| id | 名字 | 第一行 | 第二行 |
|---|---|---|---|
| B | 花体 | `Nian Hao`，TeX Gyre Chorus，19 格 | `02 · 06 · 2027`，Poppins Light，5.4 格，字距 0.3 |
| C | 细宋 | `年好`，Noto Serif SC Light，12 格，字距 0.5 | `happy new year '27`，Lora Italic，6.5 格 |
| D | 手写 | `Nian Hao!`，Comic Relief Bold，15 格，字距 0.12 | 无 |

字体要先用 `FontFace` 载入，等 `document.fonts.ready` 以后再画，不然第一次导出会用到系统字体。Noto Serif SC 只留了 `年好新春快乐恭喜发财羊年大吉` 和英文字母，要加字得重新做子集。

## 五、滤镜和效果 `code/photobooth_filters.js`

- `FILTERS`：10 种。
  - Original、Soft、B&W、K-film、Warm film、Vintage
  - Lantern（红金）、Night Fair（蓝紫）、Peach（粉）、Pixel（像素）
- `applyFilter(canvas, id, intensity)`：强度 0–1，B 定默认 1，界面上给一个滑杆。
- 效果：`grain(canvas, 0.05)` 颗粒、`vignette(canvas, 0.35)` 暗角、`lightLeak(canvas)` 漏光。每张照片都要套，先套滤镜再加效果。
- 数值照 B 看过的预览。Pixel 的 JS 版用每个通道 6 阶代替预览里的 28 色量化，看起来差不多，速度快很多。

## 六、流程

1. **选模式**：
   - 开相机：`getUserMedia`，前置镜头，预览画面镜像，存下来的照片不镜像。
   - 上传照片：`<input type=file accept=image/* multiple>`。
   - 游戏角色：原来的四宫格，不变。
2. **选版式和倒数**：倒数可以选关、3、5、10 秒，默认 3 秒。
3. **拍照**：自动连拍到格数满，每张之间停 1.5 秒；拍完可以单张重拍。
4. **选相框和字体**：相框做成横向滑动的缩略图，字体用三个按钮切换。
5. **选滤镜**：可以整组套同一个，也可以每张分别选；强度用滑杆；颗粒、暗角、漏光三个开关。
6. **贴贴纸**：从 `stickers/` 里选，可以拖动，不能旋转，保持像素整齐。
7. **下载**：PNG，导出尺寸 = 版式尺寸 × 4（竖条 4 格是 800×2480）。

**隐私**：
- 页面上写明「Camera access is just for this session. Your photos stay on this device.」。
- 照片不上传、不存 localStorage。
- 离开页面时要 `track.stop()` 关掉相机。

## 七、来源

- **主题零件**：B 用 ChatGPT 生成 6 个主题的零件表和底纹，我们抠图、统一像素、重排成可以无缝重复的底纹，并调淡。要记进 AI 使用记录。
- **程序画的相框**：纯色、波点、蕾丝、方格纸，还有 G20 hello 的文字底纹。
- **字体授权**：全部可以免费商用。
  - SIL OFL：Lora、Poppins、Comic Relief、Noto Serif SC。
  - GUST Font License：TeX Gyre Chorus。
- **预览**：只用灰色人形占位图。B 拍的真人照片只用来做滤镜试看，**没有放进这个包**。

v1 · 2026-12-22
