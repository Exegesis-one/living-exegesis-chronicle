#!/usr/bin/env python3
"""Prototype of the stylized isometric look (display only, from a baked map-<seed>.json; docs/iso-style.md).
usage: python3 scripts/proto-plateau.py <seed> [x0 y0 size] [out.png]
Steps: merge heights into a few broad plateaus -> one ramp per seam where the ground really is gentle -> paint (turf rim, smooth cliff, water, trees, huts) -> painterly filter."""
import json, sys, numpy as np, cv2
from scipy import ndimage as ndi

seed = int(sys.argv[1]) if len(sys.argv) > 1 else 26
d = json.load(open(f'public/worlds/map-{seed}.json')); W = d['w']
H = np.array(d['height'], float).reshape(W, W); SEA = np.array(d['sea']).reshape(W, W).astype(bool)
COV = np.array(d['cover']).reshape(W, W); RIV = np.array(d['river']).reshape(W, W).astype(bool); NAMES = d['covers']
sites = d['sites']
cx = int(np.mean([s['tx'] for s in sites])) if sites else W // 2; cy = int(np.mean([s['ty'] for s in sites])) if sites else W // 2
S = int(sys.argv[4]) if len(sys.argv) > 4 else 40
x0 = int(sys.argv[2]) if len(sys.argv) > 2 else max(0, min(W - S, cx - S // 2)); y0 = int(sys.argv[3]) if len(sys.argv) > 3 else max(0, min(W - S, cy - S // 2))
out = sys.argv[5] if len(sys.argv) > 5 else f'/tmp/proto_plateau_{seed}.png'
sl = (slice(y0, y0 + S), slice(x0, x0 + S)); h = H[sl]; sea = SEA[sl] | RIV[sl]; cov = COV[sl]
rng = np.random.default_rng(seed)

# 1. plateaus: few levels over the land range, merged until each is a broad region
land = ~sea; lo, hi = np.percentile(h[land], [2, 98]) if land.any() else (0, 1)
NL = 4; lv = np.clip(np.floor((h - lo) / max(1e-6, hi - lo) * NL), 0, NL - 1).astype(int); lv[sea] = -1
for _ in range(3):  # majority smoothing over land only
    new = lv.copy()
    for y in range(S):
        for x in range(S):
            if lv[y, x] < 0: continue
            win = lv[max(0, y - 2):y + 3, max(0, x - 2):x + 3].ravel(); win = win[win >= 0]
            new[y, x] = np.bincount(win).argmax()
    lv = new
MIN = 40  # smallest plateau area; smaller ones join their commonest neighbour
for _ in range(4):
    for k in range(NL):
        lab, n = ndi.label(lv == k)
        for i in range(1, n + 1):
            m = lab == i
            if m.sum() >= MIN: continue
            ring = ndi.binary_dilation(m, iterations=1) & ~m; nb = lv[ring]; nb = nb[nb >= 0]
            if nb.size: lv[m] = np.bincount(nb).argmax()
            else: lv[m] = -1
# land level 0 sits just above water; everything lower than its coast stays 0

# 2. paths between the sites, and the ramps they need: a walk costs more on slope and may change plateau by one level only
# where a ramp is cut (the lower tile rises to meet a plateau behind it, or the higher tile is cut down toward a lower one in front)
import heapq
gy, gx = np.gradient(ndi.gaussian_filter(h, 1.2)); slope = np.hypot(gx, gy)
ramp = {}  # (y,x) -> (kind, dy, dx); kind 'up' raises this tile toward a higher neighbour behind, 'down' cuts it toward a lower one in front
def walk(src, dst):
    dist = {src: 0.0}; prev = {}; pq = [(0.0, src)]
    while pq:
        dd, (y, x) = heapq.heappop(pq)
        if (y, x) == dst: break
        if dd > dist.get((y, x), 1e9): continue
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if not (0 <= ny < S and 0 <= nx < S) or lv[ny, nx] < 0: continue
            dl = abs(int(lv[ny, nx]) - int(lv[y, x]))
            if dl > 1: continue
            c = 1 + 9 * slope[ny, nx] / (slope[land].mean() + 1e-9) * 0.35 + (7 if dl else 0) + (0.8 if COV[y0 + ny, x0 + nx] in (1, 12) else 0)
            if dd + c < dist.get((ny, nx), 1e9): dist[(ny, nx)] = dd + c; prev[(ny, nx)] = (y, x); heapq.heappush(pq, (dd + c, (ny, nx)))
    if dst not in prev and src != dst: return []
    path = [dst]
    while path[-1] != src: path.append(prev[path[-1]])
    return path[::-1]
pts_s = [(s_['ty'] - y0, s_['tx'] - x0) for s_ in sites if 0 <= s_['ty'] - y0 < S and 0 <= s_['tx'] - x0 < S and lv[s_['ty'] - y0, s_['tx'] - x0] >= 0]
for extra in d.get('people', [])[:0]: pass
edges = []; used = {0}  # a minimum tree over the sites by straight distance, each edge walked
while len(used) < len(pts_s):
    best = min(((abs(pts_s[i][0] - pts_s[j][0]) + abs(pts_s[i][1] - pts_s[j][1]), i, j) for i in used for j in range(len(pts_s)) if j not in used), default=None)
    if not best: break
    _, i, j = best; edges.append((pts_s[i], pts_s[j])); used.add(j)
pathset = set()
# every other broad plateau is joined to the network too, by a walk from its middle to the nearest path tile (this is where ramps come from)
def lay(A, B):
    pth = walk(A, B)
    for k, (y, x) in enumerate(pth):
        pathset.add((y, x))
        if k + 1 < len(pth):
            ny, nx = pth[k + 1]
            if lv[ny, nx] != lv[y, x]:
                lo_, hi_ = ((y, x), (ny, nx)) if lv[y, x] < lv[ny, nx] else ((ny, nx), (y, x))
                for off in (-1, 0, 1):
                    sy, sx = (0, off) if lo_[0] != hi_[0] else (off, 0)
                    L = (lo_[0] + sy, lo_[1] + sx); Hh = (hi_[0] + sy, hi_[1] + sx)
                    if not (0 <= L[0] < S and 0 <= L[1] < S and 0 <= Hh[0] < S and 0 <= Hh[1] < S) or lv[L] < 0 or lv[Hh] != lv[L] + 1 or L in ramp or Hh in ramp: continue
                    ax = 'i' if Hh[1] != L[1] else 'j'; sg = int(np.sign(L[1] - Hh[1])) if ax == 'i' else int(np.sign(L[0] - Hh[0]))
                    ramp[Hh] = (ax, sg, 'H'); ramp[L] = (ax, sg, 'L'); pathset.add(L); pathset.add(Hh)
for A, B in edges: lay(A, B)
for k in range(NL):
    lab, n = ndi.label(lv == k)
    for i_ in range(1, n + 1):
        m = lab == i_
        if m.sum() < 60 or any(m[y, x] for y, x in pathset): continue
        ys_, xs_ = np.where(m); mid = (int(ys_.mean()), int(xs_.mean())); src = min(zip(ys_, xs_), key=lambda t: abs(t[0] - mid[0]) + abs(t[1] - mid[1])); src = (int(src[0]), int(src[1]))
        if not pathset: continue
        dst = min(pathset, key=lambda t: abs(t[0] - src[0]) + abs(t[1] - src[1])); lay(src, dst)

# 3. paint, back to front
TW, TH, LH, SC = 22, 11, 26, 3
Wd = (S * 2 + 6) * TW // 2 * SC + 200 * SC // 3; Hd = (S + S) * TH // 2 * SC + (NL + 4) * LH * SC + 160
img = np.zeros((Hd, Wd, 3), np.uint8); img[:] = (214, 226, 232)  # sky wash
OX, OY = Wd // 2, (NL + 3) * LH * SC
def P(i, j, z): return (OX + int((i - j) * TW / 2 * SC), OY + int((i + j) * TH / 2 * SC) - int(z * LH * SC))
def poly(pts, col): cv2.fillPoly(img, [np.array(pts, np.int32)], col, cv2.LINE_AA)
def shade(c, f): return tuple(int(max(0, min(255, v * f))) for v in c)
GRASS = {'grass': (92, 150, 62), 'forest': (70, 128, 62), 'boreal': (74, 118, 70), 'steppe': (150, 160, 82), 'shrub': (118, 150, 72), 'tundra': (120, 140, 112), 'savanna': (160, 160, 78), 'desert': (206, 178, 120), 'wetland': (86, 140, 110), 'rock': (150, 144, 136), 'alpine': (140, 150, 130), 'ice': (226, 234, 240), 'barrens': (150, 136, 112), 'saltflat': (214, 208, 190), 'rainforest': (56, 120, 60), 'sea': (92, 150, 62)}
STONE = (156, 128, 104); TURF = (132, 176, 82); WATER = (58, 150, 150); TREAD = (214, 196, 156); RISER = (150, 126, 96)
WZ = 0.55; level_z = lambda k: k + 1
def tile_color(y, x):
    base = GRASS.get(NAMES[cov[y, x]], (92, 150, 62)); t = rng.normal(0, 5, 3); return tuple(int(max(0, min(255, base[c] + t[c]))) for c in range(3))
# corner heights of every tile, c0=(i,j) c1=(i+1,j) c2=(i+1,j+1) c3=(i,j+1); ramps slope across two tiles (higher edge -> half a level -> lower plateau)
ZC = {}
for y in range(S):
    for x in range(S):
        if lv[y, x] < 0: ZC[(y, x)] = [WZ] * 4; continue
        z = float(level_z(lv[y, x])); zc = [z] * 4
        if (y, x) in ramp:
            ax, sg, role = ramp[(y, x)]
            near, far = (z - 0.5, z) if role == 'H' else (z + 0.5, z)  # edge toward the other tile, edge away
            hm, hp = (far, near) if sg == 1 else (near, far)
            if role == 'L': hm, hp = (near, far) if sg == 1 else (far, near)
            if role == 'H': hm, hp = (far, near) if sg == 1 else (near, far)
            if role == 'L': hm, hp = (near, far) if sg == -1 else (far, near) if False else ((near, far) if sg == 1 else (far, near))
            if ax == 'i': zc = [hm, hp, hp, hm]
            else: zc = [hm, hm, hp, hp]
        ZC[(y, x)] = zc
def face(A, B, which):  # face of tile A toward neighbour B on its +i (which=0) or +j (which=1) side, from A's edge down to B's
    za = ZC[A]; zb = ZC[B]
    if which == 0: pa, pb, ha, hb, ba, bb, lit = (A[1] + 1, A[0]), (A[1] + 1, A[0] + 1), za[1], za[2], zb[0], zb[3], 0.78
    else: pa, pb, ha, hb, ba, bb, lit = (A[1] + 1, A[0] + 1), (A[1], A[0] + 1), za[2], za[3], zb[1], zb[0], 0.62
    if max(ha - ba, hb - bb) < 0.02: return
    ba, bb = min(ha, ba), min(hb, bb)
    poly([P(pa[0], pa[1], ha), P(pb[0], pb[1], hb), P(pb[0], pb[1], bb), P(pa[0], pa[1], ba)], tuple(int(c * lit * (0.9 + 0.2 * ((A[1] * 7 + A[0] * 13) % 5) / 4)) for c in STONE))
    for t_ in (0.33, 0.66):
        q0 = P(pa[0] + (pb[0] - pa[0]) * t_, pa[1] + (pb[1] - pa[1]) * t_, ha + (hb - ha) * t_); q1 = P(pa[0] + (pb[0] - pa[0]) * t_, pa[1] + (pb[1] - pa[1]) * t_, ba + (bb - ba) * t_)
        cv2.line(img, q0, q1, shade(STONE, lit * 0.8), 2, cv2.LINE_AA)
    lip = int(0.16 * LH * SC); ta, tb = P(pa[0], pa[1], ha), P(pb[0], pb[1], hb); poly([ta, tb, (tb[0], tb[1] + lip), (ta[0], ta[1] + lip)], shade(TURF, lit + 0.15))
def stairs(y, x):
    ax, sg, role = ramp[(y, x)]; zc = ZC[(y, x)]; i, j = x, y; n = 3
    hm, hp = (zc[0], zc[1]) if ax == 'i' else (zc[0], zc[3])
    for k in range(n):  # from the minus side to the plus side (back to front)
        f0, f1 = k / n, (k + 1) / n; ha = hm + (hp - hm) * (f0 + f1) / 2
        if ax == 'i': q = [P(i + f0, j, ha), P(i + f0, j + 1, ha), P(i + f1, j + 1, ha), P(i + f1, j, ha)]
        else: q = [P(i, j + f0, ha), P(i + 1, j + f0, ha), P(i + 1, j + f1, ha), P(i, j + f1, ha)]
        if k > 0:  # riser on this step's back edge, facing the viewer only when the ground drops toward the plus side
            hprev = hm + (hp - hm) * ((k - 1 + k) / 2 / n + 0 if False else (f0 - 0.5 / n))
            if hprev > ha + 0.001:
                if ax == 'i': poly([P(i + f0, j, hprev), P(i + f0, j + 1, hprev), P(i + f0, j + 1, ha), P(i + f0, j, ha)], RISER)
                else: poly([P(i, j + f0, hprev), P(i + 1, j + f0, hprev), P(i + 1, j + f0, ha), P(i, j + f0, ha)], shade(RISER, 0.85))
        poly(q, TREAD)
order = sorted(((y + x, y, x) for y in range(S) for x in range(S)))
for _, y, x in order:
    i, j = x, y; zc = ZC[(y, x)]
    if lv[y, x] < 0:
        poly([P(i, j, WZ), P(i + 1, j, WZ), P(i + 1, j + 1, WZ), P(i, j + 1, WZ)], shade(WATER, 0.95 + 0.1 * np.sin(x * 0.9 + y * 0.6))); continue
    for which, (dy, dx) in enumerate(((0, 1), (1, 0))):
        ny, nx = y + dy, x + dx
        B = (ny, nx) if 0 <= ny < S and 0 <= nx < S else None
        if B is None:
            ZC[('edge', ny, nx)] = [max(WZ, v - 0.7) for v in zc]; B = ('edge', ny, nx)
        face((y, x), B, which)
    col = tile_color(y, x)
    if (y, x) in pathset: col = tuple(int(c) for c in (np.array((218, 196, 150)) + rng.normal(0, 4, 3)))
    poly([P(i, j, zc[0]), P(i + 1, j, zc[1]), P(i + 1, j + 1, zc[2]), P(i, j + 1, zc[3])], col)
    if (y, x) in ramp: stairs(y, x)
    name = NAMES[cov[y, x]]; z = zc[0]
    if name in ('forest', 'boreal', 'rainforest') and rng.random() < 0.28 and (y, x) not in ramp and (y, x) not in pathset:
        cxp, cyp = P(i + 0.5, j + 0.5, z); r = int((9 + 4 * rng.random()) * SC / 2)
        cv2.ellipse(img, (cxp, cyp - 3 * r // 2 + r // 2), (r, int(r * 0.9)), 0, 0, 360, (44, 96, 52), -1, cv2.LINE_AA)
        cv2.ellipse(img, (cxp - r // 5, cyp - 3 * r // 2 + r // 4), (int(r * 0.85), int(r * 0.7)), 0, 0, 360, (104, 160, 74), -1, cv2.LINE_AA)
for s_ in sites:
    sx, sy = s_['tx'] - x0, s_['ty'] - y0
    if 0 <= sx < S and 0 <= sy < S and lv[sy, sx] >= 0:
        z = ZC[(sy, sx)][0]; bx, by = P(sx + 0.5, sy + 0.5, z); w_ = 7 * SC
        poly([(bx - w_, by), (bx, by + w_ // 2), (bx, by - w_), (bx - w_, by - w_ // 2)], (214, 196, 160)); poly([(bx, by + w_ // 2), (bx + w_, by), (bx + w_, by - w_), (bx, by - w_)], (180, 162, 130))
        poly([(bx - w_ - 4, by - w_ // 2), (bx + w_ + 4, by - w_ // 2 - 2), (bx, by - 2 * w_ - 4)], (186, 82, 52))

# 4. painterly: smooth into brush patches, soft grain, gentle edge darkening
im = img
for _ in range(3): im = cv2.bilateralFilter(im, 9, 40, 9)
try: im = cv2.xphoto.oilPainting(im, 5, 1)
except Exception: im = cv2.stylization(im, sigma_s=40, sigma_r=0.35)
grain = rng.normal(0, 3, im.shape[:2]).astype(np.float32); grain = cv2.GaussianBlur(grain, (0, 0), 1.2)
im = np.clip(im.astype(np.float32) + grain[..., None] * 2, 0, 255).astype(np.uint8)
# crop to content
ys, xs = np.where(np.any(img != (214, 226, 232), axis=2)); im = im[max(0, ys.min() - 20):ys.max() + 20, max(0, xs.min() - 20):xs.max() + 20]
cv2.imwrite(out, im[..., ::-1])  # drawn as RGB, written as BGR
print(out, im.shape, 'plateau areas', {int(k): int((lv == k).sum()) for k in range(NL)}, 'ramps', len(ramp), 'path tiles', len(pathset))
