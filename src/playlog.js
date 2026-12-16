// 试玩记录（给用户测试用）：只存在这台电脑的浏览器里，不记名字、生日，不上传
// 记的是：进了哪张地图、每道核查题猜了什么、对不对、看了哪些卡、开没开手册、点没点原文、小游戏
// 开始界面「设置 → Test log」可以下载成 CSV（Excel 能打开），也可以清空，换下一位测试者前先清空
const KEY = 'nianhao_playlog_v1';

function read() {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null') || { started: Date.now(), events: [] }; } catch (e) { return { started: Date.now(), events: [] }; }
}

export function logEvent(type, data = {}) {
  try {
    const L = read();
    L.events.push({ t: Date.now(), type, ...data });
    if (L.events.length > 3000) L.events.shift();
    localStorage.setItem(KEY, JSON.stringify(L));
  } catch (e) { /* 浏览器不让存就算了，不影响游戏 */ }
}

export function clearLog() {
  try { localStorage.removeItem(KEY); } catch (e) { /* 同上 */ }
}

export function logCount() { return read().events.length; }

const csvCell = v => {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};

// 前面一段是汇总（每张地图待了几分钟、核查猜对几题……），后面是逐条记录
export function logCsv() {
  const L = read(), ev = L.events;
  const t0 = ev.length ? ev[0].t : L.started;
  const min = ms => (ms / 60000).toFixed(1);
  const rows = [];
  // 每张地图停留时间：从进这张图到进下一张图（或最后一条记录）
  const zones = [];
  ev.forEach((e, i) => { if (e.type === 'zone') zones.push({ zone: e.zone, from: e.t, to: (ev.slice(i + 1).find(x => x.type === 'zone') || ev[ev.length - 1]).t }); });
  const guesses = ev.filter(e => e.type === 'guess');
  const right = guesses.filter(e => e.right).length;
  rows.push(['Summary / 汇总']);
  rows.push(['total minutes / 总时长（分钟）', ev.length ? min(ev[ev.length - 1].t - t0) : 0]);
  rows.push(['claims guessed / 核查题作答', guesses.length]);
  rows.push(['guessed right / 猜对', right]);
  rows.push(['service cards seen / 看过的服务卡', ev.filter(e => e.type === 'card').length]);
  rows.push(['journal opened / 打开手册次数', ev.filter(e => e.type === 'journal').length]);
  rows.push(['sources opened / 点开原文次数', ev.filter(e => e.type === 'source').length]);
  rows.push(['phrase replays / 重听拜年话', ev.filter(e => e.type === 'phrase').length]);
  rows.push(['finished story / 走到结局', ev.some(e => e.type === 'ending') ? 'yes' : 'no']);
  rows.push([]);
  rows.push(['zone / 地图', 'minutes / 分钟']);
  zones.forEach(z => rows.push([z.zone, min(z.to - z.from)]));
  rows.push([]);
  rows.push(['seconds / 秒', 'event / 事件', 'zone / 地图', 'id', 'guess / 猜', 'right / 对', 'detail / 说明']);
  let zone = '';
  ev.forEach(e => {
    if (e.type === 'zone') zone = e.zone;
    rows.push([Math.round((e.t - t0) / 1000), e.type, e.zone || zone, e.id || '', e.guess == null ? '' : e.guess, e.right == null ? '' : (e.right ? 'yes' : 'no'), e.detail || '']);
  });
  return rows.map(r => r.map(csvCell).join(',')).join('\n');
}

export function downloadLog() {
  const blob = new Blob(['﻿' + logCsv()], { type: 'text/csv;charset=utf-8' });   // 加 BOM，Excel 打开中文不乱码
  const a = document.createElement('a');
  const d = new Date();
  a.href = URL.createObjectURL(blob);
  a.download = `nianhao-testlog-${d.getMonth() + 1}-${d.getDate()}-${d.getHours()}${String(d.getMinutes()).padStart(2, '0')}.csv`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
