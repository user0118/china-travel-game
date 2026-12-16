// 声音：背景音乐、环境声、音效、配音（C 12/16 的 assets/audio/）
// - 大文件（背景音乐、环境声、序章短视频配乐）用到时才下载；小音效在开机时一起下载
// - 全部走 Phaser 的全局声音管理器，设置里的「声音」开关（game.sound.mute）对所有声音都有效
// - 背景音乐和环境声各只有一条，换地图时淡出旧的、淡入新的；同一首就不重播
const A = 'assets/audio/';

// 每个文件的播放音量：按响度测过，让同类声音差不多一样响（音效最响、背景音乐最轻）
const VOL = {
  bgm_gongxifacai: 0.3, bgm_miaohui: 0.3, bgm_nianyefan: 0.3, street_parade: 0.62,
  reel_p01: 0.92, reel_p02: 0.68, reel_p03: 0.68, reel_p04: 0.83, reel_p05: 0.54, reel_p06: 0.76,
  reel_p07: 0.46, reel_p08: 0.51, reel_p09: 0.79, reel_p11: 0.72, reel_p12: 0.94,
  sfx_bonk: 1.46, sfx_cabin_chime: 0.5, sfx_cabin_engine: 0.3, sfx_card_flip: 1.58, sfx_correct: 1.62,
  sfx_firecracker: 1.01, sfx_footsteps: 5.82, sfx_mimi_baa: 0.79, sfx_pay_success: 2.16, sfx_stamp: 1.45,
  sfx_subway_doors: 1.01, sfx_swipe: 0.89, sfx_train_interior: 0.86, sfx_wrong: 1.3,
  vo_bula: 1.29, vo_dajidali: 1.86, vo_fulu: 1.7, vo_gongxifacai: 2.16, vo_hulu: 1.7, vo_xinnianhao: 1.43, vo_xinniankuaile: 1.05
};
const WAV = new Set(['sfx_card_flip', 'sfx_correct', 'sfx_wrong']);
const url = k => (k === 'street_parade' ? A + 'yingge/street_parade.mp3' : A + k + (WAV.has(k) ? '.wav' : '.mp3'));

// 开机就下载的小文件（都在 100 KB 以内）
export const SMALL = ['sfx_bonk', 'sfx_cabin_chime', 'sfx_card_flip', 'sfx_correct', 'sfx_wrong', 'sfx_mimi_baa', 'sfx_pay_success',
  'sfx_stamp', 'sfx_swipe', 'sfx_subway_doors', 'vo_bula', 'vo_dajidali', 'vo_fulu', 'vo_gongxifacai', 'vo_hulu', 'vo_xinnianhao', 'vo_xinniankuaile'];

// 每张地图的背景音乐和环境声（没写 = 安静）
// 庙会、灯会、年货街用庙会曲；潮汕除夕到年夜饭用年夜饭曲；尾声英歌巡游用英歌鼓乐
const ZONE_BGM = {
  'sh-yuyuan': 'bgm_miaohui', 'bj-gate': 'bgm_miaohui', 'bj-street': 'bgm_miaohui', 'bj-street-old': 'bgm_miaohui',
  'cd-fair': 'bgm_miaohui', 'cd-lantern': 'bgm_miaohui', 'cd-restaurant': 'bgm_nianyefan',
  'cs-street': 'bgm_nianyefan', 'cs-guesthouse': 'bgm_nianyefan', 'cs-dinner': 'bgm_nianyefan', 'ep-morning': 'bgm_nianyefan',
  'ep-yingge': 'street_parade'
};
const ZONE_AMB = { 'pr-cabin': 'sfx_cabin_engine', 'sh-metro-1': 'sfx_train_interior', 'bj-metro-1': 'sfx_train_interior', 'bj-metro-2': 'sfx_train_interior' };
export const FAIR_BGM = 'bgm_miaohui';

// 序章 12 条短视频的配乐（第 10 条是鞭炮声）
export const REEL = ['reel_p01', 'reel_p02', 'reel_p03', 'reel_p04', 'reel_p05', 'reel_p06', 'reel_p07', 'reel_p08', 'reel_p09', 'sfx_firecracker', 'reel_p11', 'reel_p12'];

// 教的中文 → 配音
const VO = { 恭喜发财: 'vo_gongxifacai', 新年好: 'vo_xinnianhao', 新年快乐: 'vo_xinniankuaile', 不辣: 'vo_bula', 大吉大利: 'vo_dajidali', 葫芦: 'vo_hulu', 福禄: 'vo_fulu' };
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
  let snd = null;
  const go = () => {
    try { snd = scene.sound.add(key, { volume: (VOL[key] || 1) * (opts.vol || 1) }); snd.once('complete', () => snd.destroy()); snd.play(); } catch (e) { /* 浏览器还没允许播放 */ }
  };
  if (opts.delay) setTimeout(() => ensure(scene, key, go), opts.delay); else ensure(scene, key, go);
  return { stop: () => { if (snd) { try { snd.stop(); snd.destroy(); } catch (e) { /* 已经播完 */ } } } };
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
        fade(s, VOL[key] || 0.3, ms);
      } catch (e) { /* 浏览器还没允许播放 */ }
    });
  };
}
export const music = channel('bgm');
export const ambience = channel('amb');
export const isKeep = (scene, snd) => snd === scene.game.__nh_bgm || snd === scene.game.__nh_amb;

// 进一张地图：换成这张地图的背景音乐和环境声
export function zoneAudio(scene, zoneId) {
  music(scene, ZONE_BGM[zoneId] || null);
  ambience(scene, ZONE_AMB[zoneId] || null);
  if (/metro/.test(zoneId)) sfx(scene, 'sfx_subway_doors', { delay: 300 });
}
export const zoneAmbience = zoneId => ZONE_AMB[zoneId] || null;
