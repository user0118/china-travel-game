# 音频素材清单（C 整理，2026-12-16）

本文件夹里的音频都来自下表的网站。「建议音量」是按响度算出来的 Phaser `volume` 参考值，目的是让各条听起来差不多响，实际以试听为准。

许可：
- **Pixabay Content License**：免费使用，不强制署名，可以剪辑；但不能原样单独出售或分发。仓库保持私有，不要单独公开这些 MP3。
- **CC BY 4.0（Freesound，鞭炮声）**：**必须署名**。版权页写：Firecracker sound by designerschoice (Freesound), CC BY 4.0。
- **CC0（OpenGameArt）**：无限制，版权页照样注明来源。

## 背景音乐（整首，可循环）

| 文件 | 建议用在 | 曲名 / 作者 | 来源 | 许可 | 时长 | 建议音量 |
|---|---|---|---|---|---|---|
| bgm_nianyefan.mp3 | 年夜饭、尾声 | Chinese Lunar New Year / ViacheslavStarostin | https://pixabay.com/music/china-chinese-lunar-new-year-465871/ | Pixabay | 2:51 | 0.25 |
| bgm_miaohui.mp3 | 庙会、灯会 | Lunar Chinese New Year Music / STAROSTIN | https://pixabay.com/music/adventure-lunar-chinese-new-year-music-284432/ | Pixabay | 2:54 | 0.25 |
| bgm_gongxifacai.mp3 | 待定 | Gong Xi Fa Cai / FASSounds | https://pixabay.com/music/china-gong-xi-fa-cai-chinese-new-year-music-280691/ | Pixabay | 1:57 | 0.25 |

⚠️ bgm_gongxifacai：用之前先试听，确认旋律不是刘德华《恭喜发财》。如果是，就不能用，直接删掉这个文件。

## 序章刷抖音（每条 10 秒）

每条都从原曲里截了 10 秒：跳过开头的静音或弱前奏，从主旋律进来的地方开始。切点没有淡入淡出，代码里建议加 0.3 秒淡出（`this.tweens.add({targets: sound, volume: 0, duration: 300})`）。

| 文件 | 抖音内容 | 曲名 / 作者 | 来源 | 截取 | 建议音量 |
|---|---|---|---|---|---|
| reel_p01.mp3 | 喝茶 very Chinese time | Bamboo, Chinese Lo-Fi / MVNoCopyrightMusic | https://pixabay.com/music/lofi-bamboo-chinese-lo-fi-602005/ | 0:01.5 起 | 0.81 |
| reel_p02.mp3 | 免签要结束了（谣言） | Breaking News - News / NastelBom | https://pixabay.com/music/main-title-breaking-news-news-629327/ | 0:01 起 | 0.62 |
| reel_p03.mp3 | 100% 无现金 | Technology Upbeat / The_Mountain | https://pixabay.com/music/corporate-technology-upbeat-199140/ | 0:02 起 | 0.62 |
| reel_p04.mp3 | 店全关一周，囤零食 | Summer Motivation / The_Mountain | https://pixabay.com/music/solo-piano-summer-motivation-444129/ | 0:00.5 起 | 0.72 |
| reel_p05.mp3 | 只能叫 Chinese New Year | Chinese New Year / StudioKolomna | https://pixabay.com/music/china-chinese-new-year-468916/ | 0:08.5 起 | 0.47 |
| reel_p06.mp3 | 火车票只能窗口买 | City Travel Vlog Music - Kora City Groove / OpenMindAudio | https://pixabay.com/music/upbeat-city-travel-vlog-music-kora-city-groove-628331/ | 0:03 起 | 0.68 |
| reel_p07.mp3 | 庙会年前就开 | Chinese Holidays / Diamond_Tunes | https://pixabay.com/music/china-chinese-holidays-165721/ | 0:01.5 起 | 0.41 |
| reel_p08.mp3 | 公共场所什么都能拍 | Travel Vlog / BLESKSOUND | https://pixabay.com/music/beats-travel-vlog-297665/ | 0:00 起 | 0.45 |
| reel_p09.mp3 | 年夜饭不用订 | Cooking Vlog / The_Mountain | https://pixabay.com/music/instrumental-cooking-vlog-633371/ | 0:00 起 | 0.77 |
| （p10 用 sfx_firecracker.mp3） | 鞭炮放一整夜 | 见音效表 | | | 0.60 |
| reel_p11.mp3 | 客人必须给红包 | Inspire Motivational Cute Smile Acoustic Pizzicato Music / REDproductions | https://pixabay.com/music/happy-childrens-tunes-inspire-motivational-cute-smile-acoustic-pizzicato-music-130544/ | 0:00.5 起 | 0.70 |
| reel_p12.mp3 | 羊年要来了 | Chinese New Year / Tatamusic | https://pixabay.com/music/china-chinese-new-year-482388/ | 0:00.5 起 | 0.84 |

## 音效

| 文件 | 用在哪里 | 名称 / 作者 | 来源 | 许可 | 时长 | 建议音量 |
|---|---|---|---|---|---|---|
| sfx_swipe.mp3 | 刷抖音往下划 | Quick Swipe / DRAGON-STUDIO | https://pixabay.com/sound-effects/film-special-effects-quick-swipe-405450/ | Pixabay | 1.0 s | 0.50 |
| sfx_cabin_engine.mp3 | 机舱引擎背景（循环） | Airplane inside cabin engine sound / greatnessdon | https://pixabay.com/sound-effects/film-special-effects-airplane-inside-cabin-engine-sound-calm-airplane-ambienc-630924/ | Pixabay | 20 s（原 0:46，截 0:05–0:25） | 0.38 |
| sfx_cabin_chime.mp3 | 机舱广播前叮咚 | airplane-chime / saboteurcomics | https://pixabay.com/sound-effects/airplane-chime-466924/ | Pixabay | 2.4 s | 0.66 |
| sfx_footsteps.mp3 | 空乘走过 | 01-24 Footsteps, Rug, Slippers, Slow Pace / freesound_community | https://pixabay.com/sound-effects/film-special-effects-01-24-footsteps-rug-slippers-slow-pace-73912/ | Pixabay | 8 s（原 0:29） | 1.0（原声很轻） |
| sfx_card_flip.wav | 生肖卡翻开 | level_up.wav / FrogPog | https://opengameart.org/content/chiptune-sfx-pack | CC0 | 0.95 s | 1.0 |
| sfx_correct.wav | 揭晓：答对 | level_passed.wav / FrogPog | https://opengameart.org/content/chiptune-sfx-pack | CC0 | 1.5 s | 1.0 |
| sfx_wrong.wav | 揭晓：答错 | fail.wav / FrogPog | https://opengameart.org/content/chiptune-sfx-pack | CC0 | 0.36 s | 1.0 |
| sfx_train_interior.mp3 | 高铁车厢（循环） | 020215_Riding Train interior recording / freesound_community | https://pixabay.com/sound-effects/city-020215-riding-train-interior-recording-64643/ | Pixabay | 20 s（原 1:06，截 0:05–0:25） | 1.0 |
| sfx_subway_doors.mp3 | 地铁车门 | subway doors / freesound_community | https://pixabay.com/sound-effects/city-subway-doors-45701/ | Pixabay | 4.2 s | 0.56 |
| sfx_stamp.mp3 | 盖章 | Stamp (102627) / freesound_community | https://pixabay.com/sound-effects/film-special-effects-stamp-102627/ | Pixabay | 0.6 s | 0.97 |
| sfx_bonk.mp3 | 咩咩敲头 | Bonk Sound effect / freesound_community | https://pixabay.com/sound-effects/film-special-effects-bonk-sound-effect-36055/ | Pixabay | 2.1 s | 0.81 |
| sfx_mimi_baa.mp3 | 咩咩叫声 | Small SHEEP / Stu9 | https://pixabay.com/sound-effects/nature-small-sheep-352868/ | Pixabay | 0.9 s | 0.68 |
| sfx_pay_success.mp3 | 付款成功 | Ding~ / u_31vnwfmzt6 | https://pixabay.com/sound-effects/film-special-effects-ding-126626/ | Pixabay | 1.1 s | 1.0（原声偏轻） |
| sfx_firecracker.mp3 | 序章 p10「鞭炮放一整夜」+ 潮汕放鞭炮 | CU_Firecracker Sizzling, Crackling / designerschoice | https://freesound.org/people/designerschoice/sounds/807533/ | **CC BY 4.0，必须署名** | 10 s（原 0:35，截最密集的 0:23.5–0:33.5） | 0.60 |

## 候选里怎么挑的

- **盖章**：选 102627，不选 81635 和 traditional stamp。三个里它起音最缓（约 36 毫秒，81635 约 10 毫秒），峰值也最低，最符合「更温和」。
- **咩咩叫声**：选 Small SHEEP。只有一声，0.9 秒，适合反复触发；baby lamb 有 9 秒，连叫好几声。
- **付款成功**：选 Ding~。一声清脆的「叮」，1 秒，最像手机付款提示；Get Coin 和 success 更像游戏奖励音，Glockenspiel 偏长。
- **潮汕放鞭炮**：用 designerschoice 的鞭炮串声，不用 OpenGameArt 的 25 个 bang 音效包。那个包是单声爆炸和烟花，不是连串鞭炮，还要下 1.4 MB 的压缩包。

## 备注

- 鞭炮声用的是 Freesound 的高音质试听版（MP3），因为原始 WAV 文件要登录才能下载。许可不变。
- 3 首 BGM 是原始 256 kbps MP3，每首 3.6–5.4 MB。如果网页加载太慢，可以压到 128 kbps 再替换。
