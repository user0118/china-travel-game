// 年好 照相亭 · 滤镜与效果（photobooth_v1）
// 每个函数直接改 ImageData（RGBA，0–255）。intensity 0–1：结果 = 原图 × (1-i) + 滤镜 × i。
// 数值和 B 看过的预览图（Python 版）一致。

const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
const LUM = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
const curve = (v, lift, gain, gamma) => lift + (gain - lift) * Math.pow(clamp(v), gamma);
const sat = (r, g, b, s) => { const l = LUM(r, g, b); return [l + (r - l) * s, l + (g - l) * s, l + (b - l) * s]; };
const tint = (r, g, b, sh, hi) => { const l = LUM(r, g, b);
  return [r + (1 - l) * sh[0] + l * hi[0], g + (1 - l) * sh[1] + l * hi[1], b + (1 - l) * sh[2] + l * hi[2]]; };

// 逐像素滤镜：输入输出都是 0–1 的 [r,g,b]
const PX = {
  original: (r, g, b) => [r, g, b],
  bw:       (r, g, b) => { const l = curve(LUM(r, g, b), 0.03, 0.97, 1.1); return [l, l, l]; },
  kfilm:    (r, g, b) => { let c = [r, g, b].map(v => curve(v, 0.08, 0.95, 1.0)); c = sat(...c, 0.8);
                           return tint(...c, [-0.02, 0.03, 0.04], [0.02, 0.01, -0.03]); },
  warmfilm: (r, g, b) => { let c = [r, g, b].map(v => curve(v, 0.05, 0.97, 0.95));
                           c = tint(...c, [0.03, 0.0, -0.04], [0.05, 0.02, -0.05]); return sat(...c, 1.05); },
  vintage:  (r, g, b) => { const l = LUM(r, g, b); const s = [l * 1.07 + 0.04, l * 0.92 + 0.03, l * 0.72];
                           return [r, g, b].map((v, i) => curve(v * 0.45 + s[i] * 0.55, 0.1, 0.9, 1.0)); },
  lantern:  (r, g, b) => { let c = tint(r, g, b, [0.08, -0.01, -0.04], [0.08, 0.03, -0.07]); c = sat(...c, 1.15);
                           return c.map(v => curve(v, 0.02, 1, 1.05)); },
  nightfair:(r, g, b) => { let c = [r, g, b].map(v => curve(v, 0.04, 0.88, 1.2));
                           c = tint(...c, [0.02, -0.02, 0.1], [0.04, -0.01, 0.02]); return sat(...c, 0.9); },
  peach:    (r, g, b) => { let c = [r, g, b].map(v => curve(v, 0.06, 1.0, 0.9));
                           c = tint(...c, [0.06, 0.0, 0.03], [0.04, -0.01, 0.0]); return sat(...c, 0.95); },
};

function applyPerPixel(img, fn, intensity = 1) {
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
    const o = fn(r, g, b);
    d[i]     = 255 * clamp(r + (o[0] - r) * intensity);
    d[i + 1] = 255 * clamp(g + (o[1] - g) * intensity);
    d[i + 2] = 255 * clamp(b + (o[2] - b) * intensity);
  }
  return img;
}

// Soft：先模糊一份，取「较亮的那份」混 25%，再提暗部、略降饱和
function soft(canvas, intensity = 1) {
  const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
  const blur = document.createElement('canvas'); blur.width = w; blur.height = h;
  const bctx = blur.getContext('2d'); bctx.filter = `blur(${Math.round(w / 60)}px)`; bctx.drawImage(canvas, 0, 0);
  const a = ctx.getImageData(0, 0, w, h), g = bctx.getImageData(0, 0, w, h), d = a.data, e = g.data;
  for (let i = 0; i < d.length; i += 4) {
    let c = [0, 1, 2].map(k => { const v = d[i + k] / 255, bv = e[i + k] / 255;
      return curve(v * 0.75 + Math.max(v, bv) * 0.25, 0.06, 0.98, 0.95); });
    c = sat(...c, 0.9).map(v => v + 0.02);
    for (let k = 0; k < 3; k++) { const v = d[i + k] / 255; d[i + k] = 255 * clamp(v + (c[k] - v) * intensity); }
  }
  ctx.putImageData(a, 0, 0);
}

// Pixel：先加对比和饱和，缩到 150 px 宽，每通道 6 阶，再最近邻放大
function pixel(canvas, intensity = 1, cols = 150) {
  const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
  const rows = Math.round(h * cols / w);
  const s = document.createElement('canvas'); s.width = cols; s.height = rows;
  const sctx = s.getContext('2d'); sctx.imageSmoothingEnabled = true; sctx.imageSmoothingQuality = 'high';
  sctx.drawImage(canvas, 0, 0, cols, rows);
  const im = sctx.getImageData(0, 0, cols, rows), d = im.data, L = 6;
  for (let i = 0; i < d.length; i += 4) {
    let c = [d[i], d[i + 1], d[i + 2]].map(v => curve(v / 255, -0.08, 1.04, 1.15));
    c = sat(...c, 1.25).map(v => Math.round(clamp(v) * (L - 1)) / (L - 1));
    d[i] = c[0] * 255; d[i + 1] = c[1] * 255; d[i + 2] = c[2] * 255;
  }
  sctx.putImageData(im, 0, 0);
  ctx.save(); ctx.globalAlpha = intensity; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(s, 0, 0, w, h); ctx.restore();
}

export const FILTERS = [
  { id: 'original', name: 'Original' }, { id: 'soft', name: 'Soft' }, { id: 'bw', name: 'B&W' },
  { id: 'kfilm', name: 'K-film' }, { id: 'warmfilm', name: 'Warm film' }, { id: 'vintage', name: 'Vintage' },
  { id: 'lantern', name: 'Lantern' }, { id: 'nightfair', name: 'Night Fair' }, { id: 'peach', name: 'Peach' },
  { id: 'pixel', name: 'Pixel' },
];

export function applyFilter(canvas, id, intensity = 1) {
  if (id === 'soft') return soft(canvas, intensity);
  if (id === 'pixel') return pixel(canvas, intensity);
  const ctx = canvas.getContext('2d');
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  ctx.putImageData(applyPerPixel(img, PX[id] || PX.original, intensity), 0, 0);
}

// ---------- 效果 ----------
export function grain(canvas, amount = 0.05) {          // 高斯颗粒，amount ≈ 标准差
  const ctx = canvas.getContext('2d'), img = ctx.getImageData(0, 0, canvas.width, canvas.height), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() + Math.random() + Math.random() - 1.5) * amount * 2 * 255;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}
export function vignette(canvas, k = 0.35) {            // 边缘压暗，中心不变
  const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
  const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) / 2);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, `rgba(0,0,0,${k * 0.25})`); g.addColorStop(1, `rgba(0,0,0,${k})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}
export function lightLeak(canvas) {                     // 右上角暖橙漏光
  const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const g = ctx.createRadialGradient(w * 0.95, h * 0.1, 0, w * 0.95, h * 0.1, w * 0.45);
  g.addColorStop(0, 'rgba(255,128,26,0.85)'); g.addColorStop(1, 'rgba(255,128,26,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.restore();
}
