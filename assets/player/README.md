# 玩家角色素材包（《年好！》）

- 435 张 Sprite Sheet：`player_{发型}_{发色}_{肤色}_{外套}.png`；头巾的发色位置固定写 `none`。
- 每张 128 × 192，每帧 32 × 48，背景透明；4 行依次为朝下、朝左、朝右、朝上，每行 4 帧，每帧 200 ms。
- 停下时用的帧：朝下 1、朝左 5、朝右 9、朝上 13（双脚并拢）。
- 所有选项、默认值和帧信息：`player_manifest.json`。
- 发型 short / buzz / sidepart / long / curly / locs / bun / hijab（寸头、侧分、短脏辫 2026-11-25 新增）；发色 black / darkbrown / goldbrown / auburn；
  肤色 light / light_medium / medium / tan / deep；外套 coral / rose / lavender。
- 默认：short + darkbrown + medium + coral。
- Phaser 3 接入代码与在线试穿：见「玩家换装测试」页面 https://claude.ai/artifact/BVGssemHSDJnPWgPhHGif8
- 素材由 Claude 用代码绘制（tools/build_player_pack.py 可重新生成），组员 B 验收。
