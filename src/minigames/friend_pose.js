// 「和年好人物合拍」的动作半身图：11 人 × 4 个动作（B friend_v1，12/23）
//   一张 176×132 刚好是一格照片：人物靠左、贴齐底边，手最远到 x=126，右边留给玩家；外面用最近邻放大
export const POSE_W = 176, POSE_H = 132;
export const FRIENDS = ['mimi', 'jp', 'us', 'de', 'gb', 'in', 'mx', 'id', 'br', 'owner', 'auntie'];
export const EN_NAME = { mimi: 'Mimi', jp: 'Yuki', us: 'James', gb: 'Oliver', de: 'Lena', in: 'Arjun', mx: 'Sofía', id: 'Putri', br: 'Lucas', owner: 'Owner', auntie: 'Auntie' };
export const POSES = ['half', 'big', 'peace', 'show'];
export const poseFile = (who, pose) => `assets/photobooth/friends/friend_${who}_${pose}.png`;
