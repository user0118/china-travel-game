// 序章的「穿越」（B 12/14 定的顺序：刷视频 → 捏人 → 前测 → 穿越 → 机舱）：
//   吸入视频 transition/pr_suckin.mp4 → 梦境视频 dream/dream_video.mp4，连着播。
//   用网页自带的 <video> 盖在画面上；右上角 Skip ▶▶ 跳过当前这段（Esc 也可以）。
//   12/17：网慢时 4 秒就跳过，吸入视频常常没出现 → 前测时就先在后台下载两段视频；等最多 15 秒，中间显示「加载中」；
//   浏览器不让带声音自动播放时，不再偷偷静音，而是显示「点一下继续」，点了就有声音地播。

const PRO = 'assets/prologue_v1.2/';
export const PROLOGUE_VIDEOS = [PRO + 'transition/pr_suckin.mp4', PRO + 'dream/dream_video.mp4'];

// 前测时先在后台把两段视频下载好（只下载，不播放）
export function preloadVideos(files = PROLOGUE_VIDEOS) {
  window.__nhPreVideos = window.__nhPreVideos || files.map(f => {
    const v = document.createElement('video');
    v.preload = 'auto';
    v.muted = true;
    v.src = f;
    try { v.load(); } catch (e) { /* 下载不了就算了，播的时候再试 */ }
    return v;
  });
}

export function playVideos(scene, files, onDone) {
  const canvas = scene.game.canvas;
  const box = () => canvas.getBoundingClientRect();
  const wrap = document.createElement('div');
  const place = () => { const r = box(); Object.assign(wrap.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); };
  Object.assign(wrap.style, { position: 'fixed', zIndex: 50, background: '#000', overflow: 'hidden' });
  place();
  window.addEventListener('resize', place);
  const skip = document.createElement('button');
  skip.textContent = 'Skip  ▶▶';
  Object.assign(skip.style, {
    position: 'absolute', right: '1.6%', top: '2.6%', zIndex: 2, font: `${Math.max(12, Math.round(box().height / 30))}px FusionPixel, monospace`,
    color: '#FCEBC8', background: 'rgba(64,51,46,0.85)', border: '0', padding: '0.3em 0.7em', cursor: 'pointer'
  });
  wrap.appendChild(skip);
  const note = document.createElement('div');   // 「加载中…」/「点一下继续」
  Object.assign(note.style, {
    position: 'absolute', left: 0, right: 0, top: '46%', textAlign: 'center', zIndex: 1, color: '#FCEBC8',
    font: `${Math.max(14, Math.round(box().height / 22))}px FusionPixel, monospace`, cursor: 'pointer', display: 'none'
  });
  wrap.appendChild(note);
  document.body.appendChild(wrap);
  const zh = !!window.__NH_ZH;
  const say = t => { note.textContent = t; note.style.display = t ? 'block' : 'none'; };

  let i = -1, v = null, timer = null, finished = false;
  const keyH = e => { if (e.key === 'Escape') nextVideo(); };
  window.addEventListener('keydown', keyH);
  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    window.removeEventListener('keydown', keyH);
    window.removeEventListener('resize', place);
    wrap.remove();
    onDone();
  };
  const nextVideo = () => {
    clearTimeout(timer);
    if (v) { v.pause(); v.remove(); v = null; }
    i += 1;
    if (i >= files.length) return finish();
    v = document.createElement('video');
    v.src = files[i];
    v.playsInline = true;
    v.preload = 'auto';
    Object.assign(v.style, { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'contain', opacity: 0, transition: 'opacity 0.3s ease' });
    wrap.insertBefore(v, skip);
    v.addEventListener('playing', () => { v.style.opacity = 1; clearTimeout(timer); say(''); }, { once: true });
    v.addEventListener('ended', nextVideo);
    v.addEventListener('error', nextVideo);
    const loadingT = setTimeout(() => { if (v && v.style.opacity !== '1') say(zh ? '加载中…' : 'Loading…'); }, 600);
    const p = v.play();
    if (p && p.catch) p.catch(err => {
      if (!v || err.name !== 'NotAllowedError') return;
      // 浏览器不让带声音自动播：请玩家点一下（点了就有声音），而不是静音播
      clearTimeout(timer); clearTimeout(loadingT);
      say(zh ? '▶ 点一下继续' : '▶ Click to continue');
      const go = () => { note.removeEventListener('click', go); say(''); if (v) v.play().catch(nextVideo); };
      note.addEventListener('click', go);
    });
    timer = setTimeout(() => { if (v && v.style.opacity !== '1') nextVideo(); }, 15000);
  };
  skip.addEventListener('click', e => { e.stopPropagation(); nextVideo(); });
  nextVideo();
}
