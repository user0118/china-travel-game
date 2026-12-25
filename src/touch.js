// 手机、平板上的两个小按钮（12/25 vv）：「全屏」和「章节」，放在画面左边的空位，不挡游戏
//   全屏：安卓、iPad 可以真的全屏，并锁成横屏。iPhone 的浏览器不支持网页全屏，那里不显示这个按钮
//   章节：打开 check.js 的菜单，直接跳到某一段
import { openMenu } from './check.js';

const el = document.documentElement;
const canFull = () => !!(el.requestFullscreen || el.webkitRequestFullscreen) && (document.fullscreenEnabled || document.webkitFullscreenEnabled);
const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);

async function goFull() {
  try {
    await (el.requestFullscreen ? el.requestFullscreen() : el.webkitRequestFullscreen());
    await screen.orientation?.lock?.('landscape');
  } catch (e) { /* 不支持就算了，照样可以自己转手机 */ }
}
const exitFull = () => (document.exitFullscreen || document.webkitExitFullscreen).call(document);

export function touchBar() {
  const zh = () => window.__NH_ZH;
  const bar = document.createElement('div');
  bar.id = 'touchbar';
  const mk = (icon, zhT, enT, fn) => {
    const b = document.createElement('button');
    const i = document.createElement('b'), t = document.createElement('span');
    i.textContent = icon;
    const paint = () => { t.textContent = zh() ? zhT : enT; };
    paint();
    b.append(i, t);
    b.addEventListener('click', () => { fn(); b.blur(); });
    bar.append(b);
    return paint;
  };
  const paints = [];
  if (canFull()) paints.push(mk('⛶', '全屏', 'Full', () => (isFull() ? exitFull() : goFull())));
  paints.push(mk('☰', '章节', 'Jump', openMenu));
  document.body.append(bar);
  // 左边空位不够宽（平板、画面刚好占满）：按钮变小、半透明，贴在边上
  const place = () => {
    const g = window.__game;
    const q = g ? g.canvas.getBoundingClientRect() : { left: 0, top: 0 };
    const below = q.left < 50 && q.top >= 46;   // 平板：左边没空位，上下有，按钮横着放到下面
    bar.classList.toggle('below', below);
    bar.classList.toggle('tight', !below && q.left < 50);
    bar.style.width = q.left < 50 ? '' : q.left + 'px';
    bar.style.height = below ? q.top + 'px' : '';
    paints.forEach(f => f());
  };
  place();
  setInterval(place, 1000);   // 转屏、切换语言后跟着变

  // 竖屏提示里也放一个：点一下直接全屏横过来
  if (canFull()) {
    const r = document.getElementById('rotate'), b = document.createElement('button');
    b.textContent = '点这里全屏  Tap for full screen';
    b.addEventListener('click', goFull);
    r.append(b);
  }
}
