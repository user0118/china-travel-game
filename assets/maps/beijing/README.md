# 北京春联摊主（B-12）+ 北京地图坐标更新

B 验收通过（2026-11-28）。

## 春联摊主 `npc_bj_couplet_vendor.png`

- **取代旧的 `npc_bj_temple_vendor.png`（糖葫芦摊主，作废）。**
- 女，芥末黄毛线帽，砖红羽绒服 + 米色围裙，两手在胸前横着展开一条春联。
- 128 × 48：横排 4 帧，每帧 32 × 48（站立 → 下沉 1 px → 站立 → 眨眼），frameRate 3，repeat -1。脚底在第 45 行，origin (0.5, 1)。
- 放在 `assets/npc/`。

```js
this.load.spritesheet('npc_bj_couplet_vendor', 'assets/npc/npc_bj_couplet_vendor.png', { frameWidth: 32, frameHeight: 48 });
```

## 北京地图坐标更新

- `bj_street_layout.json` 里的春联摊主站位改成 **(64, 366)**，站在彩旗下方，不会被前景彩旗挡住。
- 请用本包的 `bj_street_layout.json` 覆盖 `assets/maps/` 里的旧文件。
- `README_map_beijing.md` 是更新后的北京地图说明，覆盖 `assets/maps/README.md`。
