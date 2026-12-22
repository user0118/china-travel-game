// 「和年好人物合拍」：人物的半身像，四格四个表情（12/22 vv）
//   人物站左边，右边空出来给玩家。程序画的手臂太难看，12/22 拿掉了；等 B 画好带动作的半身图再换上
//   图是像素格子 W×H，外面用最近邻放大
export const POSE_W = 146, POSE_H = 123;
const PX = 18;                       // 半身像往右挪一点，左边留给举起来的手臂
export const FRIENDS = ['mimi', 'jp', 'us', 'de', 'gb', 'in', 'mx', 'id', 'br', 'owner', 'auntie'];
export const EN_NAME = { mimi: 'Mimi', jp: 'Yuki', us: 'James', gb: 'Oliver', de: 'Lena', in: 'Arjun', mx: 'Sofía', id: 'Putri', br: 'Lucas', owner: 'the Owner', auntie: 'Auntie' };
const FACES = { half: 'smile', big: 'laugh', peace: 'laugh', show: 'surprised' };
const FACES_MIMI = { half: 'smile', big: 'wink', peace: 'wink', show: 'surprised' };
export const POSES = ['half', 'big', 'peace', 'show'];
export const poseFile = (who, pose) => {
  if (who === 'mimi') return `assets/beijing_v2.2/portraits/portrait_mimi_${FACES_MIMI[pose]}.png`;
  if (who === 'owner') return `assets/chaoshan_v1.2/portraits/portrait_cs_owner_${FACES[pose]}.png`;
  if (who === 'auntie') return `assets/chaoshan_v1.2/portraits/portrait_cs_owner_wife_${FACES[pose]}.png`;
  return `assets/g20/portraits/portrait_g20_${who}_${FACES[pose]}.png`;
};

const HEART = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
function heart(q, x, y, k = 1) {
  const put = (dx, dy, c) => HEART.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === 'X') { q.fillStyle = c; q.fillRect(x + i * k + dx, y + j * k + dy, k, k); } }));
  [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a, b]) => put(a, b, '#7A1E14'));
  put(0, 0, '#F0586A'); q.fillStyle = '#FFD0D4'; q.fillRect(x + k, y + k, k, k);
}

// 画一个人物；img = poseFile 那张半身像
export function drawFriend(q, img, who, pose) {
  q.imageSmoothingEnabled = false;
  q.drawImage(img, PX - (who === 'mimi' ? 10 : 0), POSE_H - img.height);
  if (pose === 'half') heart(q, PX + 86, 34, 2);
  if (pose === 'big') { heart(q, PX + 88, 14, 2); heart(q, PX + 106, 32, 1); }
}
