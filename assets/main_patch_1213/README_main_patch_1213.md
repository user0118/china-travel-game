# 主线补丁 main_patch_1213（2026-12-13，B 验收通过）

两样东西，都接在主线里。画布 640×360，整数倍放大。**图里没有字**，字按 `main_patch_1213_layout.json` 用 Fusion Pixel 写。

## 一、HUD 手册按钮和提示条（`hud/`）

| 文件 | 内容 |
|---|---|
| `hud_journal_btn.png` / `_hover.png` | 右上角的手册按钮，30×30，放在 (602, 10)。外框取自北京 HUD 日期框的两端，中间一本小红书。指上去米色变浅金 |
| `hud_journal_new_dot.png` | 有新内容时的小红点，放在 (625, 8) |
| `toast_open_0` ～ `toast_open_5.png` | 提示条展开的 6 帧，宽 30 → 178 |

- 提示条是**按钮本身往左长出来**：右边对齐不动（右缘 x = 632），小书留在右端。
- 动画：
  - 展开 6 帧，每帧 40 ms。
  - 停 1.6 秒，只有完全展开时写两行字。
  - 再倒着收回，收完显示红点。
- 什么时候弹：服务卡按「Save to handbook」、学会一句中文、核查完一条说法。
- 手册本身见 `journal_v1`（已交）。

## 二、上海服务卡 sh-c2：豫园站即买即退（`ui/service_sh_c2.png`）

- 版式跟北京 `service_bj_c1` 一样（标题两行 + 4 步 + 提醒两行 + 出处两行），只换了 4 个图标。
- 文字见 JSON 的 `service_sh_c2.texts`，已按 12/12 交接文档更正：即买即退只是先预付税款，28 天内离境、在海关验核。
- 咩咩的位置跟 `service_bj_c1` 一样。

## 三、预览（`preview/`，只给人看，不进仓库）

- `preview_hud_journal_x2.png`
- `preview_hud_toast_open_x2.png`
- `hud_toast_slide_x2.gif`
- `hud_journal_btn_states_x6.png`
- `preview_service_sh_c2_x2.png`
