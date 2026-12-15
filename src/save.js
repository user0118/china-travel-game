// 存档和设置（都只存在玩家自己的浏览器里，localStorage；读写都包 try/catch）
//   存档：进到哪一张地图、旅行状态（猜过的题、卡片、徽章）、名字、生肖和外观。生日不存。
//   设置：声音开关、中文字幕开关

const SAVE_KEY = 'nianhao_save_v1';
const SET_KEY = 'nianhao_settings_v1';

export function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    return s && s.profile && s.profile.look && (s.zone || s.fair) ? s : null;
  } catch (e) { return null; }
}

export function writeSave(patch) {
  try {
    const old = loadSave() || {};
    const s = { ...old, ...patch, at: Date.now() };
    // 只留需要的字段，生日之类不存
    const p = s.profile || {};
    s.profile = { name: p.name, zodiac: p.zodiac, look: p.look, nationality: p.nationality, family: p.family, situation: p.situation };
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch (e) { /* 存不了就算了 */ }
}

export function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* */ }
}

export function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(SET_KEY) || '{}');
    return { sound: s.sound !== false, zh: !!s.zh };
  } catch (e) { return { sound: true, zh: false }; }
}

export function saveSettings(s) {
  try { localStorage.setItem(SET_KEY, JSON.stringify(s)); } catch (e) { /* */ }
}

// 把设置套到游戏上：声音、字幕语言
export function applySettings(game, set) {
  if (game && game.sound) game.sound.mute = !set.sound;
  const st = game && game.registry && game.registry.get('state');
  if (st) { st.lang = set.zh ? 'zh' : 'en'; st.showZh = set.zh; }
  window.__NH_ZH = !!set.zh;   // 画字时把卡片上的英文换成中文（main.js）
}
