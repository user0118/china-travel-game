# hsr2_bj_cd_v2：北京 → 成都 二等座夜车（2026-12-17）

**替换 hsr2_bj_cd_v1**：v1 把二等座做成白天出发、傍晚到，是错的。正确的是**晚上出发，坐着过一夜，第二天清晨到**。v1 整包作废，仓库里的 `beijing_v2.2/transit/hsr2_bj_cd/` 整个文件夹删掉，换成这个包里的。

## 放哪里
解压后把 `transit/hsr2_bj_cd/` 放进 `assets/beijing_v2.2/transit/`。

## 四段

| 段 | 画面 | 用的图 |
|---|---|---|
| ① 上车 | 丰台站站台・夜 | **直接用动卧的** `b32_v2/b32v2_platform_beijing.png`，走法也一样 |
| ② 车上（夜） | 二等座车厢，灯调暗，窗外灯光往后跑 | `hsr2_carriage_night_glassless.png` + `hsr2_carriage_night_fg_armrests.png` |
| ③ 车上（清晨） | 天刚亮，窗外有雾和山 | `hsr2_carriage_dawn_bg.png` + `hsr2_carriage_dawn_fg_armrests.png` |
| ④ 下车 | 成都东站站台・清晨 | **直接用动卧的** `b32_v2/b32v2_platform_chengdu.png`，走法也一样 |

跟动卧的对比：动卧是躺着睡一晚（包厢夜 → 晨），二等座是坐着熬一晚（车厢夜 → 晨）。

## 夜里的窗外（代码做）
- 窗玻璃已经挖空。最底层先铺 `#0E142C`，在上面画往左跑的灯点和电线杆影子，**数值跟动卧完全一样**，再叠车厢。
- v1 的隧道效果不用了。

## 坐姿
位置照上海高铁 `hsr_in_v2.seat`，坐姿图用 `shanghai_v1.2/sprites/` 那套。夜里 `setTint(0xC8CEE2)`，清晨 `setTint(0xFFF0DC)`。车厢每秒往下晃 1 px。

## 预览（不进仓库）
- `preview/HSR2N_night_x2.gif`：夜里，窗外灯光往后跑
- `preview/HSR2N_dawn_x2.png`：清晨

数值都在 `hsr2_bj_cd_v2_layout.json`。
