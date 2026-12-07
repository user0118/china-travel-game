// 创建角色：名字、生日（算生肖）、外观 → 出发 → 穿越 → 进入游戏
// 页面元素写在 index.html 的 #create 里；这里只负责交互。
import { zodiacOf } from './cny.js';

// 选项与 B 的素材文件名一一对应：player_发型_发色_肤色_外套.png
const HAIR = [
  { id: 'short', en: 'Short', zh: '短发' }, { id: 'long', en: 'Long', zh: '长发' },
  { id: 'curly', en: 'Curly', zh: '卷发' }, { id: 'bun', en: 'Bun', zh: '丸子头' },
  { id: 'sidepart', en: 'Side part', zh: '侧分' }, { id: 'buzz', en: 'Buzz', zh: '寸头' },
  { id: 'locs', en: 'Locs', zh: '编发' }, { id: 'hijab', en: 'Hijab', zh: '头巾' }
];
const HAIR_COLOR = [
  { id: 'black', en: 'Black', zh: '黑', swatch: '#2B2220' },
  { id: 'darkbrown', en: 'Dark brown', zh: '深棕', swatch: '#4E3226' },
  { id: 'goldbrown', en: 'Golden brown', zh: '金棕', swatch: '#8A5A2E' },
  { id: 'auburn', en: 'Auburn', zh: '红棕', swatch: '#7A3A26' }
];
const SKIN = [
  { id: 'light', en: 'Light', zh: '浅', swatch: '#F2D3B8' },
  { id: 'light_medium', en: 'Light medium', zh: '浅中', swatch: '#E5BC96' },
  { id: 'medium', en: 'Medium', zh: '中', swatch: '#D6A07A' },
  { id: 'tan', en: 'Tan', zh: '小麦', swatch: '#B07850' },
  { id: 'deep', en: 'Deep', zh: '深', swatch: '#8A5A3C' }
];
const COAT = [
  { id: 'coral', en: 'Coral', zh: '珊瑚', swatch: '#D9845F' },
  { id: 'rose', en: 'Dusty rose', zh: '灰玫瑰', swatch: '#C27F79' },
  { id: 'lavender', en: 'Lavender', zh: '薰衣草紫', swatch: '#9A88B4' }
];

export function playerFile(look) {
  const color = look.hair === 'hijab' ? 'none' : look.hairColor; // 头巾没有发色
  return `assets/player/player_${look.hair}_${color}_${look.skin}_${look.coat}.png`;
}

export function setupCreate(onDone) {
  const $ = id => document.getElementById(id);
  const look = { hair: 'short', hairColor: 'darkbrown', skin: 'medium', coat: 'coral' };

  // 生成一组选项按钮（单选，aria-pressed 表示选中）
  function group(el, items, key, withSwatch) {
    el.innerHTML = '';
    items.forEach(it => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'opt';
      b.dataset.id = it.id;
      b.setAttribute('aria-pressed', look[key] === it.id);
      b.title = `${it.en} · ${it.zh}`;
      if (withSwatch) {
        const s = document.createElement('span');
        s.className = 'sw';
        s.style.background = it.swatch;
        b.append(s);
      }
      b.append(document.createTextNode(`${it.en} · ${it.zh}`));
      b.addEventListener('click', () => {
        if (b.disabled) return;
        look[key] = it.id;
        el.querySelectorAll('.opt').forEach(x => x.setAttribute('aria-pressed', x === b));
        refresh();
      });
      el.append(b);
    });
  }
  group($('opt-hair'), HAIR, 'hair', false);
  group($('opt-color'), HAIR_COLOR, 'hairColor', true);
  group($('opt-skin'), SKIN, 'skin', true);
  group($('opt-coat'), COAT, 'coat', true);

  // 预览：画精灵图的一帧，放大 4 倍；每 1.2 秒转一个方向
  const canvas = $('preview');
  const ctx = canvas.getContext('2d');
  const img = new Image();
  let turn = 0;
  img.onload = draw;
  function draw() {
    if (!img.complete || !img.naturalWidth) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const row = [0, 1, 3, 2][turn % 4]; // 下 → 左 → 上 → 右
    ctx.drawImage(img, 32, row * 48, 32, 48, 0, 0, 128, 192); // 每行第 2 帧：双脚都在
  }
  setInterval(() => { turn += 1; draw(); }, 1200);

  function refresh() {
    const hijab = look.hair === 'hijab';
    $('opt-color').querySelectorAll('.opt').forEach(b => { b.disabled = hijab; });
    $('color-note').hidden = !hijab;
    img.src = playerFile(look);
    validate();
  }

  // 生肖：按春节计算；生日只在浏览器里用，不上传、不保存
  function validate() {
    const name = $('in-name').value.trim();
    const z = zodiacOf($('in-birth').value);
    const out = $('zodiac');
    if (z) {
            out.innerHTML = `<img class="zimg" src="assets/ui/zodiac/zodiac_${z.en.toLowerCase()}.png" alt=""> Your zodiac · 你的生肖：<b>${z.en} ${z.zh}</b>`;
      $('benming').hidden = z.zh !== '羊';
    } else {
      out.textContent = 'Enter your birthday to see your zodiac · 输入生日查看生肖';
      $('benming').hidden = true;
    }
    $('go').disabled = !(name && z);
  }
  $('in-name').addEventListener('input', validate);
  $('in-birth').addEventListener('input', validate);

  $('create-form').addEventListener('submit', e => {
    e.preventDefault();
    const z = zodiacOf($('in-birth').value);
    const name = $('in-name').value.trim();
    if (!name || !z) return;
    // 穿越过场（B 的序章动画做好后替换这里）
    $('create').hidden = true;
    const warp = $('warp');
    warp.hidden = false;
    setTimeout(() => {
      warp.hidden = true;
      onDone({ name, zodiac: z, look: { ...look } });
    }, 2200);
  });

  refresh();
}