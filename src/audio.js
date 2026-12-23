// 声音：背景音乐、环境声、音效、配音（C 12/16 的 assets/audio/）
// - 大文件（背景音乐、环境声、序章短视频配乐）用到时才下载；小音效在开机时一起下载
// - 全部走 Phaser 的全局声音管理器，设置里的「声音」开关（game.sound.mute）对所有声音都有效
// - 背景音乐和环境声各只有一条，换地图时淡出旧的、淡入新的；同一首就不重播
const A = 'assets/audio/';

// 每个文件的播放音量：按响度测过，让同类声音差不多一样响（音效最响、背景音乐最轻）
// 12/19、12/20 C 新上传的音频也按同一标准测过（盖章、打中年兽、对话嗒太短，按平均音量比）
// 12/19 C 新上传的音频也按同一标准测过（背景音乐 -19、刷视频配乐 -16.5、音效 -18、配音 -13.5 LUFS；点击、扫码太短，按平均音量比）
const VOL = {
  bgm_beijing: 0.72, bgm_carefree: 1.0, bgm_chaoshan: 0.8, bgm_chengdu: 0.88, bgm_data: 0.65, bgm_miaohui: 0.3,
  bgm_nianyefan: 0.3, bgm_title: 0.65, bgm_yuyuan: 0.93, reel_p01: 0.79, reel_p02: 0.81, reel_p03: 0.79,
  reel_p04: 0.79, reel_p05: 0.79, reel_p06: 0.76, reel_p07: 0.46, reel_p08: 0.79, reel_p09: 0.62, reel_p11: 0.84,
  reel_p12: 0.94, reel_x1: 0.76, reel_x2: 0.78, sfx_bonk: 1.46, bgm_cabin: 1.1, reel_p10: 0.79, sfx_clear: 0.65, sfx_kid_cry: 0.54, sfx_mimi_baa2: 0.74, sfx_mimi_baa3: 0.48,
  sfx_nian_flee: 0.52, sfx_nian_hit: 0.43, sfx_talk: 0.6, sfx_cabin_chime: 0.5, sfx_cabin_engine: 0.3,
  sfx_camera: 1.2, sfx_card_flip: 1.58, sfx_chapter: 0.75, sfx_click: 0.84, sfx_coin: 1.06, sfx_correct: 0.51,
  sfx_firecracker: 1.01, sfx_footsteps: 5.82, sfx_honk: 0.58, sfx_mimi_baa: 0.79, sfx_news: 0.94,
  sfx_pay_success: 2.16, sfx_scan: 0.42, sfx_stamp: 0.39, sfx_subway_doors: 1.01, sfx_swipe: 0.89,
  sfx_train_interior: 0.86, sfx_walk: 1.15, sfx_wrong: 0.35, street_parade: 0.62, vo_bula: 1.07,
  // 12/23 C 的 12 个新音频（牛肉丸入锅、洗照片很轻但峰值高，只能放大到不破音）
  bgm_transit: 1.0, sfx_ambassador: 2.0, sfx_beef_pot: 1.45, sfx_bomb: 0.85, sfx_card_play: 0.95, sfx_countdown: 0.7, sfx_firework: 1.35,
  sfx_g20_light: 0.47, sfx_mj_match: 1.6, sfx_mj_wrong: 0.75, sfx_outfit: 0.6, sfx_photo_print: 1.45,
  vo_cabin_announce: 1.17, vo_dajidali: 2.72, vo_duoshaoqian: 1.19, vo_fulu: 1.72, vo_gongxifacai: 2.34,
  vo_hulu: 1.68, vo_fuqidao: 0.98, vo_nihao: 1.26, vo_xiexie: 1.64, vo_xinnianhao: 2.24, vo_xinniankuaile: 1.07
};
const WAV = new Set(['sfx_card_flip', 'sfx_walk']);   // 答对答错 12/19 换成 C 的 mp3；脚步声用 wav（mp3 循环有空隙）
const url = k => (k === 'street_parade' ? A + 'yingge/street_parade.mp3' : A + k + (WAV.has(k) ? '.wav' : '.mp3'));

// 开机就下载的小文件（都在 100 KB 以内）
export const SMALL = ['sfx_bonk', 'sfx_cabin_chime', 'sfx_card_flip', 'sfx_correct', 'sfx_wrong', 'sfx_mimi_baa', 'sfx_pay_success',
  'sfx_stamp', 'sfx_swipe', 'sfx_subway_doors', 'vo_bula', 'vo_dajidali', 'vo_fulu', 'vo_gongxifacai', 'vo_hulu', 'vo_xinnianhao', 'vo_xinniankuaile',
  'sfx_click', 'sfx_camera', 'sfx_chapter', 'sfx_coin', 'sfx_honk', 'sfx_news', 'sfx_scan', 'sfx_walk',
  'vo_nihao', 'vo_duoshaoqian', 'vo_xiexie', 'vo_cabin_announce',
  'sfx_talk', 'sfx_mimi_baa2', 'sfx_mimi_baa3', 'sfx_clear', 'sfx_nian_hit', 'sfx_nian_flee', 'sfx_kid_cry', 'vo_fuqidao',
  'sfx_ambassador', 'sfx_beef_pot', 'sfx_bomb', 'sfx_card_play', 'sfx_countdown', 'sfx_firework', 'sfx_g20_light', 'sfx_mj_match', 'sfx_mj_wrong', 'sfx_outfit', 'sfx_photo_print'];

// 每张地图的背景音乐和环境声（没写 = 安静）。12/19 照 C 的 assets/audio/README.md：
// 上海边检、机场、退税点、北京丰台站用轻快的尤克里里；豫园、北京、成都、潮汕各一首；成都川菜馆仍用年夜饭曲；尾声英歌巡游用英歌鼓乐
const ZONE_BGM = {
  'sh-border': 'bgm_carefree', 'sh-airport': 'bgm_carefree', 'sh-taxrefund': 'bgm_carefree', 'bj-fengtai': 'bgm_carefree',
  'sh-yuyuan': 'bgm_yuyuan',
  'bj-gate': 'bgm_beijing', 'bj-street': 'bgm_beijing', 'bj-street-old': 'bgm_beijing',
  'cd-fair': 'bgm_chengdu', 'cd-lantern': 'bgm_chengdu', 'cd-restaurant': 'bgm_nianyefan',
  'cs-street': 'bgm_chaoshan', 'cs-guesthouse': 'bgm_chaoshan', 'cs-dinner': 'bgm_chaoshan', 'ep-morning': 'bgm_chaoshan',
  'ep-yingge': 'street_parade',
  'sh-metro-1': 'bgm_transit', 'bj-metro-1': 'bgm_transit', 'bj-metro-2': 'bgm_transit',   // 12/23 C：坐地铁
  'pr-cabin': 'bgm_cabin'   // 12/20 C：机舱里轻柔的轻音乐，和引擎声一起放
};
const ZONE_AMB = { 'pr-cabin': 'sfx_cabin_engine', 'sh-metro-1': 'sfx_train_interior', 'bj-metro-1': 'sfx_train_interior', 'bj-metro-2': 'sfx_train_interior' };
export const FAIR_BGM = 'bgm_miaohui';
export const TITLE_BGM = 'bgm_title';   // 开始界面、捏人、出发前检查
export const DATA_BGM = 'bgm_data';     // 尾声核查报告、数据新闻页（读数据时不吵）

// 序章 14 条短视频的配乐，按刷到的顺序（第 4 条牛肉丸、第 10 条熊猫灯是 12/17 新加的；第 12 条 12/20 换成 C 的鞭炮声夹喜庆音乐 reel_p10）
export const REEL = ['reel_p01', 'reel_p02', 'reel_p03', 'reel_x1', 'reel_p04', 'reel_p05', 'reel_p06', 'reel_p07', 'reel_p08', 'reel_x2', 'reel_p09', 'reel_p10', 'reel_p11', 'reel_p12'];

// 教的中文 → 配音
const VO = { 恭喜发财: 'vo_gongxifacai', 新年好: 'vo_xinnianhao', 新年快乐: 'vo_xinniankuaile', 不辣: 'vo_bula', 大吉大利: 'vo_dajidali', 葫芦: 'vo_hulu', 福禄: 'vo_fulu',
  你好: 'vo_nihao', 福气到: 'vo_fuqidao', 多少钱: 'vo_duoshaoqian', 谢谢: 'vo_xiexie' };
export const voFor = zh => VO[String(zh || '').replace(/[！!。，,\s]/g, '')] || null;

export function preloadSmall(scene) {
  SMALL.forEach(k => { if (!scene.cache.audio.exists(k)) scene.load.audio(k, url(k)); });
}

// 确保下载好了再做事（已经有就马上做）
export function ensure(scene, key, cb) {
  if (!key) return;
  if (scene.cache.audio.exists(key)) { if (cb) cb(); return; }
  const L = scene.load;
  L.audio(key, url(key));
  if (cb) L.once('filecomplete-audio-' + key, () => cb());
  if (!L.isLoading()) L.start();
}

// 一次性的声音（音效、配音）
export function sfx(scene, key, opts = {}) {
  if (!key || !scene || !scene.sound) return null;
  if (key === 'sfx_click' && MINI_SCENES.has(scene.sys.settings.key) && miniClickOff()) return null;
  let snd = null;
  const go = () => {
    try { snd = scene.sound.add(key, { volume: (VOL[key] || 1) * (opts.vol == null ? 1 : opts.vol) }); snd.once('complete', () => snd.destroy()); snd.play(); } catch (e) { /* 浏览器还没允许播放 */ }
  };
  if (opts.delay) setTimeout(() => ensure(scene, key, go), opts.delay); else ensure(scene, key, go);
  return { stop: () => { if (snd) { try { snd.stop(); snd.destroy(); } catch (e) { /* 已经播完 */ } } } };
}

// 对白的小声音（12/20 C）：NPC 和玩家每弹一句 / 翻一页「嗒」一下；咩咩开心的那几句偶尔「咩」一声（两种轮流，隔几句才叫一次）
let baaTurn = 0, sinceBaa = 9;
export function lineSound(scene, line, page) {
  if (!line || !line.speaker) return;
  if (line.speaker !== 'mimi') { sfx(scene, 'sfx_talk'); return; }
  sinceBaa += 1;
  if (page === 0 && line.face === 'happy' && sinceBaa >= 3) {
    sinceBaa = 0;
    sfx(scene, (baaTurn++ % 2) ? 'sfx_mimi_baa3' : 'sfx_mimi_baa2');
  }
}

// 淡入淡出不用场景的 tween：换场景时 tween 会被清掉，声音就卡在半路
function fade(snd, to, ms, done) {
  const from = snd.volume, t0 = performance.now();
  const id = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    try { snd.setVolume(from + (to - from) * k); } catch (e) { clearInterval(id); return; }
    if (k >= 1) { clearInterval(id); if (done) done(); }
  }, 40);
}

// 背景音乐 / 环境声：同一时间各一条
function channel(name) {
  return (scene, key, ms = 800) => {
    const g = scene.game;
    const cur = g['__nh_' + name];
    if (cur && cur.key === key && cur.isPlaying) return;
    g['__nh_want_' + name] = key || null;
    if (cur) {
      g['__nh_' + name] = null;
      if (cur.isPlaying) fade(cur, 0, ms, () => { try { cur.stop(); cur.destroy(); } catch (e) { /* 已经停了 */ } });
      else try { cur.destroy(); } catch (e) { /* 已经停了 */ }
    }
    if (!key) return;
    ensure(scene, key, () => {
      if (g['__nh_want_' + name] !== key || g['__nh_' + name]) return;
      try {
        const s = scene.sound.add(key, { loop: true, volume: 0 });
        s.play();
        g['__nh_' + name] = s;
        fade(s, bgmLevel(g, key), ms);
      } catch (e) { /* 浏览器还没允许播放 */ }
    });
  };
}
export const music = channel('bgm');

// 小游戏右上角的「♪」：只关庙会背景音乐（12/19 vv）。回到剧情、开始界面不受影响；记在浏览器里，下次进来还是关的
const BGM_OFF_KEY = 'nianhao_fair_music_off';
export function fairMusicOff() { try { return localStorage.getItem(BGM_OFF_KEY) === '1'; } catch (e) { return false; } }
function bgmLevel(g, key) { return key === FAIR_BGM && fairMusicOff() ? 0 : (VOL[key] || 0.3); }
export function setFairMusicOff(scene, off) {
  try { localStorage.setItem(BGM_OFF_KEY, off ? '1' : '0'); } catch (e) { /* 存不了就只管这一次 */ }
  const cur = scene.game.__nh_bgm;
  if (cur && cur.key === FAIR_BGM) fade(cur, bgmLevel(scene.game, cur.key), 250);
}
export const ambience = channel('amb');
export const isKeep = (scene, snd) => snd === scene.game.__nh_bgm || snd === scene.game.__nh_amb;

// 进一张地图：换成这张地图的背景音乐和环境声
export function zoneAudio(scene, zoneId) {
  music(scene, ZONE_BGM[zoneId] || null);
  ambience(scene, ZONE_AMB[zoneId] || null);
  if (/metro/.test(zoneId)) sfx(scene, 'sfx_subway_doors', { delay: 300 });
}
export const zoneAmbience = zoneId => ZONE_AMB[zoneId] || null;

// 走路的脚步声：玩家在动就循环播放，停下就停（12/19 C 的 sfx_walk.wav，每 0.3 秒一步）
export function walkSound(scene, moving) {
  const cur = scene.__walkSnd;
  if (moving) {
    if (cur) { if (!cur.isPlaying) cur.play(); return; }
    if (!scene.cache.audio.exists('sfx_walk')) return;
    try { scene.__walkSnd = scene.sound.add('sfx_walk', { loop: true, volume: VOL.sfx_walk }); scene.__walkSnd.play(); } catch (e) { /* 浏览器还没允许播放 */ }
  } else if (cur && cur.isPlaying) cur.stop();
}
export function stopWalkSound(scene) {
  const cur = scene.__walkSnd;
  scene.__walkSnd = null;
  if (cur) { try { cur.stop(); cur.destroy(); } catch (e) { /* 已经停了 */ } }
}

// 小游戏右上角「嗒」开关：只管小游戏和庙会里的按钮点击声（12/19 vv）；打年兽打错的「错」照样响
const MINI_SCENES = new Set(['Fair', 'Nian', 'Riddle', 'Mahjong', 'Yingge', 'Guandan', 'PhotoBooth']);
const CLICK_OFF_KEY = 'nianhao_mini_click_off';
export function miniClickOff() { try { return localStorage.getItem(CLICK_OFF_KEY) === '1'; } catch (e) { return false; } }
export function setMiniClickOff(off) { try { localStorage.setItem(CLICK_OFF_KEY, off ? '1' : '0'); } catch (e) { /* 存不了就算了 */ } }

// 念词音量（短语卡右边的喇叭键调，0–1，五格）：只管拜年话卡上念的那句（配音和浏览器朗读），不管背景音乐和其他声音。
// 12/21：以前这个键调的是全局音量，调到 0 以后开始界面等所有声音都没了，还记在浏览器里，所以改成只管念词。
const VOICE_KEY = 'nianhao_voice_volume';
const OLD_VOLUME_KEY = 'nianhao_volume';   // 旧的全局音量：不再用，开机时删掉
export function voiceVolume() {
  try { const v = parseFloat(localStorage.getItem(VOICE_KEY)); return isFinite(v) ? Math.max(0, Math.min(1, v)) : 1; } catch (e) { return 1; }
}
export function setVoiceVolume(v) {
  v = Math.max(0, Math.min(1, Math.round(v * 5) / 5));
  try { localStorage.setItem(VOICE_KEY, String(v)); } catch (e) { /* 存不了就只管这一次 */ }
  return v;
}

// 按钮的「嗒」：所有带手形光标的按钮（main.js 给每个场景挂上）。节奏、打地鼠小游戏自己点得很密，不放
const NO_CLICK = new Set(['Yingge', 'Nian']);   // 打年兽在 nian.js 里自己放（打中「嗒」、打错「错」）
export function hookClicks(game) {
  if (game.sound) game.sound.volume = 1;
  try { localStorage.removeItem(OLD_VOLUME_KEY); } catch (e) { /* 没有就算了 */ }
  // 场景是游戏开起来以后才建的、换场景时输入的监听会被清掉：每帧看一眼，正在跑的场景没挂上就挂上
  const fns = new Map();
  game.events.on('step', () => {
    game.scene.getScenes(true).forEach(sc => {
      const key = sc.sys.settings.key;
      if (NO_CLICK.has(key) || !sc.input) return;
      let fn = fns.get(sc);
      if (!fn) { fn = (p, obj) => { if (obj && obj.input && obj.input.cursor) sfx(sc, 'sfx_click'); }; fns.set(sc, fn); }
      if (!sc.input.listeners('gameobjectdown').includes(fn)) sc.input.on('gameobjectdown', fn);
    });
  });
  // 捏人那页是网页表单（不是 Phaser 画的）：按钮也嗒一下
  document.addEventListener('click', e => {
    if (!e.target.closest || !e.target.closest('button, .chip, [role="button"]')) return;
    const sc = game.scene.getScenes(true)[0];
    if (sc) sfx(sc, 'sfx_click');
  }, true);
}
