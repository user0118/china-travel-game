// 「和年好人物合拍」：人物的半身像 + 用程序画的手臂和手，四个动作（12/22 vv）
//   人物站左边，右边空出来给玩家；动作照人生四格常见的：比一半的心、手举过头比大心、比耶、伸手介绍你
//   图是像素格子 W×H，外面用最近邻放大
export const POSE_W = 146, POSE_H = 123;
const PX = 18;                       // 半身像往右挪一点，左边留给举起来的手臂
const OUT = '#3A2320';
// [袖子, 袖子暗面, 皮肤, 皮肤暗面]
const TONE = {
  jp: ['#F2E2C6', '#D2B994', '#F6CFAE', '#DFA585'], us: ['#7F9440', '#5F7030', '#F2C8A4', '#D9A17E'], gb: ['#43547C', '#2F3C5C', '#F4CBA8', '#DBA384'],
  de: ['#8E5790', '#6B3F6E', '#F6D0B0', '#DFA888'], in: ['#3F6152', '#2C463B', '#B27A52', '#93603E'], mx: ['#4A78B0', '#365A88', '#E0A47C', '#C2845E'],
  id: ['#86A074', '#667E58', '#C98C62', '#A86F4A'], br: ['#7C9CCB', '#5D7BA8', '#9C6242', '#7C4A30'],
  owner: ['#D3E0EC', '#AFC0D0', '#E0B080', '#C08E62'], auntie: ['#B04038', '#8A2E2A', '#E0B080', '#C08E62'], mimi: ['#FFF3DC', '#E6CFAE', '#5A3A2E', '#40281F']
};
export const FRIENDS = ['mimi', 'jp', 'us', 'de', 'gb', 'in', 'mx', 'id', 'br', 'owner', 'auntie'];
export const EN_NAME = { mimi: 'Mimi', jp: 'Yuki', us: 'James', gb: 'Oliver', de: 'Lena', in: 'Arjun', mx: 'Sofía', id: 'Putri', br: 'Lucas', owner: 'the Owner', auntie: 'Auntie' };
const FACES = { half: 'laugh', big: 'laugh', peace: 'smile', show: 'smile' };
const FACES_MIMI = { half: 'wink', big: 'smile', peace: 'wink', show: 'smile' };
export const POSES = ['half', 'big', 'peace', 'show'];
export const poseFile = (who, pose) => {
  if (who === 'mimi') return `assets/beijing_v2.2/portraits/portrait_mimi_${FACES_MIMI[pose]}.png`;
  if (who === 'owner') return `assets/chaoshan_v1.2/portraits/portrait_cs_owner_${FACES[pose]}.png`;
  if (who === 'auntie') return `assets/chaoshan_v1.2/portraits/portrait_cs_owner_wife_${FACES[pose]}.png`;
  return `assets/g20/portraits/portrait_g20_${who}_${FACES[pose]}.png`;
};

// 一串圆点连成的粗线（没有抗锯齿）
function stroke(q, pts, r, color) {
  q.fillStyle = color;
  const dot = (x, y) => { for (let dy = -Math.ceil(r); dy <= r; dy++) { const w = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy))); q.fillRect(Math.round(x) - w, Math.round(y) + dy, w * 2 + 1, 1); } };
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
    for (let k = 0; k <= n; k++) dot(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n);
  }
}
// 折线变圆滑
function bend(p) {
  let a = p;
  for (let t = 0; t < 2; t++) { const o = [a[0]]; for (let i = 0; i < a.length - 1; i++) { const [x, y] = a[i], [u, v] = a[i + 1]; o.push([x * 0.75 + u * 0.25, y * 0.75 + v * 0.25], [x * 0.25 + u * 0.75, y * 0.25 + v * 0.75]); } o.push(a[a.length - 1]); a = o; }
  return a;
}
function arm(q, tone, sleeve, palm, fingers, hoof, fat = 0) {
  const [c, d, s, sd] = tone, sl = bend(sleeve);
  stroke(q, sl, 9.4, OUT);
  if (hoof) stroke(q, [palm, palm], 7.6, OUT);
  else { stroke(q, [sl[sl.length - 1], palm], 6.4, OUT); stroke(q, [palm, palm], 7.4, OUT); fingers.forEach(f => stroke(q, bend(f), 3.5 + fat, OUT)); }
  stroke(q, sl, 8.3, d);
  stroke(q, sl.map(([x, y]) => [x - 1, y - 1.5]), 6.8, c);
  if (hoof) { stroke(q, [palm, palm], 6.4, sd); stroke(q, [[palm[0] - 1, palm[1] - 1], [palm[0] - 1, palm[1] - 1]], 4.8, s); return; }
  stroke(q, [sl[sl.length - 1], palm], 5.3, sd);
  stroke(q, [palm, palm], 6.3, sd);
  fingers.forEach(f => stroke(q, bend(f), 2.4 + fat, sd));
  stroke(q, [palm, palm], 5.2, s);
  fingers.forEach(f => stroke(q, bend(f).map(([x, y]) => [x - 0.5, y - 0.5]), 1.9 + fat, s));
}
const HEART = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
function heart(q, x, y, k = 1) {
  const put = (dx, dy, c) => HEART.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === 'X') { q.fillStyle = c; q.fillRect(x + i * k + dx, y + j * k + dy, k, k); } }));
  [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a, b]) => put(a, b, '#7A1E14'));
  put(0, 0, '#F0586A'); q.fillStyle = '#FFD0D4'; q.fillRect(x + k, y + k, k, k);
}

// 画一个人物；img = poseFile 那张半身像
export function drawFriend(q, img, who, pose) {
  const T = TONE[who], m = who === 'mimi', base = POSE_H;
  q.imageSmoothingEnabled = false;
  const body = () => q.drawImage(img, PX - (m ? 10 : 0), base - img.height);
  const X = PX;
  if (pose === 'big') {   // 外侧的手举过头顶，弯成半颗大心
    const top = base - img.height;
    arm(q, T, [[X + 16, base - 6], [X - 6, base - 40], [X - 6, top + 24], [X + 8, top + 2]], [X + 20, top - 2], [[[X + 22, top - 3], [X + 32, top - 1], [X + 38, top + 6]]], m);
    body();
    heart(q, X + 84, 24, 2);
    return;
  }
  body();
  if (pose === 'half') {   // 半颗心，玩家补另一半
    if (m) { arm(q, T, [[X + 56, base], [X + 80, base - 4], [X + 82, base - 34], [X + 96, base - 48]], [X + 106, base - 42], [], true); return; }
    arm(q, T, [[X + 58, base + 2], [X + 78, base], [X + 88, base - 14]], [X + 91, base - 27], [[[X + 90, base - 32], [X + 88, base - 47], [X + 98, base - 53], [X + 106, base - 45]], [[X + 93, base - 25], [X + 100, base - 20], [X + 106, base - 14]]], false, 1.4);
  }
  if (pose === 'peace') {
    if (m) { arm(q, T, [[X + 54, base + 2], [X + 76, base - 6], [X + 80, base - 26]], [X + 80, base - 38], [], true); heart(q, X + 92, base - 70, 2); return; }
    arm(q, T, [[X + 56, base + 4], [X + 72, base - 2], [X + 79, base - 14]], [X + 80, base - 28], [[[X + 77, base - 32], [X + 73, base - 50]], [[X + 83, base - 32], [X + 90, base - 49]], [[X + 78, base - 25], [X + 83, base - 24]]]);
  }
  if (pose === 'show') {   // 伸手：「给大家介绍，这是你！」
    if (m) { arm(q, T, [[X + 54, base], [X + 78, base - 2], [X + 96, base - 16]], [X + 107, base - 22], [], true); return; }
    arm(q, T, [[X + 56, base + 2], [X + 78, base - 2], [X + 92, base - 10]], [X + 102, base - 17], [[[X + 104, base - 19], [X + 118, base - 26]], [[X + 105, base - 16], [X + 121, base - 19]], [[X + 104, base - 13], [X + 117, base - 12]], [[X + 100, base - 21], [X + 101, base - 32]]]);
  }
}
