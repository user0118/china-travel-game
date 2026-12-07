# 序章 · #ChinaTravel 刷帖手机界面 v1（负责人 B）

## 这是什么

序章是第一人称视角：玩家在房间里拿着手机刷 #ChinaTravel 短视频（reels 竖屏样式）。

- 一共 12 条帖子（pr-p01 到 pr-p12）。其中 10 条带"说法"，玩家点收藏后，这条说法进入「To check」清单。
- 第 12 条刷完后打开清单，清单底部按钮「Create my traveler」进入捏人。

画布 640×360，整数放大，不用 setScale。图里没有任何文字，文字全部由代码用 Fusion Pixel 写，坐标在 `prologue_reels_layout.json`。

## 和之前讨论的差异

- **刷帖样式改为 reels**，不用小红书样式，因为外国玩家更熟悉竖屏短视频。界面不使用任何真实平台的 logo 或名字。
- **玩家不出镜**。最早画了坐在床上的玩家，B 觉得吓人，所以改成第一人称，只画拿手机的手，手机居中。
- **手部描自 B 给的 Gemini 参考图**，再按像素风上色。指甲按 B 的要求去掉了。拇指盖住底部导航最右的个人图标，这是有意为之。
- **手有 5 种肤色**，命名和 player_pack 一致：light、light_medium、medium、tan、deep。序章时还没捏人，默认用 medium；如果之后想在别处重用这个画面（比如梦境场景 6），就换成玩家选的肤色。
- **sh-q2 已改成反向说法**："中国 100% 无现金，不用带现金"。这和 v3.1 资料库一致。
- **第 12 条是舞狮羊**，羊戴的是中国结，没有画圣诞帽，也没有用咩咩。
- **配乐只写「Original sound」**。等 C 找到来源之后才能填歌名，不写歌词。

## 文件

| 文件 | 尺寸 | 说明 |
|---|---|---|
| room_bg.png | 640×360 | 房间背景（窗、台灯、床、地图、串灯），已压暗，用来衬托手机 |
| hand_back_<tone>.png | 640×360 | 手机后面露出的指尖，层 1 |
| hand_front_<tone>.png | 640×360 | 拇指、手掌和袖子，层 4，盖在手机上 |
| phone_body.png | 216×352 | 手机外壳，屏幕位置透明 |
| reels_chrome.png | 200×336 | 屏幕 UI 框架：顶栏、刘海、底栏、文案阴影、进度条；视频区透明 |
| reels/reel_01..12_*.png | 200×268 | 12 条视频画面，放在屏幕 y=36 |
| icon_heart(_filled) / comment / share / bookmark(_filled) / music_note | 16×16 等 | 右侧按钮（带 1px 阴影） |
| avatar_sheet_24_plus.png | 6 帧 24×28 | 右侧作者头像（带 + 号） |
| avatar_sheet_16.png | 6 帧 16×16 | 文案区作者头像 |
| toast_9slice.png + icon_check_circle.png | 9-slice（6） | 收藏后的提示条 |
| checklist_bg.png | 200×336 | 「To check」清单背景 |
| row_9slice.png | 9-slice（4） | 清单行，184×28 |
| thumb_sheet_24.png | 10 帧 24×24 | 清单缩略图，顺序见 JSON |
| icon_checkbox(_ticked).png | 12×12 | 清单勾选框 |
| btn_red_9slice.png | 9-slice（5） | 「Create my traveler」按钮 |
| preview/ | — | 合成预览（640 原尺寸和 ×2）、12 条帖子总览、肤色对比 |

## 分层（从下到上）

1. room_bg (0,0)
2. hand_back_<tone> (0,0)
3. 屏幕容器 (220,12)，200×336，圆角 r=10 遮罩。里面依次放视频 → reels_chrome → 图标、文字 → toast
4. phone_body (212,4)
5. hand_front_<tone> (0,0)

## 交互

- 上滑、滚轮或方向键切到下一条：视频区上移 268px，约 200ms。
- 点收藏：图标换成 filled，显示 toast 约 1.2 秒，对应说法加入清单。
- 心形可以点亮，只是装饰，计数可以 +1。
- 第 12 条之后打开清单，只列出已收藏的说法。列表超过 8 行时可以拖动或用滚轮滚动。勾选框留给后期玩家查证后打勾，结局报告也会复用这张清单。

## 对比度（都 ≥ 4.5）

| 组合 | 对比度 |
|---|---|
| 奶白/顶栏 | 10.0 |
| 未选 tab #B2A48E/顶栏 | 5.0 |
| 话题蓝/文案阴影 | 7.7 |
| 文案/阴影 | 13.0 |
| 清单行文字 | 10.7 |
| 按钮文字 | 4.9 |
| 标题/绿底 | 6.8 |

没有用红色表示失败。按钮的红色是春节色，不是错误提示。

## Phaser 示例

```js
const S = {x:220, y:12};
this.add.image(0,0,'room_bg').setOrigin(0);
this.add.image(0,0,`hand_back_${tone}`).setOrigin(0);
const screen = this.add.container(S.x, S.y);
const m = this.make.graphics().fillRoundedRect(S.x,S.y,200,336,10);
screen.setMask(m.createGeometryMask());
const video = this.add.image(0,36,'reel_02_visa').setOrigin(0);
screen.add([video, this.add.image(0,0,'reels_chrome').setOrigin(0)]);
// 文字：this.add.text(x, y, str, {fontFamily:'FusionPixel', fontSize:'12px'})
this.add.image(212,4,'phone_body').setOrigin(0);
this.add.image(0,0,`hand_front_${tone}`).setOrigin(0);
```

## 来源与规范

- 房间和手部根据 B 用 Gemini 生成的参考图重绘，整体风格参考 ChatGPT 风格图。没有使用 VectoRaith 素材，也没有把它喂给 AI。
- 帖子文案由团队改写，作者名全部是泛称（如 "Solo traveler"），不是真实用户名。
- 没有真实平台的 logo 或界面，也没有任何真实账号信息。
- 帖子评论区的 Y 码待 A、C 补充。

v1 · 2026-12-07
