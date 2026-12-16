# hsr2_bj_cd_v1：北京 → 成都 二等座过场（2026-12-16）

**单独的小包，不用换北京包。** 解压后把 `transit/hsr2_bj_cd/` 整个文件夹放进现有的 `assets/beijing_v2.2/transit/` 里，路径就是 `beijing_v2.2/transit/hsr2_bj_cd/…`。之前发的 `beijing_v2.3.zip` 不用管。


玩家在北京选交通时，选「高级动卧」走原来的 `b32_v2`；选「二等座」走这条。两条刚好对比：动卧是夜里睡一觉、清晨到；二等座是白天坐一整天、傍晚到。

| 段 | 底图 | 说明 |
|---|---|---|
| ① 北京站站台・早上 | `hsr2_platform_beijing_morning.png` | 动卧站台改成早上，构图不变，**走路数值照 `b32_v2.platform_beijing`** |
| ② 二等座车厢・下午 | `hsr2_carriage_bg.png` + `hsr2_carriage_fg_armrests.png` | 上海高铁车厢改的：窗外换成山、雾、梯田、竹子，行李架多了红色礼物袋。**坐姿数值照上海包 `hsr_in_v2.seat`**，坐姿图用 `shanghai_v1.2/sprites/` 那套，`setTint(0xFFF8F0)` |
| ③ 成都东站站台・傍晚 | `hsr2_platform_chengdu_evening.png` | 动卧成都站台改成傍晚，**走路数值照 `b32_v2.platform_chengdu`** |

### 隧道（代码做）
- `hsr2_carriage_window_mask.png`：白色 = 窗玻璃，已避开座椅和后排乘客的头。
- 用它在 bg 之上、玩家和咩咩之下盖一层 `#0E142C`：进车厢 2.5 秒后淡入 0.3 s → 全黑 1.5 s → 淡出 0.3 s，只进一次。
- 变黑时全画面再盖 10% 黑，出隧道拿掉。
- 车厢每秒往下晃 1 px，跟动卧一样。

### 预览（不进仓库）
- `preview/HSR2_seated_x2.png`：车厢里坐着的样子
- `preview/HSR2_tunnel_x2.gif`：进隧道
- `preview/HSR2_three.png`：三段并排

数值都在 `hsr2_bj_cd_v1_layout.json`。
