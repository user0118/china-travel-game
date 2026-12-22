// 掼蛋规则（小游戏 5「掼蛋桌」，玩法说明 v1 12/21 第 2 节）：不依赖 Phaser，可以单独测试
//   牌：{ id, r, s }。r：2–14（11 J、12 Q、13 K、14 A），15 小王、16 大王；s：S ♠ H ♥ C ♣ D ♦，王是 'X'
//   本游戏打 2（LEVEL）：2 排在 A 之上；红桃 2 是逢人配，可以当任何牌（大小王除外）
//   牌型：single 单张、pair 对子、triple 三同张、full 三带二、straight 顺子、tube 三连对、plate 钢板、
//         bomb 炸弹（4 张以上同点数）、sflush 同花顺（也算炸弹）、kings 天王炸（4 张王）

export const LEVEL = 2;
export const SUITS = ['S', 'H', 'C', 'D'];
export const SMALL_JOKER = 15, BIG_JOKER = 16;

export const isWild = c => c.s === 'H' && c.r === LEVEL;
export const isJoker = c => c.r >= SMALL_JOKER;
// 单张、对子、三张、炸弹比大小用的点数：级牌排在 A 之上，王最大
export const val = r => (r === LEVEL ? 15 : r >= SMALL_JOKER ? r + 1 : r);
const BOMB_TYPES = new Set(['bomb', 'sflush', 'kings']);
export const isBomb = h => !!h && BOMB_TYPES.has(h.type);

// 炸弹的大小：4 张炸 < 5 张炸 < 同花顺 < 6 张炸 < 7 张炸 < 8 张炸 … < 天王炸
export function power(h) {
  if (h.type === 'kings') return 10000;
  if (h.type === 'sflush') return 550 + h.v;
  return h.n * 100 + h.v;
}

// 两副牌 108 张
export function deck() {
  const out = [];
  let id = 0;
  for (let d = 0; d < 2; d++) {
    SUITS.forEach(s => { for (let r = 2; r <= 14; r++) out.push({ id: id++, r, s }); });
    out.push({ id: id++, r: SMALL_JOKER, s: 'X' }, { id: id++, r: BIG_JOKER, s: 'X' });
  }
  return out;
}

// 「3♣」这种写法 → 牌（关卡用）；10 写 10，王写 SJ / BJ
export function parse(str, startId = 1000) {
  let id = startId;
  const R = { J: 11, Q: 12, K: 13, A: 14 };
  const S = { '♠': 'S', '♥': 'H', '♣': 'C', '♦': 'D' };
  return str.trim().split(/\s+/).map(t => {
    if (t === 'SJ') return { id: id++, r: SMALL_JOKER, s: 'X' };
    if (t === 'BJ') return { id: id++, r: BIG_JOKER, s: 'X' };
    const s = S[t.slice(-1)], k = t.slice(0, -1);
    return { id: id++, r: R[k] || parseInt(k, 10), s };
  });
}

// 顺子窗口里用的自然点数：A 可以当 1（A2345）也可以当 14
const natural = (r, low) => (r === 14 && low ? 1 : r);

// ---------- 一手牌的所有合法解释（逢人配可能让同一手牌有几种读法） ----------
export function interpret(cards) {
  const n = cards.length;
  if (!n) return [];
  const wild = cards.filter(isWild).length;
  const rest = cards.filter(c => !isWild(c));
  const jokers = rest.filter(isJoker);
  const plain = rest.filter(c => !isJoker(c));
  const out = [];
  const cnt = {};
  plain.forEach(c => { cnt[c.r] = (cnt[c.r] || 0) + 1; });
  const ranks = Object.keys(cnt).map(Number);

  // 同点数：单张、对子、三张、炸弹
  if (n === 4 && jokers.length === 4) out.push({ type: 'kings', n, v: 99 });
  if (jokers.length) {
    // 王只能自己成单张、或者两张一样的王成对子
    if (n === 1) out.push({ type: 'single', n, v: val(jokers[0].r) });
    if (n === 2 && jokers.length === 2 && jokers[0].r === jokers[1].r) out.push({ type: 'pair', n, v: val(jokers[0].r) });
  } else if (ranks.length <= 1) {
    const r = ranks.length ? ranks[0] : LEVEL;   // 全是逢人配：就当级牌本身
    const v = val(r);
    if (n === 1) out.push({ type: 'single', n, v });
    if (n === 2) out.push({ type: 'pair', n, v });
    if (n === 3) out.push({ type: 'triple', n, v });
    if (n >= 4) out.push({ type: 'bomb', n, v });
  }

  if (n === 5 && !jokers.length) {
    // 顺子 / 同花顺：起点 1（A2345）到 10（10JQKA）
    for (let st = 1; st <= 10; st++) {
      const need = {};
      for (let k = st; k < st + 5; k++) need[k] = 1;
      const low = st === 1;
      let miss = 0, ok = true;
      const have = {};
      plain.forEach(c => { const r = natural(c.r, low); have[r] = (have[r] || 0) + 1; });
      Object.keys(have).forEach(r => { if (!need[r] || have[r] > 1) ok = false; });
      if (!ok) continue;
      Object.keys(need).forEach(r => { if (!have[r]) miss++; });
      if (miss !== wild) continue;
      const suits = new Set(plain.map(c => c.s));
      out.push(suits.size <= 1 ? { type: 'sflush', n, v: st } : { type: 'straight', n, v: st });
      if (suits.size <= 1) out.push({ type: 'straight', n, v: st });
    }
    // 三带二：三张的点数 t、对子的点数 p
    const cand = new Set([...ranks, ...(wild ? Array.from({ length: 13 }, (_, i) => i + 2) : [])]);
    cand.forEach(t => cand.forEach(p => {
      if (t === p) return;
      const ct = cnt[t] || 0, cp = cnt[p] || 0;
      if (ct > 3 || cp > 2) return;
      if (ranks.some(r => r !== t && r !== p)) return;
      if ((3 - ct) + (2 - cp) !== wild) return;
      out.push({ type: 'full', n, v: val(t), t, p });
    }));
  }
  if (n === 5 && jokers.length === 2 && jokers[0].r === jokers[1].r) {
    // 三带一对王
    const t = ranks.length === 1 ? ranks[0] : null;
    if (t != null && (cnt[t] || 0) + wild === 3) out.push({ type: 'full', n, v: val(t), t, p: jokers[0].r });
    if (!ranks.length && wild === 3) out.push({ type: 'full', n, v: val(LEVEL), t: LEVEL, p: jokers[0].r });
  }

  if (n === 6 && !jokers.length) {
    // 三连对（3 个连着的对子）、钢板（2 个连着的三张）；A 可以在最前或最后
    const runs = [['tube', 3, 2, 12], ['plate', 2, 3, 13]];
    runs.forEach(([type, len, each, maxSt]) => {
      for (let st = 1; st <= maxSt; st++) {
        const low = st === 1;
        const have = {};
        plain.forEach(c => { const r = natural(c.r, low); have[r] = (have[r] || 0) + 1; });
        let ok = true, miss = 0;
        Object.keys(have).forEach(r => { r = +r; if (r < st || r >= st + len || have[r] > each) ok = false; });
        if (!ok) continue;
        for (let k = st; k < st + len; k++) miss += each - (have[k] || 0);
        if (miss === wild) out.push({ type, n, v: st });
      }
    });
  }
  return out;
}

// 出牌时用的解释：领出时取最大的（炸弹优先），跟牌时取能压过上家的
export function best(cards, toBeat) {
  const all = interpret(cards);
  if (!all.length) return null;
  if (toBeat) {
    const ok = all.filter(h => beats(h, toBeat));
    if (!ok.length) return null;
    ok.sort((a, b) => (isBomb(a) - isBomb(b)) || (a.v - b.v));   // 能不炸就不炸、能小就小
    return ok[0];
  }
  all.sort((a, b) => (isBomb(b) - isBomb(a)) || (isBomb(a) ? power(b) - power(a) : b.v - a.v));
  return all[0];
}

export function beats(h, prev) {
  if (!prev) return true;
  if (isBomb(h) || isBomb(prev)) {
    if (!isBomb(h)) return false;
    if (!isBomb(prev)) return true;
    return power(h) > power(prev);
  }
  return h.type === prev.type && h.n === prev.n && h.v > prev.v;
}

// ---------- 从手牌里找能出的组合（电脑玩家和 Hint 用） ----------
// 返回 [{ cards, h }]，h 是这组牌的解释
export function candidates(hand) {
  const wilds = hand.filter(isWild);
  const plain = hand.filter(c => !isWild(c) && !isJoker(c));
  const jokers = hand.filter(isJoker);
  const by = {};
  plain.forEach(c => { (by[c.r] = by[c.r] || []).push(c); });
  const out = [];
  const seen = new Set();
  const add = (cards, prefer) => {
    if (!cards || cards.some(c => !c)) return;
    const key = cards.map(c => c.id).sort((a, b) => a - b).join(',');
    if (seen.has(key)) return;
    const all = interpret(cards);
    if (!all.length) return;
    seen.add(key);
    all.forEach(h => { if (!prefer || h.type === prefer) out.push({ cards, h }); });
  };
  const take = (r, k, useWild = 0) => {
    const have = (by[r] || []).slice(0, k);
    const need = k - have.length;
    if (need < 0 || need > useWild || need > wilds.length) return null;
    return [...have, ...wilds.slice(0, need)];
  };
  const ranks = Object.keys(by).map(Number).sort((a, b) => val(a) - val(b));

  // 单张、对子、三张、炸弹（同点数）
  ranks.forEach(r => {
    const k = by[r].length;
    add([by[r][0]]);
    if (k >= 2) add(by[r].slice(0, 2));
    if (k >= 3) add(by[r].slice(0, 3));
    for (let b = 4; b <= k; b++) add(by[r].slice(0, b));
    // 用逢人配凑：对子差 1、三张差 1、炸弹（4 张以上）
    if (wilds.length) {
      if (k === 1) add(take(r, 2, 1));
      if (k === 2) add(take(r, 3, 1));
      for (let b = Math.max(4, k + 1); b <= k + wilds.length; b++) add(take(r, b, wilds.length));
    }
  });
  if (wilds.length) add([wilds[0]]);
  if (wilds.length >= 2) add(wilds.slice(0, 2));
  jokers.forEach(j => add([j]));
  [SMALL_JOKER, BIG_JOKER].forEach(r => { const js = jokers.filter(c => c.r === r); if (js.length >= 2) add(js.slice(0, 2)); });
  if (jokers.length === 4) add(jokers.slice());

  // 三带二：每个三张配最小的对子
  const triples = ranks.filter(r => by[r].length >= 3);
  const pairs = ranks.filter(r => by[r].length >= 2);
  triples.forEach(t => {
    const p = pairs.find(x => x !== t);
    if (p != null) add([...by[t].slice(0, 3), ...by[p].slice(0, 2)]);
  });
  if (wilds.length) {
    ranks.filter(r => by[r].length === 2).forEach(t => {
      const p = pairs.find(x => x !== t);
      if (p != null) add([...by[t].slice(0, 2), wilds[0], ...by[p].slice(0, 2)]);
    });
  }

  // 顺子、同花顺（起点 1–10），三连对（起点 1–12），钢板（起点 1–13）
  const pick = (r, k, suit) => {
    const real = r === 1 ? 14 : r;
    const pool = (by[real] || []).filter(c => !suit || c.s === suit);
    return pool.slice(0, k);
  };
  const runs = (len, each, maxSt, suit) => {
    for (let st = 1; st <= maxSt; st++) {
      const cards = [];
      let miss = 0;
      for (let k = st; k < st + len; k++) {
        const got = pick(k, each, suit);
        miss += each - got.length;
        cards.push(...got);
      }
      if (miss > wilds.length || miss > (each === 1 ? 1 : 1)) continue;   // 最多用一张逢人配补洞
      add([...cards, ...wilds.slice(0, miss)]);
    }
  };
  runs(5, 1, 10, null);
  SUITS.forEach(s => runs(5, 1, 10, s));
  runs(3, 2, 12, null);
  runs(2, 3, 13, null);
  return out;
}

// 能压过上家的所有出法（没有上家 = 领出时的所有出法）
export function plays(hand, toBeat) {
  return candidates(hand).filter(c => beats(c.h, toBeat));
}

// ---------- 电脑出牌（玩法说明第 3 节，越简单越好） ----------
//   ctx：{ toBeat, fromPartner, oppMin（对手最少剩几张）, partnerCards }
export function aiChoose(hand, ctx = {}) {
  const all = plays(hand, ctx.toBeat);
  if (!all.length) return null;
  const finish = all.find(c => c.cards.length === hand.length);
  if (finish) return finish;
  const nonBomb = all.filter(c => !isBomb(c.h));
  const bombs = all.filter(c => isBomb(c.h)).sort((a, b) => power(a.h) - power(b.h));
  if (!ctx.toBeat) {
    // 领出：优先一次出掉最多张的组合，同样多张就出小的；炸弹留着
    const pool = nonBomb.length ? nonBomb : bombs;
    const order = { plate: 6, tube: 6, straight: 5, full: 5, triple: 3, pair: 2, single: 1 };
    // 不拆炸弹：组合里的点数在手上有 4 张以上的，尽量不用
    const counts = {};
    hand.forEach(c => { counts[c.r] = (counts[c.r] || 0) + 1; });
    const breaks = c => c.cards.some(x => !isWild(x) && !isJoker(x) && counts[x.r] >= 4 && !isBomb(c.h));
    const usesWild = c => c.cards.some(isWild) && !isBomb(c.h);
    pool.sort((a, b) => (breaks(a) - breaks(b)) || (usesWild(a) - usesWild(b)) || ((order[b.h.type] || 0) - (order[a.h.type] || 0)) || (a.h.v - b.h.v));
    return pool[0];
  }
  // 跟牌：上家是搭档就不压（除非能一手出完，上面已经处理）
  if (ctx.fromPartner) return null;
  const counts = {};
  hand.forEach(c => { counts[c.r] = (counts[c.r] || 0) + 1; });
  const breaks = c => c.cards.some(x => !isWild(x) && !isJoker(x) && counts[x.r] >= 4);
  const usesWild = c => c.cards.some(isWild);
  const follow = nonBomb.filter(c => !breaks(c)).sort((a, b) => (usesWild(a) - usesWild(b)) || (a.h.v - b.h.v));
  if (follow.length) return follow[0];
  // 炸弹：对手快出完（≤ 6 张），或者炸完自己也快出完（剩 ≤ 5 张）
  if (bombs.length) {
    const b = bombs[0];
    if ((ctx.oppMin != null && ctx.oppMin <= 6) || hand.length - b.cards.length <= 5) return b;
  }
  return null;
}

// 发牌：洗两副牌，四人各 27 张
export function dealFour(rand = Math.random) {
  const d = deck();
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return [0, 1, 2, 3].map(k => d.slice(k * 27, k * 27 + 27));
}

// 手牌排序：按点数（小 → 大）；按牌型（见下）
export function sortHand(hand, mode = 'rank') {
  const counts = {};
  hand.forEach(c => { counts[c.r] = (counts[c.r] || 0) + 1; });
  const sv = c => (isWild(c) ? 100 : val(c.r));
  const su = c => SUITS.indexOf(c.s);
  if (mode === 'type') {   // 单张 → 对子 → 三张，炸弹（4 张以上、天王炸）放最右（B 的 layout：hand.sort）
    const jk = hand.filter(isJoker).length === 4;
    const grp = c => (isJoker(c) ? (jk ? 9 : 0) : isWild(c) ? 8 : counts[c.r]);
    return hand.slice().sort((a, b) => (grp(a) - grp(b)) || (sv(a) - sv(b)) || (su(a) - su(b)));
  }
  return hand.slice().sort((a, b) => (sv(a) - sv(b)) || (su(a) - su(b)));
}

export const RANK_TXT = r => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[r] || String(r));
export const SUIT_TXT = { S: '♠', H: '♥', C: '♣', D: '♦' };
export const TYPE_NAME = {
  single: ['Single', '单张'], pair: ['Pair', '对子'], triple: ['Three of a kind', '三同张'], full: ['Full house', '三带二'],
  straight: ['Straight', '顺子'], tube: ['Three pairs', '三连对'], plate: ['Steel plate', '钢板'],
  bomb: ['Bomb', '炸弹'], sflush: ['Straight flush', '同花顺'], kings: ['Four kings!', '天王炸']
};
