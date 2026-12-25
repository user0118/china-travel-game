// 年好照相亭：玩家真人拍照（B photobooth_v1，12/22）+ 和年好人物合拍（12/22 vv）
//   盖在游戏画面上的网页层（相机、上传、滑杆、拖贴纸用网页元素最顺手）；流程和合成顺序照 assets/photobooth/README_photobooth_v1.md
//   mode: 'self'   只拍玩家，B 的 5 种版式
//         'friend' 人物占每格左半边，玩家站右边；人物在左、玩家在右
//   镜像（12/24 vv）：相机页可以开关，预览是什么样，存下来就是什么样；拍完在「照片」页还能左右翻转
//   相框上的日期是拍照当天（设备上的日期）
//   照片只在这一页的内存里：不上传、不存 localStorage；离开就关掉相机、丢掉照片
import { FILTERS, applyFilter, grain, vignette, lightLeak } from './photobooth_filters.js';
import { FRIENDS, POSES, EN_NAME, POSE_W, POSE_H, poseFile } from './friend_pose.js';

const DIR = 'assets/photobooth/';
const ZH = () => !!window.__NH_ZH;
const tr = (en, zh) => (ZH() ? zh : en);
const LAYOUT_NAME = { strip4: ['4-photo strip', '竖条 4 格'], strip3: ['3-photo strip', '竖条 3 格'], grid2x2: ['2 × 2 grid', '2×2 方格'], row4: ['4 in a row', '横条 4 格'], instant: ['Instant photo', '拍立得'] };
const FRAME_EN = { lantern: 'Red lantern', goat: 'Mimi', g20: 'G20 buddies', fireworks: 'Fireworks', porcelain: 'Blue and white', peach: 'Peach blossom', white: 'White', black: 'Black', maroon: 'Maroon', dots_pink: 'Pink dots', dots_red: 'Red dots', dots_navy: 'Navy dots', dots_mint: 'Mint dots', lace_pink: 'Pink lace', lace_cream: 'Cream lace', g20_hello: 'G20 hello', grid_brown: 'Brown grid', grid_pink: 'Pink grid', grid_sage: 'Sage grid', grid_cream: 'Cream grid' };
const FRAME_ZH = { maroon: '酒红', dots_pink: '粉波点', dots_red: '红波点', dots_navy: '蓝波点', dots_mint: '绿波点', lace_pink: '粉蕾丝', lace_cream: '米蕾丝', g20_hello: '各国你好', grid_brown: '棕方格', grid_pink: '粉方格', grid_sage: '绿方格', grid_cream: '米方格' };
const FILTER_ZH = { original: '原图', soft: '柔光', bw: '黑白', kfilm: '韩系胶片', warmfilm: '暖胶片', vintage: '复古', lantern: '灯笼红', nightfair: '夜市', peach: '桃花粉', pixel: '像素' };
const POSE_NAME = { half: ['Finish the heart!', '用手补上另一半爱心！'], big: ['Hand on your head!', '手放头顶！'], peace: ['Peace sign!', '比个耶！'], show: ['Your turn to shine!', '朋友在介绍你，摆个姿势！'] };
const STICKER_N = { lantern: 8, goat: 8, g20: 14, fireworks: 7, porcelain: 8, peach: 6 };

const CSS = `
.nhb{position:fixed;inset:0;z-index:50;background:#6E1F1A repeating-linear-gradient(90deg,#7E2821 0 28px,#6E1F1A 28px 56px,#5E1814 56px 64px);color:#4A2414;font:16px/1.5 FusionPixel,"Noto Sans SC",sans-serif;display:flex;flex-direction:column;user-select:none;-webkit-user-select:none}
.nhb *{box-sizing:border-box}
.nhb header{display:flex;align-items:center;gap:12px;background:#3E100E;border-bottom:3px solid #E9B95E;color:#FCE9B0;padding:8px 14px}
.nhb header b{flex:1;text-align:center;font-size:22px}
.nhb button{font:inherit;color:#4A2414;background:#FCEBC8;border:0;border-radius:8px;padding:6px 14px;box-shadow:0 3px 0 #3E100E;cursor:pointer}
.nhb button:hover{filter:brightness(1.05)} .nhb button:active{transform:translateY(2px);box-shadow:0 1px 0 #3E100E}
.nhb button:focus-visible,.nhb input:focus-visible{outline:3px solid #FFE27A;outline-offset:2px}
.nhb button.on{background:#F0C04A;box-shadow:0 0 0 3px #B8322A} .nhb button.go{background:#F0C04A;font-size:20px;padding:10px 26px} .nhb button:disabled{opacity:.45;cursor:default}
.nhb main{flex:1;min-height:0;display:flex;gap:18px;padding:14px 18px;justify-content:center}
.nhb .panel{background:#FCEBC8;border:3px solid #3E100E;border-radius:12px;padding:14px 16px;overflow:auto}
.nhb h3{font-size:18px;margin:4px 0 8px;font-weight:normal;color:#8A2E1C} .nhb p{margin:6px 0} .nhb .small{font-size:14px;color:#7A4224}
.nhb .row{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:12px}
.nhb .lay{display:flex;flex-direction:column;align-items:center;gap:6px;width:106px;padding:8px 4px;font-size:14px} .nhb .lay span{height:84px;display:flex;align-items:center}
.nhb .who{width:92px;padding:4px;font-size:14px} .nhb .who canvas{width:80px;height:64px;image-rendering:pixelated;display:block;margin:0 auto} .nhb .who.lock canvas{filter:brightness(0) opacity(.28)}
.nhb .cam{position:relative;background:#1c1211;border:4px solid #3E100E;border-radius:10px;overflow:hidden}
.nhb .cam video{width:100%;height:100%;object-fit:cover;display:block} .nhb .cam.mir video{transform:scaleX(-1)} .nhb .cam canvas{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;pointer-events:none}
.nhb .num{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:120px;color:#fff;text-shadow:0 4px 0 #3E100E,0 0 18px #0008;pointer-events:none}
.nhb .flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none} .nhb .flash.f{animation:nhbf .45s} @keyframes nhbf{0%{opacity:.95}100%{opacity:0}}
.nhb .thumbs{display:flex;flex-direction:column;gap:8px} .nhb .thumbs canvas{width:120px;border:3px solid #3E100E;border-radius:6px;background:#2a1c1a;display:block}
.nhb .prev{flex:0 1 auto;display:flex;align-items:center;justify-content:center;min-width:0} .nhb .prev canvas{max-width:100%;max-height:100%;box-shadow:0 6px 18px #0007;touch-action:none}
.nhb .edit{width:min(560px,56vw);display:flex;flex-direction:column;padding:0} .nhb .tabs{display:flex;gap:4px;padding:8px 8px 0;background:#E2C28C} .nhb .tabs button{flex:1;padding:6px 4px;border-radius:8px 8px 0 0;box-shadow:none;background:#D0A860} .nhb .tabs button.on{background:#FCEBC8;color:#8A2E1C}
.nhb .body{flex:1;overflow:auto;padding:14px 16px} .nhb .foot{display:flex;gap:12px;padding:10px 16px;border-top:2px solid #D9B988;justify-content:flex-end}
.nhb .fr{width:92px;padding:5px;font-size:13px} .nhb .fr i{display:block;height:92px;border-radius:4px;background-size:cover;background-position:center;image-rendering:pixelated;margin-bottom:4px}
.nhb .st{padding:6px;background:#FFF6E2} .nhb .st img{height:44px;min-width:36px;object-fit:contain;image-rendering:pixelated;display:block}
.nhb label{display:flex;align-items:center;gap:10px;margin:8px 0} .nhb input[type=range]{flex:1;accent-color:#B8322A} .nhb input[type=checkbox]{width:20px;height:20px;accent-color:#B8322A}
.nhb .fls{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-bottom:14px} .nhb .fl{padding:4px 4px 2px;background:#FFF6E2;box-shadow:0 0 0 2px #E2C89A;border-radius:6px;font-size:14px;overflow:hidden} .nhb .fl canvas{width:100%;display:block;border-radius:3px} .nhb .fl.on{background:#F0C04A;box-shadow:0 0 0 3px #B8322A;color:#B8322A}
.nhb .set{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:12px 0} .nhb .set>span:first-child{width:66px} .nhb .set input[type=range]{flex:1} .nhb .set output{width:36px;text-align:right}
.nhb button.pill{border-radius:99px;background:#FFF9EA;box-shadow:0 0 0 2px #C8A878;padding:3px 13px;font-size:15px} .nhb button.pill.on{background:#F0C04A;box-shadow:0 0 0 3px #B8322A}
.nhb .shot{padding:4px} .nhb .shot canvas{width:112px;display:block;border-radius:4px}
.nhb .err{background:#F7D5C8;border-radius:8px;padding:8px 12px;color:#8A2E1C}
@media (max-height:480px){.nhb header{padding:3px 10px} .nhb header b{font-size:17px} .nhb header button{padding:3px 12px} .nhb main{padding:6px 10px;gap:12px} .nhb .panel{padding:8px 12px}
 .nhb .shoot{display:flex;align-items:center;gap:14px} .nhb .shoot>p{font-size:15px!important;margin:0 0 10px!important} .nhb .shoot .side{width:150px} .nhb .shoot .side .row{flex-direction:column;align-items:stretch;margin:0}
 .nhb .thumbs{gap:5px;justify-content:center} .nhb .thumbs canvas{width:auto;height:calc((100vh - 85px)/4);max-width:84px}
 .nhb .panel.edit{width:60vw;padding:0} .nhb .tabs button{padding:3px 4px} .nhb .body{padding:8px 12px} .nhb .foot{padding:5px 12px} .nhb button.go{font-size:16px;padding:6px 16px} .nhb .num{font-size:90px}}
@media (prefers-reduced-motion:reduce){.nhb .flash.f{animation-duration:.1s}}
`;

const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
const cache = {};
const pic = src => (cache[src] = cache[src] || img(src));
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
let fontsReady = null;
const loadFonts = files => (fontsReady = fontsReady || Promise.all(files.map(f => new FontFace('nhb-' + f.replace(/\W/g, ''), `url("${DIR}fonts/${f}")`).load().then(x => document.fonts.add(x)).catch(() => {}))).then(() => document.fonts.ready));
const fam = f => `"nhb-${f.replace(/\W/g, '')}", "Noto Serif SC", serif`;

export async function openCameraBooth({ mode, met = [], onClose, play = () => {}, log = () => {} }) {
  const D = await fetch(DIR + 'photobooth_v1_layout.json').then(r => r.json());
  const files = new Set([D.tag.font]);
  Object.values(D.styles).forEach(s => s.lines.forEach(l => files.add(l.font)));
  loadFonts([...files]);
  const friend = mode === 'friend';
  const S = { layout: 'strip4', count: 3, mirror: true, who: 'mimi', shots: [], frame: friend ? 'black' : 'lantern', style: null, filter: 'original', each: null, amount: 1, grain: false, vig: false, leak: false, stickers: [], sel: -1, tab: 'frame', cur: 0, target: -1 };   // target：滤镜套用到哪张，-1 = 全部
  let stream = null, alive = true, run = 0, friendPics = {}, printed = false;

  if (!document.getElementById('nhb-css')) { const st = document.createElement('style'); st.id = 'nhb-css'; st.textContent = CSS; document.head.appendChild(st); }
  const root = document.createElement('div');
  root.className = 'nhb';
  root.setAttribute('role', 'dialog');
  document.body.appendChild(root);
  // 换页后焦点会掉回 body，所以在 window 上先截住，Esc 才一直有用
  const onKey = e => { e.stopPropagation(); if (e.type === 'keydown' && e.key === 'Escape' && !e.repeat) goBack(); };
  ['keydown', 'keyup'].forEach(t => window.addEventListener(t, onKey, true));
  root.tabIndex = -1;
  root.focus();

  const el = (tag, props = {}, ...kids) => {
    const e = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => { if (k === 'class') e.className = v; else if (k.startsWith('on')) e[k] = v; else if (k === 'style') Object.assign(e.style, v); else e.setAttribute(k, v); });
    kids.flat().forEach(k => k != null && k !== false && e.append(k));
    return e;
  };
  const btn = (text, fn, cls = '', extra = {}) => el('button', { type: 'button', class: cls, onclick: () => { play('sfx_click'); fn(); }, ...extra }, text);
  const stopCam = () => { run++; if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; };
  const quit = () => { stopCam(); alive = false; S.shots = []; root.remove(); ['keydown', 'keyup'].forEach(t => window.removeEventListener(t, onKey, true)); window.removeEventListener('pagehide', stopCam); if (onClose) onClose(); };
  window.addEventListener('pagehide', stopCam);
  let goBack = quit;
  const page = (title, back, ...main) => {
    goBack = back;
    root.replaceChildren(el('header', {}, btn(tr('◀ Back', '◀ 返回'), back), el('b', {}, title), el('span', { style: { width: '80px' } })), el('main', {}, ...main));
  };
  // 相框上写拍照当天的日期，不写死 2 月 6 日
  const DATE = /^\d\d · \d\d · \d{4}$/;
  const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${p(d.getMonth() + 1)} · ${p(d.getDate())} · ${d.getFullYear()}`; };
  const flip = s => { const c = mk(s.src.width, s.src.height), q = c.getContext('2d'); q.translate(c.width, 0); q.scale(-1, 1); q.drawImage(s.src, 0, 0); s.src = c; s.id = ++uid; };
  const wins = () => D.layouts[S.layout].windows;
  const friendCanvas = i => {
    const c = mk(POSE_W, POSE_H), im = friendPics[POSES[i % POSES.length]];
    if (im) c.getContext('2d').drawImage(im, 0, 0);
    return c;
  };
  const loadFriend = async () => { friendPics = {}; if (friend) await Promise.all(POSES.map(async p => { friendPics[p] = await pic(poseFile(S.who, p)); })); };
  // 人物那张图和一格照片一样是 4:3，直接铺满
  const friendRect = (w, h) => [0, 0, w, h];

  // ---------- 1. 设置 ----------
  async function setup(err) {
    stopCam();
    const layouts = Object.keys(D.layouts).filter(k => !friend || ['strip4', 'strip3', 'grid2x2'].includes(k));
    const lay = el('div', { class: 'row' }, layouts.map(k => {
      const L = D.layouts[k], s = 80 / Math.max(...L.size), c = mk(L.size[0] * s, L.size[1] * s), q = c.getContext('2d');
      q.fillStyle = '#B8322A'; q.fillRect(0, 0, c.width, c.height); q.fillStyle = '#FFF6E2'; L.windows.forEach(w => q.fillRect(...w.map(v => v * s)));
      return el('button', { type: 'button', class: 'lay' + (S.layout === k ? ' on' : ''), onclick: () => { S.layout = k; setup(); } }, el('span', {}, c), tr(...LAYOUT_NAME[k]));
    }));
    const who = friend && el('div', {}, el('h3', {}, tr('Who joins you?', '和谁一起拍？')), el('div', { class: 'row' }, FRIENDS.map(w => {
      const lock = !['mimi', 'owner', 'auntie'].includes(w) && !met.includes(w), c = mk(130, 104);
      pic(poseFile(w, 'peace')).then(i => c.getContext('2d').drawImage(i, 4, -28));
      const b = el('button', { type: 'button', class: 'who' + (S.who === w ? ' on' : '') + (lock ? ' lock' : ''), title: lock ? tr('Help them on your trip first!', '旅途中先帮帮他们，就能一起拍！') : '', onclick: () => { S.who = w; setup(); } }, c, lock ? '?' : tr(EN_NAME[w], { mimi: '咩咩', jp: '由纪', us: '詹姆斯', gb: '奥利弗', de: '莉娜', in: '阿琼', mx: '索菲亚', id: '普特丽', br: '卢卡斯', owner: '老板', auntie: '老板娘' }[w]));
      b.disabled = lock;
      return b;
    })));
    const pickFiles = el('input', { type: 'file', accept: 'image/*', multiple: '', style: { display: 'none' }, onchange: e => upload([...e.target.files]) });
    page(friend ? tr('Photos with Nian Hao friends', '和年好人物合拍') : tr('My own photos', '真人照相亭'), quit, el('div', { class: 'panel', style: { width: 'min(900px,100%)' } },
      who, el('h3', {}, tr('Layout', '版式')), lay,
      el('h3', {}, tr('Countdown', '倒数')), el('div', { class: 'row' }, [0, 3, 5, 10].map(n => btn(n ? tr(`${n} seconds`, `${n} 秒`) : tr('Off', '关'), () => { S.count = n; setup(); }, S.count === n ? 'on' : ''))),
      err ? el('p', { class: 'err' }, err) : null,
      el('div', { class: 'row', style: { marginTop: '16px' } }, btn(tr('Open camera', '打开相机'), openCam, 'go'), btn(tr('Upload photos', '上传照片'), () => pickFiles.click(), 'go'), pickFiles),
      el('p', { class: 'small' }, tr('Camera access is just for this session. Your photos stay on this device.', '相机只在这次使用。照片只留在这台设备上，不会上传。'))));
  }

  // ---------- 2. 相机 ----------
  async function openCam(only) {
    const my = ++run;
    try {
      if (!navigator.mediaDevices) throw new Error('none');
      const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
      if (!alive || my !== run) { st.getTracks().forEach(t => t.stop()); return; }
      stream = st;
    } catch (e) {
      return setup(tr("The camera didn't open. Allow it in your browser, or upload photos instead.", '相机没打开。请在浏览器里允许使用相机，或者改用上传照片。'));
    }
    await loadFriend();
    const [, , w0, h0] = wins()[0], n = wins().length, list = typeof only === 'number' ? [only] : [...Array(n).keys()];
    const video = el('video', { autoplay: '', playsinline: '', muted: '' });
    video.muted = true; video.srcObject = stream;
    const over = mk(w0 * 4, h0 * 4), num = el('div', { class: 'num' }), flash = el('div', { class: 'flash' });
    const low = window.innerHeight < 480;   // 手机横屏：提示和按钮放到画面右边，相机画面占满高度（12/25 vv）
    const H = low ? Math.min(window.innerHeight - 60, (window.innerWidth - 300) * h0 / w0) : Math.min(window.innerHeight - 220, (window.innerWidth - 220) * h0 / w0);
    const cam = el('div', { class: 'cam' + (S.mirror ? ' mir' : ''), style: { width: H * w0 / h0 + 'px', height: H + 'px' } }, video, over, flash, num);
    const hint = el('p', { style: { color: '#FCEBC8', textAlign: 'center', fontSize: '18px', margin: '10px 0' } });
    const thumbs = el('div', { class: 'thumbs' }, wins().map((w, i) => { const c = mk(w0, h0); if (S.shots[i]) c.getContext('2d').drawImage(drawShot(i, w0, h0), 0, 0); return c; }));
    const show = i => {
      const q = over.getContext('2d');
      q.clearRect(0, 0, over.width, over.height);
      if (friend) { q.imageSmoothingEnabled = false; q.drawImage(friendCanvas(i), ...friendRect(over.width, over.height)); hint.textContent = `${i + 1} / ${n}   ${tr(...POSE_NAME[POSES[i % 4]])}   ${tr('Stand on the right →', '站到右边 →')}`; }
      else hint.textContent = tr(`Photo ${i + 1} of ${n}. Look at the camera!`, `第 ${i + 1} 张，共 ${n} 张。看镜头！`);
    };
    show(list[0]);
    const mirText = () => tr(`Mirror: ${S.mirror ? 'on' : 'off'}`, `镜像：${S.mirror ? '开' : '关'}`);
    const mir = btn(mirText(), () => { S.mirror = !S.mirror; cam.classList.toggle('mir', S.mirror); mir.textContent = mirText(); mir.classList.toggle('on', S.mirror); mir.setAttribute('aria-pressed', String(S.mirror)); }, S.mirror ? 'on' : '', { 'aria-pressed': String(S.mirror) });
    const start = btn(tr('Start!', '开拍！'), async () => {
      start.disabled = true; mir.disabled = true;   // 一组照片方向一样
      const wait = ms => new Promise(r => setTimeout(r, ms));
      for (const i of list) {
        show(i);
        for (let k = S.count; k > 0; k--) { num.textContent = k; play('sfx_countdown'); await wait(1000); if (my !== run) return; }
        num.textContent = '';
        if (!S.count) await wait(500);
        if (my !== run) return;
        // 从镜头裁一张：和画面看到的一样，镜像开着就存镜像
        const vw = video.videoWidth, vh = video.videoHeight, r = w0 / h0, cw = Math.min(vw, vh * r), ch = cw / r;
        const c = mk(Math.min(1056, cw), Math.min(1056, cw) / r), q = c.getContext('2d');
        if (S.mirror) { q.translate(c.width, 0); q.scale(-1, 1); }
        q.drawImage(video, (vw - cw) / 2, (vh - ch) / 2, cw, ch, 0, 0, c.width, c.height);
        S.shots[i] = { src: c, id: ++uid, zoom: 1, dx: 0, dy: 0 };
        flash.classList.remove('f'); void flash.offsetWidth; flash.classList.add('f');
        play('sfx_camera');
        thumbs.children[i].getContext('2d').drawImage(drawShot(i, w0, h0), 0, 0);
        await wait(1500);
        if (my !== run) return;
      }
      stopCam();
      edit();
    }, 'go');
    page(friend ? tr('Photos with Nian Hao friends', '和年好人物合拍') : tr('My own photos', '真人照相亭'), () => { stopCam(); if (typeof only === 'number') edit(); else setup(); },
      low ? el('div', { class: 'shoot' }, cam, el('div', { class: 'side' }, hint, el('div', { class: 'row' }, start, mir)))
        : el('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center' } }, cam, hint, el('div', { class: 'row', style: { alignItems: 'center', gap: '18px' } }, mir, start)), thumbs);
  }

  // ---------- 上传 ----------
  async function upload(fs, at) {
    const got = [];
    for (const f of fs) { try { const b = await createImageBitmap(f); const k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = mk(b.width * k, b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); got.push(c); } catch (e) { /* 不是图片就跳过 */ } }
    if (!got.length) return fs.length ? setup(tr("Those files aren't photos I can open.", '这些文件不是能打开的照片。')) : undefined;
    await loadFriend();
    const put = src => ({ src, id: ++uid, zoom: 1, dx: friend ? 0.25 : 0, dy: 0 });   // 合拍：人先往右挪一点
    if (at != null) S.shots[at] = put(got[0]);
    else S.shots = wins().map((w, i) => put(got[i % got.length]));   // 张数不够就重复用，之后可以单张换
    edit();
  }

  // ---------- 合成 ----------
  let uid = 0;
  const done = {};
  // 一张照片：裁切填满 → 滤镜 → 效果 → 人物
  function drawShot(i, w, h) {
    const s = S.shots[i]; w = Math.round(w); h = Math.round(h);
    const fid = (S.each && S.each[i]) || S.filter;
    const key = [i, s ? s.id + ',' + s.zoom + ',' + s.dx + ',' + s.dy : '-', w, h, fid, S.amount, S.grain, S.vig, S.leak, S.who].join('|');
    if (done[i + '@' + w] && done[i + '@' + w].key === key) return done[i + '@' + w].c;
    const c = mk(w, h), q = c.getContext('2d', { willReadFrequently: true });
    q.fillStyle = '#FFFFFF'; q.fillRect(0, 0, w, h);
    if (s) {
      const iw = s.src.width, ih = s.src.height, k = Math.max(w / iw, h / ih) * s.zoom, dw = iw * k, dh = ih * k;
      // dx 可以让照片移出去一点（合拍时把人挪到右边），空出来的地方用最边上的颜色补
      const x = (w - dw) / 2 + s.dx * w, y = (h - dh) / 2 + s.dy * h;
      q.imageSmoothingQuality = 'high';
      if (x > 0) q.drawImage(s.src, 0, 0, 2, ih, 0, y, x + 1, dh);
      if (x + dw < w) q.drawImage(s.src, iw - 2, 0, 2, ih, x + dw - 1, y, w - x - dw + 1, dh);
      q.drawImage(s.src, x, y, dw, dh);
      if (y > 0) q.drawImage(c, 0, Math.ceil(y), w, 1, 0, 0, w, Math.ceil(y));
      if (y + dh < h) q.drawImage(c, 0, Math.floor(y + dh) - 1, w, 1, 0, Math.floor(y + dh), w, h);
      if (fid !== 'original') applyFilter(c, fid, S.amount);
      if (S.grain) grain(c, 0.05);
      if (S.vig) vignette(c, 0.35);
      if (S.leak) lightLeak(c);
    }
    if (friend) { q.imageSmoothingEnabled = false; q.drawImage(friendCanvas(i), ...friendRect(w, h)); }
    done[i + '@' + w] = { key, c };
    return c;
  }

  // 滤镜页的小缩图：每张照片每个滤镜只算一次
  const thumbsOf = new WeakMap();
  function filterThumb(shot, id) {
    if (!thumbsOf.has(shot.src)) thumbsOf.set(shot.src, {});
    const memo = thumbsOf.get(shot.src);
    if (memo[id]) return memo[id];
    const c = mk(120, 90), q = c.getContext('2d', { willReadFrequently: true }), iw = shot.src.width, ih = shot.src.height, k = Math.max(120 / iw, 90 / ih);
    q.imageSmoothingQuality = 'high';
    q.drawImage(shot.src, (120 - iw * k) / 2, (90 - ih * k) / 2, iw * k, ih * k);
    if (id !== 'original') applyFilter(c, id, 1);
    return (memo[id] = c);
  }

  async function compose(k, sel) {
    const L = D.layouts[S.layout], F = D.frames.find(f => f.id === S.frame), st = D.styles[S.style || F.default_style];
    await fontsReady;
    const c = mk(L.size[0] * k, L.size[1] * k), q = c.getContext('2d');
    q.imageSmoothingEnabled = false;
    q.drawImage(await pic(DIR + F.bg[S.layout]), 0, 0, c.width, c.height);
    if (F.overlay && F.overlay[S.layout]) { q.imageSmoothingEnabled = true; q.drawImage(await pic(DIR + F.overlay[S.layout]), 0, 0, c.width, c.height); q.imageSmoothingEnabled = false; }
    L.windows.forEach((w, i) => q.drawImage(drawShot(i, w[2] * k, w[3] * k), w[0] * k, w[1] * k));
    const a = L.windows[0], z = L.windows[L.windows.length - 1];
    for (const [i, f] of (F.stickers || []).entries()) {
      const s = await pic(DIR + f);
      if (i === 0) q.drawImage(s, (a[0] + a[2] - s.width + 5) * k, (a[1] - 5) * k, s.width * k, s.height * k);
      else q.drawImage(s, (z[0] - 6) * k, (z[1] + z[3] - s.height + 6) * k, s.width * k, s.height * k);
    }
    texts(q, L, F, st, k);
    for (const [i, s] of S.stickers.entries()) {
      const im = await pic(s.src);
      q.drawImage(im, Math.round(s.x) * k, Math.round(s.y) * k, im.width * k, im.height * k);
      if (sel && i === S.sel) { q.strokeStyle = '#B8322A'; q.lineWidth = k; q.setLineDash([3 * k, 2 * k]); q.strokeRect((s.x - 2) * k, (s.y - 2) * k, (im.width + 4) * k, (im.height + 4) * k); q.setLineDash([]); }
    }
    return c;
  }

  function texts(q, L, F, st, k) {
    const lines = st.lines.map(l => ({ ...l, text: DATE.test(l.text) ? today() : l.text }));
    const M = lines.map(l => {
      q.font = `${l.size * k}px ${fam(l.font)}`;
      const m = q.measureText(l.text), tr0 = l.size * k * l.tracking, chars = [...l.text];
      return { l, up: m.actualBoundingBoxAscent, down: m.actualBoundingBoxDescent, tr0, chars, w: chars.reduce((s, ch) => s + q.measureText(ch).width + tr0, -tr0) };
    });
    const write = (m, x, base) => {
      q.font = `${m.l.size * k}px ${fam(m.l.font)}`; q.fillStyle = F.text_color; q.textBaseline = 'alphabetic'; q.textAlign = 'left';
      if (!m.tr0) return q.fillText(m.l.text, x, base);
      m.chars.forEach(ch => { q.fillText(ch, x, base); x += q.measureText(ch).width + m.tr0; });
    };
    const box = (x, y, w, h) => { q.fillStyle = F.text_backing; q.beginPath(); q.roundRect(x, y, w, h, 4 * k); q.fill(); };
    const tag = (cx, bottom, left) => {
      const T = D.tag; q.font = `${T.size * k}px ${fam(T.font)}`;
      const w = q.measureText(F.tag).width + T.pad_x * 2 * k, h = (T.size + T.pad_y * 2) * k, x = left ? cx : cx - w / 2;
      q.fillStyle = F.text_color; q.beginPath(); q.roundRect(x, bottom - h, w, h, h / 2); q.fill();
      q.fillStyle = T.text_color; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(F.tag, x + w / 2, bottom - h / 2 + 0.3 * k);
    };
    const [fx, fy, fw, fh] = L.foot.map(v => v * k), gap = D.text_gap * k;
    if (L.foot_mode === 'side') {
      const mid = fy + fh / 2, base = mid + (M[0].up - M[0].down) / 2, x2 = fx + fw - 12 * k - (M[1] ? M[1].w : 0);
      if (F.text_backing) { box(fx + 8 * k, base - M[0].up - 4 * k, M[0].w + 8 * k, M[0].up + M[0].down + 8 * k); if (M[1]) box(x2 - 4 * k, mid - (M[1].up + M[1].down) / 2 - 4 * k, M[1].w + 8 * k, M[1].up + M[1].down + 8 * k); }
      write(M[0], fx + 12 * k, base);
      if (M[1]) write(M[1], x2, mid + (M[1].up - M[1].down) / 2);
      if (F.tag) tag(fx + 24 * k + M[0].w, mid + 5 * k, true);
      return;
    }
    const H = M.reduce((s, m) => s + m.up + m.down, 0) + gap * (M.length - 1), W = Math.max(...M.map(m => m.w)), cx = fx + fw / 2;
    let y = fy + (fh - H) / 2 + (F.tag ? D.tag.shift_block_down * k : 0);
    if (F.text_backing) { const up = (F.tag ? 18 : 4) * k; box(cx - W / 2 - 8 * k, y - up, W + 16 * k, H + up + 4 * k); }
    if (F.tag) tag(cx, y - D.tag.gap_above_title * k);
    M.forEach(m => { write(m, cx - m.w / 2, y + m.up); y += m.up + m.down + gap; });
  }

  // ---------- 3. 选相框、字体、滤镜、贴纸 ----------
  function edit() {
    const holder = el('div', { class: 'prev' }), tabs = el('div', { class: 'tabs' }), body = el('div', { class: 'body' });
    let view = null, busy = false, again = false;
    const draw = async () => {
      if (busy) { again = true; return; }
      busy = true;
      const c = await compose(2, true);
      busy = false;
      if (!view) { view = c; holder.replaceChildren(c); drag(c); } else { view.width = c.width; view.height = c.height; view.getContext('2d').drawImage(c, 0, 0); }
      if (again) { again = false; draw(); }
    };
    const drag = c => {
      let d = null;
      const at = e => { const b = c.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * c.width / 2, (e.clientY - b.top) / b.height * c.height / 2]; };
      c.onpointerdown = async e => {
        const [x, y] = at(e);
        S.sel = -1;
        for (let i = S.stickers.length - 1; i >= 0; i--) { const s = S.stickers[i], im = await pic(s.src); if (x >= s.x - 3 && x <= s.x + im.width + 3 && y >= s.y - 3 && y <= s.y + im.height + 3) { S.sel = i; d = [x - s.x, y - s.y]; break; } }
        try { c.setPointerCapture(e.pointerId); } catch (er) { /* 已经松手 */ }
        draw(); if (S.tab === 'sticker') fill();
      };
      c.onpointermove = e => { if (!d || S.sel < 0) return; const [x, y] = at(e); Object.assign(S.stickers[S.sel], { x: x - d[0], y: y - d[1] }); draw(); };
      c.onpointerup = c.onpointercancel = () => { d = null; };
    };
    const slider = (name, v, min, max, step, fn) => el('label', {}, el('span', { style: { width: '90px' } }, name), el('input', { type: 'range', min, max, step, value: v, oninput: e => { fn(+e.target.value); draw(); } }));
    const T = {
      photo: () => {
        const s = S.shots[S.cur], one = el('input', { type: 'file', accept: 'image/*', style: { display: 'none' }, onchange: e => upload([...e.target.files], S.cur) });
        return [el('p', { class: 'small' }, tr('Pick a photo to retake or move.', '点一张照片，可以重拍或挪位置。')),
          el('div', { class: 'row' }, wins().map((w, i) => { const c = mk(w[2], w[3]); c.getContext('2d').drawImage(drawShot(i, w[2] * 2, w[3] * 2), 0, 0, w[2], w[3]); return el('button', { type: 'button', class: 'shot' + (i === S.cur ? ' on' : ''), 'aria-label': tr(`Photo ${i + 1}`, `第 ${i + 1} 张`), onclick: () => { S.cur = i; fill(); } }, c); })),
          el('div', { class: 'row' }, btn(tr('Retake with camera', '用相机重拍'), () => openCam(S.cur)), btn(tr('Replace with a file', '换一张照片'), () => one.click()), one, btn(tr('Flip this photo', '左右翻转'), () => { flip(s); draw(); fill(); }), wins().length > 1 && btn(tr('Flip all', '全部翻转'), () => { S.shots.forEach(flip); draw(); fill(); })),
          slider(tr('Zoom', '放大'), s.zoom, 1, 2.5, 0.05, v => { s.zoom = v; }), slider(tr('Left, right', '左右'), s.dx, -0.6, 0.6, 0.02, v => { s.dx = v; }), slider(tr('Up, down', '上下'), s.dy, -0.6, 0.6, 0.02, v => { s.dy = v; })];
      },
      frame: () => [el('div', { class: 'row' }, D.frames.map(f => el('button', { type: 'button', class: 'fr' + (S.frame === f.id ? ' on' : ''), onclick: () => { S.frame = f.id; draw(); fill(); } }, el('i', { style: { backgroundImage: `url("${DIR}${f.bg.instant}")`, backgroundPosition: 'bottom', backgroundSize: '160%' } }), tr(FRAME_EN[f.id], FRAME_ZH[f.id] || f.name)))),
        el('h3', {}, tr('Lettering', '字体')), el('div', { class: 'row' }, [['B', 'Script', '花体'], ['C', 'Serif', '细宋'], ['D', 'Handwriting', '手写']].map(([k, a, b]) => btn(tr(a, b), () => { S.style = k; draw(); fill(); }, (S.style || D.frames.find(f => f.id === S.frame).default_style) === k ? 'on' : '')))],
      // B 12/23 改版：10 个滤镜用自己的照片做缩图；强度、效果、套用到哪张
      filter: () => {
        const n = wins().length, tg = S.target < n ? S.target : -1, shot = S.shots[Math.max(0, tg)];
        const now = tg < 0 ? (S.each ? null : S.filter) : (S.each ? S.each[tg] : S.filter);
        const pill = (name, on, fn) => el('button', { type: 'button', class: 'pill' + (on ? ' on' : ''), 'aria-pressed': String(!!on), onclick: () => { play('sfx_click'); fn(); draw(); fill(); } }, name);
        const pick = id => { if (tg < 0) { S.filter = id; S.each = null; } else { S.each = S.each || wins().map(() => S.filter); S.each[tg] = id; } };
        const amt = el('output', {}, String(Math.round(S.amount * 100)));
        return [el('p', { class: 'small' }, friend ? tr('Pick a filter. With Pixel, you turn into a pixel character too!', '选一个滤镜，左边马上看到效果。选「像素」，你也会变成像素风！') : tr('Pick a filter and see it on the left.', '选一个滤镜，左边马上看到效果。')),
          el('div', { class: 'fls' }, FILTERS.map(f => el('button', { type: 'button', class: 'fl' + (now === f.id ? ' on' : ''), 'aria-pressed': String(now === f.id), onclick: () => { play('sfx_click'); pick(f.id); draw(); fill(); } }, filterThumb(shot, f.id), tr(f.name, FILTER_ZH[f.id])))),
          el('label', { class: 'set' }, el('span', {}, tr('Strength', '强度')), Object.assign(el('input', { type: 'range', min: 0, max: 100, step: 5, oninput: e => { S.amount = e.target.value / 100; amt.textContent = e.target.value; draw(); } }), { value: Math.round(S.amount * 100) }), amt),
          el('div', { class: 'set' }, el('span', {}, tr('Effects', '效果')), [['grain', 'Film grain', '颗粒'], ['vig', 'Dark edges', '暗角'], ['leak', 'Light leak', '漏光']].map(([k, a, b]) => pill((S[k] ? '✓ ' : '') + tr(a, b), S[k], () => { S[k] = !S[k]; }))),
          el('div', { class: 'set' }, el('span', {}, tr('Apply to', '套用到')), pill(tr('All', '全部'), tg < 0, () => { S.target = -1; }), wins().map((w, i) => pill(tr(`Photo ${i + 1}`, `第 ${i + 1} 张`), tg === i, () => { S.target = i; })))];
      },
      sticker: () => [el('p', { class: 'small' }, tr('Tap a sticker to add it, then drag it on the picture.', '点一下贴上去，再到左边拖动位置。')),
        S.sel >= 0 ? el('div', { class: 'row' }, btn(tr('Remove this sticker', '拿掉这个贴纸'), () => { S.stickers.splice(S.sel, 1); S.sel = -1; draw(); fill(); })) : null,
        el('div', { class: 'row' }, Object.entries(STICKER_N).flatMap(([k, n]) => [...Array(n).keys()].map(i => {
          const src = `${DIR}stickers/${k}/sticker_${String(i).padStart(2, '0')}.png`;
          return el('button', { type: 'button', class: 'st', 'aria-label': `${k} ${i + 1}`, onclick: async () => { const im = await pic(src), L = D.layouts[S.layout]; S.stickers.push({ src, x: Math.round(L.size[0] / 2 - im.width / 2), y: Math.round(Math.min(L.size[1] / 2, 200) - im.height / 2) }); S.sel = S.stickers.length - 1; play('sfx_stamp'); draw(); fill(); } }, el('img', { src, alt: '', loading: 'lazy' }));
        })))]
    };
    const names = { photo: ['Photos', '照片'], frame: ['Frame', '相框'], filter: ['Filter', '滤镜'], sticker: ['Stickers', '贴纸'] };
    const fill = () => {
      const top = body.scrollTop, same = body.dataset.tab === S.tab;
      tabs.replaceChildren(...Object.keys(names).map(k => btn(tr(...names[k]), () => { S.tab = k; fill(); }, S.tab === k ? 'on' : '')));
      body.replaceChildren(...T[S.tab]().filter(Boolean));
      body.dataset.tab = S.tab;
      body.scrollTop = same ? top : 0;
    };
    const save = btn(tr('Download', '下载图片'), async () => {
      save.disabled = true;
      const c = await compose(4, false);
      c.toBlob(b => {
        const u = URL.createObjectURL(b), a = el('a', { href: u, download: friend ? 'nianhao-photo-with-friends.png' : 'nianhao-photo-booth.png' });
        root.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
        save.disabled = false; save.textContent = tr('Saved! Download again', '已保存，再下载一次');
        log('download');
      }, 'image/png');
    }, 'go');
    page(tr('Make it yours', '装饰你的照片'), () => { S.stickers = []; S.sel = -1; setup(); }, holder, el('div', { class: 'panel edit' }, tabs, body, el('div', { class: 'foot' }, btn(tr('Start over', '重新拍'), () => { printed = false; S.shots = []; S.stickers = []; S.sel = -1; setup(); }), save)));
    fill();
    draw();
    if (!printed) { printed = true; play('sfx_photo_print'); }   // 照片从机器里出来
  }

  setup();
  return { S, close: quit, compose };
}
