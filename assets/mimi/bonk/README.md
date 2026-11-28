# 咩咩"顶头"动画包（B-24）

## 触发逻辑（脚本）
- 第一次点错：咩咩用头顶玩家一下（BONK! + 玩家头上冒星星），配一句吐槽。不扣分，不重开。
- 第二次点错：直接高亮正确按钮（不播顶头）。

## 文件
| 文件 | 尺寸 | 说明 |
|---|---|---|
| mimi_bonk_left_sheet.png | 128×48，4 帧×32×48 | 咩咩朝左（从玩家右边冲过来） |
| mimi_bonk_right_sheet.png | 128×48 | 朝右（从玩家左边冲过来），已翻好 |
| bonk_stars_sheet.png | 128×16，4 帧×32×16 | 玩家头上转圈的 3 颗星，循环播放 |
| bonk_text.png | 40×12 | "BONK!" 字样（图，不是字体） |
| bonk_impact_sheet.png | 32×16，2 帧×16×16 | 撞击线，两帧一小一大 |
| player_hit_face_{skin}.png | 32×48 ×5 | 玩家被顶表情覆盖图，skin = light / light_medium / medium / tan / deep |
| demo_bonk.gif | — | 效果演示 |

## 咩咩帧与时间
0 蓄力 300 ms → 1 冲刺 每帧 100 ms，边播边向玩家移动（速度自己调）→ 2 顶到 250 ms（此时触发特效）→ 3 站回来（停住，接"说话"动画念吐槽）。

## 特效叠放（都盖在最上层）
- 被顶表情：顶到那一刻，把 player_hit_face_{玩家肤色}.png 盖在玩家 sprite 上（同位置同尺寸），约 1.5–2 s 后移走。只对玩家朝下站立那一帧（pack 第 0 帧）。
- 星星：32×16，放在玩家 sprite 正上方，x 与玩家 sprite 左边对齐，y = 玩家 sprite 顶边 − 6；4 帧每帧 150 ms 循环，约 2 s。
- BONK!：40×12，水平居中在玩家头顶上方，y = 玩家 sprite 顶边 − 18；可以做 scale 弹一下再淡出。
- 撞击线：16×16，中心放在咩咩鼻尖前，只播 2 帧（各 150 ms）。
- 玩家被顶时往后退 4 px（咩咩在右边就往左退），再慢慢回位。

## Phaser 3 示例（思路，坐标按实际调）
```js
// preload
this.load.spritesheet('mimi_bonk_l','assets/mimi/mimi_bonk_left_sheet.png',{frameWidth:32,frameHeight:48});
this.load.spritesheet('mimi_bonk_r','assets/mimi/mimi_bonk_right_sheet.png',{frameWidth:32,frameHeight:48});
this.load.spritesheet('bonk_stars','assets/fx/bonk_stars_sheet.png',{frameWidth:32,frameHeight:16});
this.load.spritesheet('bonk_impact','assets/fx/bonk_impact_sheet.png',{frameWidth:16,frameHeight:16});
this.load.image('bonk_text','assets/fx/bonk_text.png');
this.load.image('hit_'+skin,'assets/fx/player_hit_face_'+skin+'.png');
// create
this.anims.create({key:'stars',frames:this.anims.generateFrameNumbers('bonk_stars'),frameRate:7,repeat:-1});
// 顶头：咩咩从右边冲来（朝左），顶到后触发特效
mimi.setTexture('mimi_bonk_l',0);                       // 蓄力 300ms
this.time.delayedCall(300,()=>{ mimi.setFrame(1);
  this.tweens.add({targets:mimi,x:player.x+22,duration:400,onComplete:()=>{
    mimi.setFrame(2);
    const hit=this.add.image(player.x,player.y,'hit_'+skin).setOrigin(player.originX,player.originY).setDepth(100);
    const top=player.y-player.displayHeight*player.originY;
    const st=this.add.sprite(player.x,top-6,'bonk_stars').play('stars').setOrigin(player.originX,0).setDepth(101);
    const tx=this.add.image(player.x,top-18,'bonk_text').setDepth(101);
    this.time.delayedCall(250,()=>mimi.setFrame(3));
    this.time.delayedCall(2000,()=>{hit.destroy();st.destroy();tx.destroy();});
  }});});
```

## 测试
1. 第一次点错：播放顶头，不扣分、不重开；2. 第二次点错：高亮正确按钮、不播顶头；3. 五种肤色的覆盖图都试一遍；4. 咩咩从左、从右来都试一遍；5. 星星循环，特效结束后全部销毁，无残留。
