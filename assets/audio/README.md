## 背景音乐

- bgm_nianyefan.mp3：传统器乐，喜庆，用在年夜饭和尾声
- bgm_miaohui.mp3：传统旋律加现代节拍，用在庙会和灯会

## 序章刷抖音（每条 10 秒）

- reel_p01.mp3：中国风 lo-fi，配喝茶
- reel_p02.mp3：新闻快讯片头，配免签谣言
- reel_p03.mp3：科技感轻快节奏，配无现金
- reel_p04.mp3：钢琴，配店全关一周
- reel_p05.mp3：中国新年音乐，配 Chinese New Year 叫法
- reel_p06.mp3：城市旅行 vlog 节奏，配火车票
- reel_p07.mp3：节日民乐，配庙会
- reel_p08.mp3：旅行 vlog 鼓点，配公共场所拍照
- reel_p09.mp3：做饭 vlog 轻音乐，配年夜饭
- p10 用 sfx_firecracker.mp3：一串鞭炮声，配鞭炮放一整夜
- reel_p11.mp3：俏皮拨弦，配红包
- reel_p12.mp3：中国新年音乐，配羊年

## 音效

- sfx_swipe.mp3：手指往上划的「唰」，刷抖音翻下一条
- sfx_cabin_engine.mp3：飞机机舱里低沉的引擎声，可循环
- sfx_cabin_chime.mp3：机舱广播前的「叮咚」
- sfx_footsteps.mp3：穿拖鞋在地毯上慢慢走，空乘走过
- sfx_card_flip.wav：8-bit 升级音，生肖卡翻开
- sfx_correct.wav：8-bit 过关音，答对
- sfx_wrong.wav：8-bit 失败音，答错
- sfx_train_interior.mp3：高铁车厢里行驶的声音，可循环
- sfx_subway_doors.mp3：地铁开关门
- sfx_stamp.mp3：盖章的「咚」，比较轻
- sfx_bonk.mp3：卡通敲头的「咚」，咩咩敲头
- sfx_mimi_baa.mp3：一声短短的小羊「咩」
- sfx_pay_success.mp3：一声清脆的「叮」，付款成功
- sfx_firecracker.mp3：一串鞭炮噼里啪啦，用在序章 p10 和潮汕放鞭炮

## 配音

- vo_xinniankuaile.mp3：新年快乐
- vo_bula.mp3：不辣
- vo_hulu.mp3：葫芦
- vo_fulu.mp3：福禄
- vo_gongxifacai.mp3：恭喜发财
- vo_xinnianhao.mp3：新年好
- vo_dajidali.mp3：大吉大利

鞭炮声必须在版权页署名 designerschoice（Freesound，CC BY 4.0）。

## 接进游戏的位置（A，12/16）

程序在 `src/audio.js`，音量按响度统一调过。

- 背景音乐：庙会曲用在豫园、北京庙会和年货街、成都庙会和灯会、新年庙会小游戏大厅；年夜饭曲用在成都餐厅、潮汕全章和尾声早上；尾声英歌巡游用英歌鼓乐 street_parade。
- 《恭喜发财》bgm_gongxifacai 已删除：原曲有版权，不能用。
- 环境声：机舱引擎（序章飞机上、飞往潮汕）、高铁车厢（地铁里、坐火车的地图过场）。
- 序章 12 条短视频各放自己的配乐，划一下有「唰」；第 10 条放鞭炮声。
- 潮汕章没有放鞭炮声：游戏里写的是「这个区禁放」，放了会自相矛盾。
- 音效：机舱叮咚、空乘脚步、生肖卡翻开、答对 / 答错、所有盖章、付款成功（付款和 12306）、咩咩敲头（咩 + 咚）。
- 配音：拜年话卡打开时念一遍，点 Play 再念（恭喜发财、新年好）；成都教「不辣」；葫芦 → 福禄；拿到城市徽章念「大吉大利」；结局报告念「新年快乐」。

## 来源（版权页）

开始界面「设置 → Credits」里列了：Pixabay（音乐和大部分音效）、Freesound designerschoice 的鞭炮声（CC BY 4.0，必须署名）、OpenGameArt（CC0 的三个 8-bit 音效）、剪映文本朗读（配音）。
