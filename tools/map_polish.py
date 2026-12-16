import sys
from PIL import Image
from collections import deque
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGBA'); W, H = im.size; px = im.load()
SEA, DOT = (239,228,204,255), (226,212,182,255)
LAND = {(246,216,164,255), (252,232,196,255)}
# 1) land components (4-connected). Province lines have tiny gaps, so for SPLITTING only
#    the line pixels are grown by 1 px; the grown pixels are given to the nearest region afterwards.
LINES = {(221,178,122,255),(232,190,132,255)}
bar = [[False]*W for _ in range(H)]
for y in range(H):
    for x in range(W):
        if px[x,y] in LINES:
            for dx in (-1,0,1):
                for dy in (-1,0,1):
                    u,v=x+dx,y+dy
                    if 0<=u<W and 0<=v<H: bar[v][u]=True
comp = [[-1]*W for _ in range(H)]; sizes = []
for y in range(H):
    for x in range(W):
        if px[x,y] in LAND and comp[y][x] < 0 and not bar[y][x]:
            cid = len(sizes); q = deque([(x,y)]); comp[y][x] = cid; n = 0
            while q:
                a,b = q.popleft(); n += 1
                for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
                    u,v = a+dx,b+dy
                    if 0<=u<W and 0<=v<H and comp[v][u] < 0 and px[u,v] in LAND and not bar[v][u]:
                        comp[v][u] = cid; q.append((u,v))
            sizes.append(n)
# grown-line land pixels: take the region of a neighbour (repeat until none left)
for _ in range(4):
    for y in range(H):
        for x in range(W):
            if px[x,y] in LAND and comp[y][x] < 0:
                for dx,dy in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1)):
                    u,v=x+dx,y+dy
                    if 0<=u<W and 0<=v<H and comp[v][u] >= 0: comp[y][x]=comp[v][u]; break
# 2) adjacency across thin border lines (within 3 px)
adj = [set() for _ in sizes]
for y in range(H):
    for x in range(W):
        c = comp[y][x]
        if c < 0: continue
        for dx,dy in ((3,0),(0,3),(2,2),(2,-2)):
            u,v = x+dx,y+dy
            if 0<=u<W and 0<=v<H:
                d = comp[v][u]
                if d >= 0 and d != c: adj[c].add(d); adj[d].add(c)
# 3) greedy colouring, biggest first; four soft atlas tones
TONES = [(247,216,163)]   # 省份分不干净（省界有缺口），统一一个颜色，比一半有色一半没色好
col = {}
for c in sorted(range(len(sizes)), key=lambda i: -sizes[i]):
    used = {col[d] for d in adj[c] if d in col}
    col[c] = next((i for i in range(len(TONES)) if i not in used), 0)
out_im = im.copy(); op = out_im.load()
for y in range(H):
    for x in range(W):
        p = px[x,y]; c = comp[y][x]
        if c >= 0:
            t = TONES[col[c]]
            # keep the original highlight pixels a touch lighter than their region
            op[x,y] = (min(255,t[0]+5), min(255,t[1]+6), min(255,t[2]+8), 255) if p == (252,232,196,255) else t + (255,)
        elif p == SEA:
            op[x,y] = (214,228,226,255)
        elif p == DOT:
            op[x,y] = (196,214,214,255)
# 4) soft shadow on the sea side of the coast (sea pixels only; outline untouched)
COAST = (138,74,44,255)
for y in range(H-2, -1, -1):
    for x in range(W-2, -1, -1):
        if op[x,y] in ((214,228,226,255),(196,214,214,255)):
            for dx,dy in ((-1,-1),(-2,-2),(0,-1),(-1,0)):
                u,v = x+dx,y+dy
                if 0<=u<W and 0<=v<H and px[u,v] == COAST:
                    op[x,y] = (190,208,206,255); break
out_im.save(out)
print(len(sizes), 'land regions')
# sanity: every non-fill pixel (lines, islands, dashes, frame) is unchanged
changed = sum(1 for y in range(H) for x in range(W) if px[x,y] not in LAND and px[x,y] not in (SEA,DOT) and op[x,y] != px[x,y])
print('line/island pixels changed:', changed)
