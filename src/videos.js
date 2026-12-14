// 序章的「穿越」（B 12/14 定的顺序：刷视频 → 捏人 → 前测 → 穿越 → 机舱）：
//   吸入视频 transition/pr_suckin.mp4 → 梦境视频 dream/dream_video.mp4，连着播。
//   用网页自带的 <video> 盖在画面上；右上角 Skip ▶▶ 跳过当前这段（Esc 也可以）。
//   浏览器放不了、4 秒还没开始播（网太慢），就直接跳过那段，不会卡住。

const PRO = 'assets/prologue_v1.2/';
export const PROLOGUE_VIDEOS = [PRO + 'transition/pr_suckin.mp4', PRO + 'dream/dream_video.mp4'];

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
  document.body.appendChild(wrap);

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
    v.addEventListener('playing', () => { v.style.opacity = 1; clearTimeout(timer); }, { once: true });
    v.addEventListener('ended', nextVideo);
    v.addEventListener('error', nextVideo);
    const p = v.play();
    if (p && p.catch) p.catch(() => {
      // 有的浏览器要先点一下才能放有声音的视频：先静音播
      v.muted = true;
      v.play().catch(nextVideo);
    });
    timer = setTimeout(() => { if (v && v.style.opacity !== '1') nextVideo(); }, 4000);
  };
  skip.addEventListener('click', e => { e.stopPropagation(); nextVideo(); });
  nextVideo();
}
