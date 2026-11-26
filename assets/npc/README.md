# 上海 NPC 素材（B 验收通过）

| 文件 | 角色 | 肤色 / 发色 |
|---|---|---|
| npc_sh_airport_staff.png | 机场服务台员工（女，丸子头，藏青马甲、红领巾蝴蝶结、挂绳工牌） | 浅中 / 深棕 |
| npc_sh_shop_clerk.png | 商店店员（男，短发，赤陶围裙、口袋红中国结） | 中等 / 深棕 |

- 每张 128 × 48：横排 4 帧，每帧 32 × 48（只有正面，不做四方向行走）。
- 帧顺序：站立 → 放松下沉 1 px → 站立 → 眨眼。建议 frameRate 3，repeat -1。
- 脚底基线和玩家、咩咩一致（第 45 行）。
- Phaser：this.load.spritesheet('npc_sh_airport_staff', 'assets/npc/npc_sh_airport_staff.png', {frameWidth:32, frameHeight:48})
- NPC 的 id、台词、任务内容等 11/30 名单（D06）确定后再对接。
