# NPC 素材（B 验收通过）

## 上海（2026-11-25）
| 文件 | 角色 |
|---|---|
| npc_sh_airport_staff.png | 机场服务台员工（女，丸子头 + 红发圈，藏青马甲、红领巾蝴蝶结、挂绳工牌） |
| npc_sh_shop_clerk.png | 商店店员（男，赤陶围裙、口袋红中国结） |

## 北京、西安（2026-11-26）
| 文件 | 角色 |
|---|---|
| npc_bj_ticket_helper.png | 车站购票协助员（男，眼镜，炭灰外套、金臂章、挂绳工牌） |
| npc_bj_temple_vendor.png | 庙会糖葫芦摊主（女，芥末黄毛线帽，砖红羽绒服 + 米色围裙，右手握糖葫芦） |
| npc_xa_metro_staff.png | 地铁站务员（男，寸头，荧光橙反光背心、对讲机） |
| npc_xa_driver.png | 网约车司机（男，灰紫冲锋衣，左手拎车钥匙） |

- 每张 128 × 48：横排 4 帧，每帧 32 × 48（只有正面，不做四方向行走）。
- 帧顺序：站立 → 放松下沉 1 px → 站立 → 眨眼。建议 frameRate 3，repeat -1。
- 脚底基线和玩家、咩咩一致（第 45 行）。摊主右手的糖葫芦竹签向上伸到第 20 行，右侧到 x = 29，都在 32 × 48 范围内。
- Phaser：this.load.spritesheet('npc_bj_ticket_helper', 'assets/npc/npc_bj_ticket_helper.png', {frameWidth:32, frameHeight:48})
- NPC 的 id、台词、任务内容等 11/30 名单（D06）确定后再对接。
