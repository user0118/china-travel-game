// 《年好！》介绍网页：#页面名 切换页面。文字在 content.js，核查题在 data.js
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lang = navigator.language.startsWith('zh') ? 'zh' : 'en';
try { lang = localStorage.getItem('nianhao_site_lang') || lang; } catch (e) { /* 没有就算了 */ }
const t = v => (v == null ? '' : typeof v === 'object' ? v[lang] : v), T = v => esc(t(v));
const im = n => `img/${n}.webp`;
const claim = id => DATA.claims.find(c => c.id === id);
const TOP = Object.keys(PAGES).filter(k => PAGES[k].nav);
const link = k => `<a href="#${k}">${T(PAGES[k].title)}</a>`;
let page = 'home', stop = () => {};

// ---------- 顶栏、页脚 ----------
function chrome() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  const cat = (PAGES[page] || {}).cat || page;
  $('#skip').textContent = t(UI.skip);
  $('#top').innerHTML = `<div class="wrap"><a class="brand" href="#home"><img src="${im('logo')}" alt="" class="pix"><span>${T(UI.brand)}</span></a>
    <nav id="nav" aria-label="${T(UI.menu)}"><a href="#home" ${page === 'home' ? 'aria-current="page"' : ''}>${lang === 'zh' ? '首页' : 'Home'}</a>${TOP.map(k => `<a href="#${k}" ${cat === k ? 'aria-current="page"' : ''}>${T(PAGES[k].short || PAGES[k].title)}</a>`).join('')}</nav>
    <button class="tool" id="bgm"></button><button class="tool" id="find">${T(UI.search)}</button><button class="tool" id="lang" lang="${lang === 'zh' ? 'en' : 'zh'}">${lang === 'zh' ? 'EN' : '中文'}</button>
    <a class="play" href="${PLAY}">${T(UI.play)}</a><button class="tool" id="menu" aria-expanded="false" aria-controls="nav">${T(UI.menu)}</button></div>`;
  $('#find').onclick = openSearch;
  $('#lang').onclick = () => { lang = lang === 'zh' ? 'en' : 'zh'; try { localStorage.setItem('nianhao_site_lang', lang); } catch (e) { /* 同上 */ } const y = scrollY; render(); scrollTo(0, y); $('#lang').focus(); };
  $('#menu').onclick = e => e.target.setAttribute('aria-expanded', $('#nav').classList.toggle('on'));
  $('#nav').onclick = () => $('#nav').classList.remove('on');
  $('#foot').innerHTML = `<div class="wrap">${mapHTML()}<div class="legal"><span>© 2026 ${lang === 'zh' ? '《年好！Nian Hao!》小组。课程作品，非商业用途。' : 'The Nian Hao! team. A course project, not for commercial use.'}</span>
    <span>${lang === 'zh' ? '字体 Fusion Pixel（OFL 1.1），引擎 Phaser（MIT）。其他素材见' : 'Font: Fusion Pixel (OFL 1.1). Engine: Phaser (MIT). Other credits:'} ${link('sources')}，<a href="${REPO}">GitHub</a></span></div></div>`.replace('，<a href="http', lang === 'zh' ? '，<a href="http' : ', <a href="http');
}
const mapHTML = () => { const tree = k => `<li><a href="#${k}">${T(PAGES[k].title)}</a>${PAGES[k].kids ? `<ul>${PAGES[k].kids.map(tree).join('')}</ul>` : ''}</li>`; return `<nav class="map" aria-label="${T(PAGES.sitemap.title)}"><ul>${TOP.map(tree).join('')}</ul></nav>`; };

// ---------- 首页 ----------
function home() {
  return `<section id="walk"><div id="stage">${WALK.map((s, i) => `<div class="scene" style="z-index:${9 - i}"><img src="${im(s.img)}" alt="" ${i > 1 ? 'loading="lazy"' : ''}></div>`).join('')}
    <div style="position:absolute;inset:0;z-index:12" id="over"><canvas id="sky"></canvas><div class="shade"></div>
    <div class="walker" id="w1"></div><div class="walker" id="w2"></div>
    <div id="hero"><h1><img src="${im('logo_big')}" alt="年好！Nian Hao!" width="640" height="679"></h1><p>${T(UI.tag)}</p><div class="go"><a class="btn" href="${PLAY}">${T(UI.play)}</a><a class="btn alt" href="#film" data-film>${T(UI.film)}</a></div><small>${T(UI.down)} <i>▼</i></small></div>
    <div id="hud" hidden>${WALK.slice(1).map((s, i) => `<button data-to="${i + 1}">${T(s.name)}</button>`).join('')}</div>
    <div id="talk" class="frame orn" hidden><div class="in" aria-live="polite"></div></div></div></div></section>
  <div class="eaves"></div>
  <section class="band nightB"><div class="wrap two"><div class="screen"><img src="${im('dinner')}" alt="" loading="lazy"></div><div><h2>${T(HOME.storyT)}</h2><p class="lead">${T(HOME.storyP)}</p><p style="margin-top:22px"><a class="btn" href="#story">${T(PAGES.story.title)}</a></p></div></div></section><div class="eaves"></div>
  <section class="band wallB"><div class="wrap"><h2>${T(HOME.table)}</h2><p class="lead">${T(HOME.tableP)}</p>${tableHTML()}<p style="margin-top:34px"><a class="btn" href="#g20">${T(PAGES.g20.title)}</a><a class="btn alt" href="#friends">${T(PAGES.friends.title)}</a></p></div></section><div class="eaves"></div>
  <section class="band nightB" id="film"><div class="wrap two"><div class="screen"><video controls preload="none" playsinline poster="media/film.jpg" src="media/film.mp4"></video></div><div><h2>${T(HOME.film)}</h2><p class="lead">${T(HOME.filmP)}</p></div></div></section>
  <section class="band paperB"><div class="wrap"><h2>${T(HOME.check)}</h2><p class="lead">${T(HOME.checkP)}</p><div class="nums">${HOME.nums.map(([n, l]) => `<div><b>${n}</b><span>${T(l)}</span></div>`).join('')}</div>
    <p class="lead" style="font-size:16px;color:var(--soft)">${T(HOME.numNote)}</p><p style="margin-top:22px"><a class="btn" href="#claims">${T(PAGES.claims.title)}</a><a class="btn alt" href="#tested">${T(PAGES.tested.title)}</a></p></div></section><div class="eaves"></div>
  <section class="band wallB"><div class="wrap two r"><div><h2>${T(HOME.fair)}</h2><p class="lead">${T(HOME.fairP)}</p><p class="lead px" id="gameP" style="font-size:21px;line-height:1.6;color:#ffe3a3"></p></div>
    <div><div class="tabs" role="tablist">${HOME.games.map(([k, n], i) => `<button role="tab" data-g="${i}" aria-selected="false"><img src="${im('st_' + k)}" alt="" class="pix">${T(n)}</button>`).join('')}</div><div class="screen"><video id="clip" muted loop playsinline preload="metadata"></video></div></div></div></section>
  <div class="eaves"></div><section class="band nightB"><div class="wrap two"><div class="fan"><img src="${im('strip_b')}" alt="" loading="lazy"><img src="${im('strip_c')}" alt="" loading="lazy"></div><div><h2>${T(BOOTH.homeT)}</h2><p class="lead">${T(BOOTH.homeP)}</p><p style="margin-top:22px"><a class="btn" href="#booth">${T(PAGES.booth.title)}</a></p></div></div></section>
  <section class="finale"><img src="${im('nextyear')}" alt="" loading="lazy"><div><h2>${T(HOME.end)}</h2><a class="btn" href="${PLAY}">${T(UI.play)}</a><p class="lead" style="margin:26px auto 0">${T(HOME.endP)}</p></div></section>`;
}

// 八位旅伴坐在圆桌边：位置和游戏里同一条弧线
function tableHTML() {
  const row = DATA.friends.map(f => f.code); row.splice(4, 0, 'mimi');
  const seats = row.map((c, i) => { const dx = (i - 4) * 60.5, k = Math.min(1, (Math.abs(dx) + 34) / 295); return { c, x: 320 + dx, y: 261 - 46 * Math.sqrt(1 - k * k) }; }).sort((a, b) => a.y - b.y);
  return `<div id="tableBox"><div id="say" class="frame" hidden></div><i id="tail" hidden></i><span class="plate" id="hint">${lang === 'zh' ? '点击旅伴，听取提案' : 'Select a friend to hear a proposal'}</span><div id="tableWrap"><div id="table"><img src="${im('table')}" alt="">${seats.map(({ c, x, y }) => { const f = DATA.friends.find(q => q.code === c), w = c === 'mimi' ? 103 : 77;
    return `<button data-c="${c}" aria-pressed="false" aria-label="${f ? T(f.name) : 'Mimi'}" style="left:${x / 6.4}%;top:${(y - 30) / 3.3}%;width:${w / 6.4}%"><img src="${im(f ? 'f_' + c : 'm_smile')}" alt=""></button>`; }).join('')}<img src="${im('table_front')}" alt=""></div></div></div>`;
}
// 点谁谁说话：气泡从他头上冒出来，字一个一个出，嘴跟着动；再点一次收起来
function tableOn() {
  const box = $('#tableBox'), say = $('#say'), tail = $('#tail'), wrap = $('#tableWrap'); let who = '', timer = 0;
  const face = (c, open) => { const m = $(`#table [data-c="${c}"] img`); if (m) m.src = im(c === 'mimi' ? (open ? 'm_wink' : 'm_smile') : (open ? 'g_' : 'f_') + c); };
  const place = () => {   // 尖角对准说话的人；气泡不超出画面
    if (!who) return;
    const B = box.getBoundingClientRect(), b = $(`#table [data-c="${who}"]`).getBoundingClientRect(), w = say.offsetWidth, x = Math.max(34, Math.min(B.width - 34, b.left + b.width / 2 - B.left)), l = Math.max(0, Math.min(B.width - w, x - w / 2));
    say.style.left = l + 'px'; tail.style.left = Math.max(l + 34, Math.min(l + w - 34, x)) + 'px';
    const y = B.bottom - b.top - b.height * .06; say.style.bottom = y + 18 + 'px'; tail.style.bottom = y - 4 + 'px';
  };
  const hush = () => { clearInterval(timer); if (who) face(who, false); $$('#table button').forEach(b => b.setAttribute('aria-pressed', false)); who = ''; say.hidden = tail.hidden = true; };
  const talk = c => {
    const same = c === who; hush(); if (same) return;
    who = c; $('#hint').hidden = true;
    const btn = $(`#table [data-c="${c}"]`), f = DATA.friends.find(q => q.code === c), line = f ? t(f.plan) : lang === 'zh' ? '各位旅伴都带来了自己的提案，点击他们听一听吧。' : 'Every friend has brought a proposal. Select one to listen.';
    btn.setAttribute('aria-pressed', true);
    say.innerHTML = `<span class="plate">${f ? T(f.name) : lang === 'zh' ? '咩咩' : 'Mimi'}</span>${f ? `<span class="topic">${T(f.topic)}</span><b>${esc(f.hi)}</b>` : ''}<p aria-label="${esc(line)}">${[...line].map(x => `<span aria-hidden="true">${esc(x)}</span>`).join('')}</p>`;
    say.hidden = tail.hidden = false;
    if (wrap.scrollWidth > wrap.clientWidth) wrap.scrollLeft = btn.offsetLeft - wrap.clientWidth / 2;
    place();
    const L = $$('p span', say); let n = 0;
    if (calm) { L.forEach(x => x.classList.add('on')); return face(c, true); }
    timer = setInterval(() => { if (n < L.length) { L[n].classList.add('on'); face(c, n % 6 < 3); n++; } else { clearInterval(timer); face(c, true); } }, lang === 'zh' ? 55 : 28);
  };
  $$('#table button').forEach(b => { b.onclick = () => talk(b.dataset.c); });
  wrap.addEventListener('scroll', place, { passive: true }); new ResizeObserver(place).observe(box);
  wrap.scrollLeft = (wrap.scrollWidth - wrap.clientWidth) / 2;
}

function homeOn() {
  tableOn();
  const stage = $('#stage'), walk = $('#walk'), scenes = $$('.scene'), talk = $('#talk'), hud = $('#hud'), hero = $('#hero'), w1 = $('#w1'), w2 = $('#w2'), sky = $('#sky');
  const N = WALK.length, END = N - 1 + .55, VX = 320, VY = 168, guess = {};
  let u = 1, W = 0, H = 0, p = 0, shown = -1, last = 0, lastP = 0, raf = 0, alive = true;
  w1.style.backgroundImage = `url(${im('player')})`; w2.style.backgroundImage = `url(${im('mimi')})`;
  const size = () => { W = stage.clientWidth; H = stage.clientHeight; u = Math.max(W / 640, H / 360); sky.width = Math.ceil(W / 3); sky.height = Math.ceil(H / 3); draw(); };
  const zoom = k => (k <= 0 || calm ? 1 : 1 + .3 * k + 9 * Math.max(0, k - .62) ** 1.6);
  const toY = q => walk.offsetTop + q / END * (walk.offsetHeight - H);

  function draw() {
    p = Math.max(0, Math.min(END, (scrollY - walk.offsetTop) / (walk.offsetHeight - H) * END));
    scenes.forEach((s, i) => {
      const k = p - i, on = k > -.45 && k < 1;
      s.style.visibility = on ? 'visible' : 'hidden';
      if (!on) return;
      const z = zoom(k) * u;
      s.style.transform = `translate(${(VX - 320) * u - VX * z}px,${(VY - 180) * u - VY * z}px) scale(${z})`;
      s.style.opacity = i === N - 1 ? 1 : Math.max(0, Math.min(1, (1 - k) / .26));
    });
    const h = Math.max(0, 1 - p / .32);
    hero.style.opacity = h; hero.style.transform = `translateY(${-p * H * .25}px)`; hero.style.visibility = h ? 'visible' : 'hidden';
    hud.hidden = p < .5;
    const i = Math.max(0, Math.min(N - 1, Math.floor(p + .14))), k = p - i, open = i > 0 && k < .6;
    $$('button', hud).forEach((b, n) => { b.setAttribute('aria-current', n + 1 === i); b.classList.toggle('ok', n + 1 in guess); });
    if (open && shown !== i) { shown = i; speak(i); }
    talk.hidden = !open;
    // 走路：滚动时背对我们往里走，停下来就转身
    const base = open ? Math.min(talk.offsetHeight + H * .02 - 12, H * .5) : H * .13, sc = Math.min(u * 1.7, H / 210);
    [[w1, -19], [w2, 19]].forEach(([w, dx]) => { w.style.left = W / 2 - 16 + dx * sc + 'px'; w.style.bottom = base + 'px'; w.style.transform = `scale(${sc})`; w.style.opacity = Math.max(0, Math.min(1, (p - .3) / .2)); });
  }
  function speak(i) {
    const s = WALK[i], c = claim(s.claim), g = guess[i];
    $('.in', talk).innerHTML = `<span class="plate">${lang === 'zh' ? '咩咩' : 'Mimi'}</span><img class="face" src="${im('m_' + (g == null ? s.face : g === c.a ? 'wink' : 'deadpan'))}" alt="">` + (g == null
      ? `<p>${lang === 'zh' ? '有个帖子说' : 'A post says'}${lang === 'zh' ? '：「' : ': “'}${T(c.q)}${lang === 'zh' ? '」真的吗？' : '” Really?'}</p><div class="tf"><button data-v="1">${T(UI.yes)}</button><button data-v="0">${T(UI.no)}</button></div>`
      : `<div><p class="why">${T(g === c.a ? UI.right : UI.wrong)}${lang === 'zh' ? '' : ' '}${T(c.why)}</p><p class="by">${T(UI.src)}: <a href="${esc(c.url)}">${esc(c.src)}</a></p></div><span class="stampT ${c.a ? 't' : ''}">${T(c.a ? UI.yes : UI.no)}</span>`);
    $$('.tf button', talk).forEach(b => { b.onclick = () => { guess[i] = b.dataset.v === '1'; speak(i); draw(); boom(W / 2, H * .25); }; });
  }
  hud.onclick = e => { const n = e.target.dataset.to; if (n) scrollTo({ top: toY(+n + .12), behavior: calm ? 'auto' : 'smooth' }); };
  $('[data-film]').onclick = e => { e.preventDefault(); $('#film').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); const v = $('#film video'); v.play().catch(() => {}); };

  // 烟花：点天空就放一朵
  const q = sky.getContext('2d'), sparks = [], COL = ['#f0c04a', '#ff7a4a', '#ffe9b0', '#ff5a5a', '#8fd0c0'];
  function boom(x, y) { if (calm) return; const c = COL[Math.random() * 5 | 0], n = 46; for (let i = 0; i < n; i++) { const a = i / n * 6.283, v = .5 + (i % 3) * .42; sparks.push({ x: x / 3, y: y / 3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, c }); } wake(); }
  hero.addEventListener('pointerdown', e => { if (!e.target.closest('a')) { const r = stage.getBoundingClientRect(); boom(e.clientX - r.left, e.clientY - r.top); } });
  let next = 0, foot = 0;
  function tick(now) {
    raf = 0; if (!alive) return;
    const near = scrollY < walk.offsetTop + walk.offsetHeight;
    if (p < .4 && now > next && !calm && !document.hidden) { next = now + 1500; boom(W * (.12 + Math.random() * .76), H * (.1 + Math.random() * .22)); }
    q.clearRect(0, 0, sky.width, sky.height);
    for (let i = sparks.length; i--;) { const s = sparks[i]; s.x += s.vx; s.y += s.vy; s.vx *= .975; s.vy = s.vy * .975 + .012; s.l -= .016; if (s.l <= 0) { sparks.splice(i, 1); continue; } q.globalAlpha = s.l > .4 ? 1 : s.l * 2.5; q.fillStyle = s.c; q.fillRect(s.x | 0, s.y | 0, 2, 2); }
    q.globalAlpha = 1;
    if (Math.abs(p - lastP) > .0004) { last = now; foot += Math.abs(p - lastP) * 46; lastP = p; }
    const go = now - last < 180, f = calm ? 0 : Math.floor(foot) % 4;
    w1.style.backgroundPosition = go ? `${-32 * f}px -144px` : '-32px 0'; w2.style.backgroundPosition = go ? `${-32 * f}px -192px` : `${now % 3000 < 160 ? -64 : 0}px 0`;
    if (near) wake();
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const onScroll = () => { draw(); wake(); };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', size); size(); wake();

  // 庙会：切换小游戏录像
  const clip = $('#clip'), pick = i => { $$('[data-g]').forEach((b, n) => b.setAttribute('aria-selected', n === i)); clip.src = `media/${HOME.games[i][0]}.mp4`; if (!calm) clip.play().catch(() => {}); $('#gameP').textContent = t(HOME.games[i][2]); };
  $$('[data-g]').forEach((b, i) => { b.onclick = () => pick(i); }); pick(0);
  const io = new IntersectionObserver(es => es.forEach(e => { if (calm) return; if (e.isIntersecting) clip.play().catch(() => {}); else clip.pause(); })); io.observe(clip);
  return () => { alive = false; cancelAnimationFrame(raf); removeEventListener('scroll', onScroll); removeEventListener('resize', size); io.disconnect(); };
}

// ---------- 内页 ----------
const tile = k => `<a class="tile frame" href="#${k}"><img src="${im(PAGES[k].img)}" alt="" loading="lazy"><div><h3>${T(PAGES[k].title)}</h3>${T(PAGES[k].sum || PAGES[k].intro)}</div></a>`;
const verdict = c => `<span class="v ${c.folk ? 'f' : c.a ? 't' : ''}">${T(c.folk ? L('民俗', 'Folk') : c.a ? UI.yes : UI.no)}</span>`;
const claimHTML = c => `<details class="q" id="claim-${c.id}" data-k="${esc([c.q.zh, c.q.en, c.why.zh, c.why.en, c.src].join(' ').toLowerCase())}" data-c="${c.city}"><summary>${verdict(c)}<span>${T(c.q)}</span></summary><div><p>${T(c.why)}</p>${c.tip ? `<p><b>${lang === 'zh' ? '小提示：' : 'Tip: '}</b>${T(c.tip)}</p>` : ''}<small>${T(UI.src)}: ${c.url ? `<a href="${esc(c.url)}">${esc(c.src)}</a>` : esc(c.src)}${c.date ? `　${T(UI.checked)}: ${c.date}` : ''}</small></div></details>`;
const cardHTML = c => { const f = CARDFIX[c.id], S = f ? f[0] : c.steps, P = f ? f[1] : c.tips; return `<article class="frame" id="card-${c.id}"><h3>${T(c.title)}</h3><ol>${S.map(s => `<li>${T(s)}</li>`).join('')}</ol><ul>${P.map(s => `<li>${T(s)}</li>`).join('')}</ul><small>${T(UI.src)}: ${c.url ? `<a href="${esc(c.url)}">${esc(c.src)}</a>` : esc(c.src.split(' Card binding')[0])}</small></article>`; };
const bars = (rows, max, unit = '') => `<div class="bars">${rows.map(([l, n, dim]) => `<div><span>${T(l)}</span><i class="${dim ? 'dim' : ''}" style="width:${n / max * 100}%">${n.toLocaleString('en')}${unit}</i></div>`).join('')}</div>`;

const pad = n => String(n).padStart(2, '0');
const sayHTML = (i, n, x) => `<div class="line"><img src="${im(i)}" alt="" class="pix"><blockquote class="frame"><span class="plate">${T(n)}</span>${T(x)}</blockquote></div>`;
const EXTRA = {
  story: () => STORY.map(c => `<section class="chap"><div class="screen"><img src="${im(c.img)}" alt=""></div><div><small>${T(c.d)}</small><h2>${T(c.h)}</h2>${t(c.p)}</div>
    <div class="lines">${c.say.map(([i, n, x]) => sayHTML(i, n, x)).join('')}</div><p class="why"><b>${lang === 'zh' ? '设计意图' : 'Why'}</b>${T(c.why)}</p></section>`).join('') + `<p style="margin:44px 0"><a class="btn" href="#g20">${T(PAGES.g20.title)}</a><a class="btn alt" href="#route">${T(PAGES.route.title)}</a></p>`,
  g20: () => `<h2>${T(G20.layT)}</h2><ol class="lay">${G20.lay.map(([h, p]) => `<li class="frame"><h3>${T(h)}</h3><p>${T(p)}</p></li>`).join('')}</ol>${tableHTML()}
    <h2>${T(G20.mapT)}</h2><p class="txt">${T(G20.mapP)}</p><div class="scroll"><table><thead><tr>${G20.th.map(x => `<th scope="col">${T(x)}</th>`).join('')}</tr></thead><tbody>${DATA.friends.map(f => `<tr><th scope="row"><img src="${im('f_' + f.code)}" alt="" class="pix">${T(f.name)}</th><td>${T(f.idea)}</td><td>${T(FR[f.code].mean)}</td><td>${T(FR[f.code].area)}</td></tr>`).join('')}</tbody></table></div>
    <p class="txt note">${T(G20.note)} ${T(G20.srcs)}${G20SRC.map(([n, u]) => `<a href="${u}">${esc(n)}</a>`).join(lang === 'zh' ? '，' : ', ')}</p><h2>${T(G20.otherT)}</h2><div class="txt">${t(G20.other)}</div>`,
  friends: () => ['jp', 'us', 'de', 'gb', 'in', 'mx', 'id', 'br'].map(c => { const f = DATA.friends.find(x => x.code === c), F = FR[c], z = lang === 'zh';
    return `<article class="fr frame"><img src="${im('f_' + c)}" alt="" class="pix"><div><h3>${T(f.name)}<small>${T(F.country)}　${T(F.where)}</small></h3><p>${T(f.intro)}</p><dl>
      <div><dt>${z ? '请玩家核实' : 'Asks you to check'}</dt><dd>${T(f.ask)}</dd></div><div><dt>${z ? '临别时说起' : 'Says before you part'}</dt><dd>${T(f.hint)}</dd></div>
      <div class="on"><dt>${z ? '圆桌上的提案' : 'Proposal at the table'}</dt><dd><b>${T(f.idea)}</b>${T(f.plan)}</dd></div></dl></div></article>`; }).join(''),
  meeting: () => `<ol class="steps">${G20.steps.map(s => `<li><img src="${im(s.img)}" alt=""><div><h3>${T(s.h)}</h3>${T(s.p)}</div></li>`).join('')}</ol>${tableHTML()}<h2>${T(G20.whyT)}</h2><div class="txt">${t(G20.why)}</div>`,
  booth: () => `<h2>${T(BOOTH.modeT)}</h2><div class="prints">${BOOTH.modes.map(([i, h, p]) => `<figure><div><img src="${im(i)}" alt="${T(h)}"></div><figcaption><h3>${T(h)}</h3>${T(p)}</figcaption></figure>`).join('')}</div>
    <h2>${T(BOOTH.stepT)}</h2><ol class="steps">${BOOTH.steps.map(s => `<li><img src="${im(s.img)}" alt=""><div><h3>${T(s.h)}</h3>${T(s.p)}</div></li>`).join('')}</ol>
    <h2>${T(BOOTH.privT)}</h2><p class="txt">${T(BOOTH.priv)}</p><p class="txt note">${T(BOOTH.note)}</p>`,
  results: () => `<div class="tiles">${FILES.map(([i, h, n, p]) => `<a class="tile frame" href="${h}"><img src="${im(i)}" alt="" loading="lazy"><div><h3>${T(n)}</h3>${T(p)}</div></a>`).join('')}</div>`,
  slides: () => `${SLIDES.draft ? `<p class="txt note">${lang === 'zh' ? `当前展示的是 ${SLIDES.draft} 的版本，答辩终稿将在此更新。` : `This is the version of ${SLIDES.draft}. The final slides will be added here.`}</p>` : ''}
    <div id="deck" tabindex="0" role="group" aria-label="${T(PAGES.slides.title)}"><div class="screen" id="slide"></div><div class="bar"><button class="btn alt" data-d="-1">${lang === 'zh' ? '上一页' : 'Back'}</button><output id="no"></output><button class="btn" data-d="1">${lang === 'zh' ? '下一页' : 'Next'}</button></div>
    <div id="thumbs">${Array.from({ length: SLIDES.n }, (_, i) => `<button data-i="${i + 1}" aria-label="${i + 1}"><img src="slides/t${pad(i + 1)}.webp" alt="" loading="lazy"></button>`).join('')}</div></div>`,
  mimi: () => `<div style="display:flex;flex-wrap:wrap;gap:20px;margin-top:20px">${['smile', 'wink', 'surprised', 'worried', 'deadpan', 'bonk'].map(f => `<img class="pix" src="${im('m_' + f)}" alt="" style="width:154px">`).join('')}</div>`,
  handbook: () => findHTML(DATA.claims) + `<h2>${T(PAGES.cards.title)}</h2><div class="svc">${DATA.cards.map(cardHTML).join('')}</div>`,
  claims: () => findHTML(DATA.claims),
  cards: () => `<div class="svc">${DATA.cards.map(cardHTML).join('')}</div>`,
  comments: () => `<div class="txt"><h2>${lang === 'zh' ? '评论以情绪表达为主，提问较少' : 'Most comments react, few ask'}</h2><p>${lang === 'zh' ? '我们从 6,646 条评论中抽取 400 条进行编码，每条归入一个类型。其中约六分之一为关于中国的事实性说法，提问仅占 4%。' : 'We took 400 of the 6,646 comments and gave each one type. About one in six states a "fact" about China. Only 4% ask a question.'}</p></div>
    ${bars([[L('感受', 'Reaction'), 44], [L('说法', 'Claim'), 16.5], [L('提问', 'Question'), 4.2], [L('经历', 'Experience'), 2.5], [L('无关', 'Off-topic'), 32.8, 1]], 44, '%')}
    <div class="txt"><h2>${lang === 'zh' ? '说法集中于年俗与饮食' : 'Most claims are about customs and food'}</h2><p>${lang === 'zh' ? '在 83 条说法与提问中，以下四类主题占比最高，另有 19 条归入「其他」。游戏题目即以此为选题依据。' : 'Among 83 claims and questions, these four topics lead. Another 19 were "other". The questions in the game started here.'}</p></div>
    ${bars([[L('年俗礼仪', 'Customs'), 13], [L('饮食', 'Food'), 11], [L('安全与印象', 'Safety'), 9], [L('交通与春运', 'Transport'), 8]], 13)}
    <div class="txt"><h2>${lang === 'zh' ? '2023 至 2026 年春节的评论数量' : 'Comments over four festivals'}</h2></div>${bars([['2023', 1873], ['2024', 1788], ['2025', 1535], ['2026', 1450]], 1873)}
    <div class="txt"><h2>${lang === 'zh' ? '数据的局限' : 'What these numbers cannot tell'}</h2><p>${lang === 'zh' ? '评论仅反映留言者的看法，不能代表全体来华游客。两位编码员先独立编码同一组 40 条评论，类型一致率为 70%（κ = 0.53），主题一致率为 85%（κ = 0.73），统一规则后再完成其余编码。原始评论仅在组内保存，本页只呈现汇总数据。' : 'Comments speak for the people who wrote them, not for all visitors. Two coders first coded the same 40 comments. They agreed on type 70% of the time (κ = 0.53) and on topic 85% (κ = 0.73), then settled the rules before going on. Raw comments stay inside the team. Only totals are shown here.'}</p></div>`,
  voices: () => `<div class="quote">${QUOTES.map(([q, c]) => `<blockquote class="frame">${esc(q)}<cite>${T(c)}</cite></blockquote>`).join('')}</div><div class="txt"><p>${lang === 'zh' ? '受访人数有限，且均为留学生而非短期游客，因此访谈内容仅作为选题线索，不作为结论。' : 'This is a small group of students, not short-term visitors. We used what they said as leads, not as findings.'}</p></div>`,
  process: () => `<ol class="steps">${[['room', L('选题', 'Find'), L('分析旅行视频的评论，筛选出可以查证的说法。', 'Read what people say under travel videos and pick claims that can be checked.')], ['dinner', L('采访', 'Ask'), L('访谈五位留学生，了解他们对春节的认知来源，以及在华生活中遇到的困难。', 'Interview five students about what they know of the festival and where they got stuck.')], ['beijing2', L('核实', 'Check'), L('查找官方或主流媒体来源，逐条对照原文并记录核对日期；具备条件的项目由组员亲自实测。', 'Find an official or major news source, open the page, and write down the date. If we can try it ourselves, we do.')], ['chengdu', L('呈现', 'Show'), L('将说法编写为题目，置于对应城市。玩家先作判断，再查看答案、解释与出处。', 'Turn it into a question in the right city. Players guess first, then get the answer, the reason and the source.')]].map(([i, h, x]) => `<li><img src="${im(i)}" alt=""><div><h3>${T(h)}</h3>${T(x)}</div></li>`).join('')}</ol>
    <h2>${lang === 'zh' ? '画面分层：以圆桌会议为例' : 'Layered scenes: the round table'}</h2><p class="txt">${lang === 'zh' ? '人物需要位于桌面后方，且到场的旅伴因玩家选择而异，因此该场景拆分为背景、人物、前景与界面四层。拖动滑杆可查看分层结构。' : 'Friends sit behind the table, and who comes changes every time. So the scene is split into four layers. Drag the slider to pull them apart.'}</p>
    <div id="layers"><div><section><img src="${im('table')}" alt=""><b>${lang === 'zh' ? '背景' : 'Background'}</b></section><section style="overflow:hidden">${['jp', 'us', 'gb', 'de', 'in', 'mx', 'id', 'br'].map((c, i) => `<img src="${im('f_' + c)}" alt="" style="inset:auto;left:${6 + i * 11}%;bottom:34%;width:12%;height:auto;box-shadow:none;background:none">`).join('')}<b>${lang === 'zh' ? '人物' : 'People'}</b></section><section><img src="${im('table_front')}" alt=""><b>${lang === 'zh' ? '前景' : 'Front'}</b></section><section><span class="frame" style="position:absolute;inset:4% 6% auto;height:auto;width:auto;box-shadow:none;background:none;font:20px/1.4 var(--px);text-align:center">${lang === 'zh' ? '点击旅伴，了解他的提案。' : 'Select a friend to hear their proposal.'}</span><b style="top:auto;bottom:8px">${lang === 'zh' ? '界面' : 'Interface'}</b></section></div></div>
    <p style="text-align:center"><input type="range" id="pull" min="0" max="100" value="55" aria-label="${lang === 'zh' ? '拉开图层' : 'Pull layers apart'}"></p>`,
  sitemap: () => `<div style="font-size:18px">${mapHTML()}</div>`
};
const findHTML = cs => `<div class="find" role="search"><input type="search" id="q" placeholder="${T(UI.ph)}" aria-label="${T(UI.search)}">${Object.keys(CITY).map(k => `<button data-city="${k}" aria-pressed="false">${T(CITY[k])}</button>`).join('')}</div><div id="list">${cs.map(claimHTML).join('')}</div><p id="none" hidden>${T(UI.none)}</p>`;

function inner(k) {
  const P = PAGES[k], cat = P.cat || k, root = PAGES[cat] || P, sibs = P.up ? PAGES[P.up].kids : root.kids;
  const crumb = [P.cat, P.up].filter(Boolean).map(link).join('　/　');
  return `<div class="head"><img src="${im(P.img)}" alt=""><div class="wrap">${crumb ? `<nav>${crumb}</nav>` : ''}<h1>${T(P.title)}</h1></div></div>
    ${sibs ? `<nav class="sub"><div class="wrap">${sibs.map(s => `<a href="#${s}" ${s === k || (P.up === s) ? 'aria-current="page"' : ''}>${T(PAGES[s].title)}</a>`).join('')}</div></nav>` : ''}
    <div class="page"><div class="wrap">${P.intro ? `<p class="lead" style="margin:0 0 34px">${T(P.intro)}</p>` : ''}
    ${P.fact ? `<dl class="fact frame">${P.fact.map(([a, b]) => `<div><dt>${T(a)}</dt><dd>${T(b)}</dd></div>`).join('')}</dl>` : ''}
    ${P.body ? `<div class="side"><div class="txt">${t(P.body)}</div>${k === 'mimi' ? '' : `<img src="${im({ alipay: 'm_wink', train: 'm_surprised', ai: 'm_deadpan', shanghai: 'f_us', beijing: 'm_worried', chengdu: 'm_bonk', chaoshan: 'g_br' }[k] || 'm_smile')}" alt="" class="pix">`}</div>` : ''}
    ${P.steps ? `<ol class="steps">${P.steps.map(s => `<li><img src="${im(s.img)}" alt=""><div><h3>${T(s.h)}</h3>${T(s.p)}</div></li>`).join('')}</ol>` : ''}
    ${P.city ? `<h2>${lang === 'zh' ? '本站核查的说法' : 'Claims you check here'}</h2>${DATA.claims.filter(c => c.city === P.city).map(claimHTML).join('')}<h2>${lang === 'zh' ? '本站获得的服务卡' : 'Service cards you collect'}</h2><div class="svc">${DATA.cards.filter(c => c.city === P.city).map(cardHTML).join('')}</div>` : ''}
    ${EXTRA[k] ? EXTRA[k]() : ''}
    ${P.kids && !['handbook', 'results'].includes(k) ? `<div class="tiles">${P.kids.map(tile).join('')}</div>` : ''}
    ${['game', 'story', 'g20'].includes(cat) ? `<p style="margin-top:44px"><a class="btn" href="${PLAY}">${T(UI.play)}</a></p>` : ''}</div></div>`;
}
// 答辩 PPT：按钮、方向键、滑动、缩略图都能翻页
function deckOn() {
  let n = 1, x0 = null; const d = $('#deck');
  const go = i => { n = Math.max(1, Math.min(SLIDES.n, i));
    $('#slide').innerHTML = n === SLIDES.film ? '<video controls preload="none" playsinline poster="media/film.jpg" src="media/film.mp4"></video>' : `<img src="slides/${pad(n)}.webp" alt="${T(PAGES.slides.title)} ${n}">`;
    $('#no').textContent = `${n} / ${SLIDES.n}`; $$('#deck [data-d]').forEach(b => { b.disabled = +b.dataset.d < 0 ? n === 1 : n === SLIDES.n; });
    $$('#thumbs button').forEach(b => { const on = +b.dataset.i === n; if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); if (on) $('#thumbs').scrollLeft = b.offsetLeft - $('#thumbs').offsetLeft - 80; }); };
  $$('#deck [data-d]').forEach(b => { b.onclick = () => go(n + +b.dataset.d); }); $$('#thumbs button').forEach(b => { b.onclick = () => go(+b.dataset.i); });
  d.onkeydown = e => { if (e.target.tagName === 'VIDEO') return; const m = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (m) { e.preventDefault(); go(n + m); } };
  $('#slide').ontouchstart = e => { x0 = e.touches[0].clientX; }; $('#slide').ontouchend = e => { const m = e.changedTouches[0].clientX - x0; if (Math.abs(m) > 50) go(n - Math.sign(m)); };
  go(1);
}
function innerOn(k) {
  if ($('#table')) tableOn();
  if ($('#deck')) deckOn();
  const cur = $('.sub [aria-current]'), row = $('.sub .wrap'); if (cur) row.scrollLeft = cur.offsetLeft - row.offsetLeft - 20;
  const box = $('#q');
  if (box) {
    let city = '';
    const run = () => { const w = box.value.trim().toLowerCase(); let n = 0; $$('#list details').forEach(d => { const on = (!w || d.dataset.k.includes(w)) && (!city || d.dataset.c === city); d.hidden = !on; n += on; }); $('#none').hidden = n > 0; };
    box.oninput = run;
    $$('[data-city]').forEach(b => { b.onclick = () => { city = city === b.dataset.city ? '' : b.dataset.city; $$('[data-city]').forEach(x => x.setAttribute('aria-pressed', x.dataset.city === city)); run(); }; });
  }
  const pull = $('#pull');
  if (pull) { const go = () => { const v = pull.value / 100, S = $$('#layers section'); $('#layers > div').style.transform = `rotateX(${v * 24}deg) rotateY(${v * -34}deg) scale(${1 - v * .22})`; S.forEach((s, i) => { s.style.transform = `translateZ(${(i - 1.5) * v * 150}px)`; $('b', s).style.opacity = Math.min(1, v * 4); }); }; pull.oninput = go; go(); }
  return () => {};
}

// ---------- 搜索 ----------
const strip = s => s.replace(/<[^>]+>/g, ' ');
function openSearch() {
  let d = $('dialog'); if (d) d.remove();
  d = document.createElement('dialog'); d.className = 'frame'; d.setAttribute('aria-label', t(UI.search));
  d.innerHTML = `<form method="dialog"><input type="search" id="sq" placeholder="${T(UI.ph)}" aria-label="${T(UI.search)}"><button class="tool" value="x">${T(UI.close)}</button></form><div id="hits"></div>`;
  document.body.append(d); d.showModal();
  const all = [...Object.keys(PAGES).filter(k => k !== 'sitemap').map(k => { const P = PAGES[k]; return { h: k, a: P.title, b: P.sum || P.intro, w: ['title', 'sum', 'intro', 'body'].map(x => P[x] ? strip(P[x].zh + ' ' + P[x].en) : '').join(' '), k: L('页面', 'Page') }; }),
    ...DATA.claims.map(c => ({ h: 'claim-' + c.id, a: c.q, b: c.why, w: [c.q.zh, c.q.en, c.why.zh, c.why.en].join(' '), k: L('说法', 'Claim') })),
    ...DATA.cards.map(c => ({ h: 'card-' + c.id, a: c.title, b: null, w: [c.title, ...c.steps, ...c.tips].map(x => x.zh + ' ' + x.en).join(' '), k: L('服务卡', 'Card') }))];
  const run = () => { const w = $('#sq').value.trim().toLowerCase(), r = w ? all.filter(x => x.w.toLowerCase().includes(w)).sort((a, b) => t(b.a).toLowerCase().includes(w) - t(a.a).toLowerCase().includes(w)).slice(0, 12) : all.filter(x => x.k.en === 'Page').slice(0, 6);
    $('#hits').innerHTML = r.map(x => `<a href="#${x.h}"><small>${T(x.k)}</small><span>${T(x.a)}</span></a>`).join('') || `<p>${T(UI.none)}</p>`; };
  $('#sq').oninput = run; run();
  $('form', d).onsubmit = e => { if (e.submitter && e.submitter.value === 'x') return; e.preventDefault(); const a = $('#hits a'); if (a && $('#sq').value.trim()) { a.click(); } };
  d.onclick = e => { if (e.target === d || e.target.closest('#hits a')) d.close(); };
  $('#sq').focus();
}
addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); } });

// ---------- 切换页面 ----------
function where() { const h = location.hash.slice(1); if (h.startsWith('claim-')) return ['claims', h]; if (h.startsWith('card-')) return ['cards', h]; return [PAGES[h] ? h : 'home', h === 'film' ? 'film' : '']; }
function render() {
  const [k, at] = where();
  stop(); page = k; chrome();
  $('#main').innerHTML = k === 'home' ? home() : inner(k);
  $('#main').className = calm ? '' : 'enter';
  document.title = (k === 'home' ? '' : t(PAGES[k].title) + ' | ') + '年好！Nian Hao!';
  stop = k === 'home' ? homeOn() : innerOn(k);
  scrollTo(0, 0);
  if (at) { const e = document.getElementById(at); if (e) { if (e.tagName === 'DETAILS') e.open = true; e.scrollIntoView(); } }
}
addEventListener('hashchange', () => { if (location.hash !== '#main') render(); });
render();

// 背景音乐：第一次点页面才开始（浏览器不准自动出声）；右上角可以关，记住选择；放宣传片、切到别的标签页时停
const song = new Audio('media/bgm.mp3'); song.loop = true; song.volume = 0.35; song.preload = 'none';
let songOn = true, touched = false;
try { songOn = localStorage.getItem('nianhao_site_bgm') !== '0'; } catch (e) { /* 存不了就用默认 */ }
function songSync() {
  const busy = $$('video').some(v => !v.paused && !v.muted), b = $('#bgm');
  if (songOn && touched && !busy && !document.hidden) song.play().catch(() => {}); else song.pause();
  if (!b) return;
  const on = songOn && touched, n = lang === 'zh' ? (on ? '关闭音乐' : '播放音乐') : (on ? 'Music off' : 'Music on');
  b.title = n; b.setAttribute('aria-label', n);
  b.innerHTML = `<svg viewBox="0 0 16 12" width="32" height="24" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><path d="M1 4h2v4H1zM3 3h2v6H3zM5 1h2v10H5z"/>${on ? '<path d="M9 4h1v4H9zM11 2h1v1h-1zM12 3h1v6h-1zM11 9h1v1h-1z"/>' : '<path d="M9 4h1v1H9zM10 5h1v2h-1zM9 7h1v1H9zM11 5h1v2h-1zM12 4h1v1h-1zM12 7h1v1h-1z"/>'}</svg>`;
}
document.addEventListener('click', e => {
  if (e.target.closest('#bgm')) { songOn = !(songOn && touched); touched = true; try { localStorage.setItem('nianhao_site_bgm', songOn ? '1' : '0'); } catch (x) { /* 存不了就算了 */ } }
  else touched = true;
  setTimeout(songSync);
});
['play', 'pause', 'ended', 'volumechange'].forEach(k => document.addEventListener(k, e => { if (e.target.tagName === 'VIDEO') songSync(); }, true));
document.addEventListener('visibilitychange', songSync); addEventListener('hashchange', () => setTimeout(songSync, 50));
songSync();
