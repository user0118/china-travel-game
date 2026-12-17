import sys, glob, os
import numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
TW, TH = 48, 38   # 菜单上原来的图大约 48×38
for f in sorted(glob.glob(src + '/*.png')):
    a = np.asarray(Image.open(f).convert('RGB')).astype(int)
    bg = np.median(np.concatenate([a[:20].reshape(-1,3), a[-20:].reshape(-1,3)]), axis=0)
    d = np.abs(a - bg).sum(2)
    import scipy.ndimage as nd
    mask = nd.binary_fill_holes(nd.binary_opening(d > 30, iterations=2))
    ys, xs = np.where(mask)
    y0, y1, x0, x1 = ys.min(), ys.max()+1, xs.min(), xs.max()+1
    crop = a[y0:y1, x0:x1]; m = mask[y0:y1, x0:x1]
    h, w = m.shape
    s = min(TW / w, TH / h)
    nw, nh = max(1, round(w*s)), max(1, round(h*s))
    rgba = np.dstack([crop, m*255]).astype(np.uint8)
    im = Image.fromarray(rgba, 'RGBA')
    # 先预乘再缩小，避免灰底渗进边缘
    pre = np.asarray(im).astype(float); pre[..., :3] *= pre[..., 3:4] / 255
    small = Image.fromarray(pre.astype(np.uint8), 'RGBA').resize((nw, nh), Image.BOX)
    sa = np.asarray(small).astype(float)
    al = sa[..., 3]
    rgb = np.where(al[..., None] > 0, sa[..., :3] * 255 / np.maximum(al[..., None], 1), 0)
    alpha = (al > 110).astype(np.uint8) * 255
    # 量化成 20 色，硬像素
    q = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), 'RGB').quantize(20, method=Image.MEDIANCUT).convert('RGB')
    qa = np.dstack([np.asarray(q), alpha])
    # 外圈补一圈深棕描边（跟 B 的图一样）
    A = alpha > 0
    pad = np.pad(A, 1)
    nb = pad[:-2,1:-1] | pad[2:,1:-1] | pad[1:-1,:-2] | pad[1:-1,2:]
    edge = A & ~(pad[:-2,1:-1] & pad[2:,1:-1] & pad[1:-1,:-2] & pad[1:-1,2:])
    qa[edge, :3] = (qa[edge, :3] * 0.45 + np.array([74, 36, 20]) * 0.55).astype(np.uint8)
    canvas = np.zeros((TH+2, TW+2, 4), np.uint8)
    oy, ox = (TH+2-nh)//2, (TW+2-nw)//2
    canvas[oy:oy+nh, ox:ox+nw] = qa
    name = os.path.basename(f)
    Image.fromarray(canvas, 'RGBA').save(f'{out}/{name}')
    print(name, nw, nh)
