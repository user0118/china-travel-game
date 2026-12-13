"""英歌节奏：三首歌 = 三个难度（玩法说明 v2 第 3 节）。全部用 numpy 合成，没有采样、没有现成音乐。

  简单  出巡 Drum Awakening   90 BPM  D 宫五声  笛子似的主旋律   只有单键
  普通  对棍 Street Parade   120 BPM  G 宫五声  唢呐似的主旋律   加八分音符、双押
  困难  嘉年华 Victory Dance 150 BPM  A 宫五声  唢呐 + 笛子齐奏  加长按、连打

结构都是「前奏 → 主歌 A → 副歌 B → 主歌 A …」，主歌反复出现，好哼。
四条轨道 = 四种声音：0 ← 大鼓、1 ↑ 小鼓、2 → 对棍、3 ↓ 钹。谱面上每个音符都对着音轨里真的一下；
长按（dur）的钹是一段滚奏，连打是对棍的十六分音符。前奏只有棍子数拍和伴奏，不出音符。

用法：python3 tools/make_yingge_songs.py
输出：assets/audio/yingge/<id>.ogg、.mp3，data/yingge_charts.json
"""
import json, os, subprocess, wave
import numpy as np

SR = 44100
rng = np.random.default_rng(2027)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def env(n, decay):
    return np.exp(-np.arange(n) / SR / decay)


# ---------------- 打击乐 ----------------
def big_drum(v=1.0):
    n = int(SR * 0.7); t = np.arange(n) / SR
    f = 50 + 70 * np.exp(-t / 0.04)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.28)
    thump = np.convolve(rng.standard_normal(n), np.ones(40) / 40, 'same') * env(n, 0.03) * 0.6
    return v * (body + thump)

def small_drum(v=1.0):
    n = int(SR * 0.3); t = np.arange(n) / SR
    f = 170 + 60 * np.exp(-t / 0.02)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.09)
    noise = np.convolve(rng.standard_normal(n), [1, -0.6], 'same') * env(n, 0.05) * 0.35
    return v * (body + noise) * 0.8

def sticks(v=1.0):
    n = int(SR * 0.08); t = np.arange(n) / SR
    tone = np.sin(2 * np.pi * 2150 * t) + 0.6 * np.sin(2 * np.pi * 3320 * t) + 0.3 * np.sin(2 * np.pi * 1240 * t)
    noise = np.diff(rng.standard_normal(n + 1)) * 0.25
    return v * (tone * 0.5 + noise) * env(n, 0.015)

def cymbal(v=1.0, decay=0.45):
    n = int(SR * decay * 3); t = np.arange(n) / SR
    freqs = [523, 741, 989, 1291, 1663, 2207, 2903, 3611]
    metal = sum(np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28)) / (i + 1) ** 0.5 for i, f in enumerate(freqs))
    hiss = np.diff(rng.standard_normal(n + 1)) * 0.5
    return v * (metal * 0.25 + hiss * 0.5) * env(n, decay) * 0.6

def cymbal_roll(dur, v=1.0):
    """长按的钹：一下重击 + 持续的滚奏（每 1/24 秒一下，越滚越响），松开时再收一下"""
    n = int(SR * (dur + 0.9)); out = np.zeros(n)
    hit = cymbal(v); out[:len(hit)] += hit[:n]
    k, step = 1, 1 / 24
    while k * step < dur:
        i = int(k * step * SR); s = cymbal(v * (0.18 + 0.22 * k * step / dur), decay=0.12)
        out[i:i + len(s)] += s[:n - i]; k += 1
    return out

INST = [big_drum, small_drum, sticks, cymbal]


# ---------------- 旋律乐器 ----------------
def midi(n): return 440 * 2 ** ((n - 69) / 12)

def suona(f0, dur, v=1.0):
    n = int(SR * dur); t = np.arange(n) / SR
    scoop = 2 ** ((-45 * np.exp(-t / 0.035)) / 1200)
    vib = 1 + 0.006 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - 0.15) / 0.2, 0, 1)
    ph = 2 * np.pi * np.cumsum(f0 * scoop * vib) / SR
    out = np.zeros(n)
    for k in range(1, 24):
        fk = f0 * k
        if fk > 9000: break
        w = k ** -0.6 * (np.exp(-((fk - 1250) / 700) ** 2) + 0.7 * np.exp(-((fk - 2650) / 900) ** 2) + 0.25)
        out += w * np.sin(k * ph)
    out += np.convolve(rng.standard_normal(n), np.ones(6) / 6, 'same') * 0.04
    a = np.clip(t / 0.02, 0, 1) * np.clip((dur - t) / 0.06, 0, 1)
    return v * out * a / 6

def dizi(f0, dur, v=1.0):
    """笛子似的：接近正弦、几个弱泛音、明显的气声，颤音慢一点，好跟着哼"""
    n = int(SR * dur); t = np.arange(n) / SR
    vib = 1 + 0.008 * np.sin(2 * np.pi * 5.0 * t) * np.clip((t - 0.2) / 0.3, 0, 1)
    ph = 2 * np.pi * np.cumsum(f0 * vib) / SR
    tone = np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph) + 0.05 * np.sin(4 * ph)
    br = np.convolve(rng.standard_normal(n), np.ones(3) / 3, 'same')
    br = np.diff(np.concatenate([[0], br])) * 0.08 * (0.4 + 0.6 * np.exp(-t / 0.08))
    a = np.clip(t / 0.03, 0, 1) * np.clip((dur - t) / 0.07, 0, 1)
    return v * (tone + br) * a * 0.42

_pl = {}
def pluck(f0, v=1.0, dur=0.9):
    key = (round(f0, 2), dur)
    if key not in _pl:
        n = int(SR * dur); p = max(2, int(SR / f0))
        buf = rng.uniform(-1, 1, p); out = np.zeros(n)
        for i in range(n):
            out[i] = buf[i % p]
            buf[i % p] = 0.5 * (buf[i % p] + buf[(i + 1) % p]) * 0.996
        _pl[key] = out * 0.5
    return v * _pl[key]


# ---------------- 曲子 ----------------
# 旋律用五声音阶的级数写：0 = 宫（主音），1 商，2 角，3 徵，4 羽，5 高八度的宫 … ；-1 = 休止。每个音 (级数, 拍数)
PENTA = [0, 2, 4, 7, 9]
def deg2midi(tonic, d): return tonic + 12 * (d // 5) + PENTA[d % 5]

SONG1_A = [(3, 1), (4, .5), (3, .5), (2, 1), (1, 1), (0, 1.5), (1, .5), (2, 2),
           (3, 1), (3, .5), (4, .5), (5, 1), (4, 1), (3, 3), (-1, 1),
           (4, 1), (5, .5), (4, .5), (3, 1), (2, 1), (1, 1.5), (2, .5), (3, 2),
           (2, 1), (1, .5), (0, .5), (1, 1), (2, 1), (0, 3), (-1, 1)]
SONG1_B = [(5, 1.5), (6, .5), (5, 1), (4, 1), (3, 2), (4, 1), (5, 1),
           (6, 1.5), (5, .5), (4, 1), (3, 1), (4, 3), (-1, 1),
           (5, 1), (4, 1), (3, 1), (2, 1), (3, 1.5), (4, .5), (3, 2),
           (2, 1), (1, 1), (0, 1), (1, 1), (2, 3), (-1, 1)]
SONG2_A = [(4, .5), (4, .5), (5, 1), (4, .5), (3, 1.5), (2, 1), (3, .5), (2, .5), (1, 2),
           (4, .5), (4, .5), (5, 1), (7, 1), (5, 1), (4, 3), (-1, 1),
           (5, .5), (5, .5), (7, 1), (5, .5), (4, 1.5), (3, 1), (4, .5), (3, .5), (2, 2),
           (1, 1), (2, .5), (3, .5), (4, 1), (2, 1), (0, 3), (-1, 1)]
SONG2_B = [(7, 1.5), (8, .5), (7, 1), (5, 1), (4, 2), (5, 1), (7, 1),
           (8, 1.5), (7, .5), (5, 1), (4, 1), (5, 3), (-1, 1),
           (7, 1), (5, 1), (4, 1), (3, 1), (4, 1.5), (5, .5), (4, 2),
           (3, 1), (2, 1), (1, 1), (2, 1), (3, 3), (-1, 1)]
SONG2_B2 = SONG2_B[:-2] + [(0, 3), (-1, 1)]
SONG3_A = [(5, .5), (4, .5), (3, .5), (4, .5), (5, 1), (7, 1), (8, 1), (7, .5), (5, .5), (4, 2),
           (5, .5), (4, .5), (3, .5), (2, .5), (3, 1), (4, 1), (3, 3), (-1, 1),
           (5, .5), (7, .5), (8, .5), (7, .5), (5, 1), (4, 1), (3, 1), (4, .5), (5, .5), (7, 2),
           (8, .5), (7, .5), (5, .5), (4, .5), (3, 1), (2, 1), (0, 3), (-1, 1)]
SONG3_B = [(2, 1), (3, 1), (4, 1), (5, 1), (7, 2), (5, 2), (4, 1), (5, 1), (7, 1), (8, 1), (9, 3), (-1, 1),
           (8, 1), (7, 1), (5, 1), (4, 1), (5, 2), (3, 2), (2, 1), (3, .5), (4, .5), (3, 1), (2, 1), (3, 3), (-1, 1)]
SONG3_C = [(5, 4), (4, 4), (3, 4), (2, 2), (3, 2), (5, 4), (7, 4), (8, 4), (7, 2), (-1, 2)]

SONGS = [
    dict(id='drum_awakening', en='Drum Awakening', zh='出巡', level='easy', bpm=90, tonic=62, lead='dizi',
         intro=2, sections=[('A', SONG1_A), ('B', SONG1_B), ('A1', SONG1_A[:15])], outro=2),
    dict(id='street_parade', en='Street Parade', zh='对棍', level='medium', bpm=120, tonic=55, lead='suona',
         intro=2, sections=[('A', SONG2_A), ('B', SONG2_B), ('A', SONG2_A), ('B2', SONG2_B2)], outro=2),
    dict(id='victory_dance', en='Victory Dance', zh='嘉年华', level='hard', bpm=150, tonic=57, lead='both',
         intro=4, sections=[('A', SONG3_A), ('B', SONG3_B), ('A', SONG3_A), ('C', SONG3_C), ('A', SONG3_A), ('B', SONG3_B)], outro=2),
]

# 每小节的鼓谱：(拍, 轨道) 或 (拍, 轨道, 长按拍数)；同一拍两个轨道 = 双押
EASY = [[(0, 0), (1, 2), (2, 0), (3, 2)], [(0, 0), (1, 1), (2, 0), (3, 3)],
        [(0, 0), (1, 2), (2, 1), (3, 2)], [(0, 0), (2, 3)]]
EASY_B = [[(0, 0), (1, 1), (1.5, 1), (2, 0), (3, 2)], [(0, 0), (1, 2), (2, 1), (3, 3)],
          [(0, 0), (1, 1), (2, 2), (2.5, 2), (3, 1)], [(0, 0), (2, 3)]]
MED = [[(0, 0), (0, 3), (1, 2), (1.5, 2), (2, 0), (3, 1)], [(0, 0), (.5, 1), (1, 2), (2, 0), (2.5, 2), (3, 1)],
       [(0, 0), (1, 2), (1.5, 1), (2, 0), (3, 2), (3.5, 2)], [(0, 0), (1, 1), (2, 0), (2, 3)]]
MED_B = [[(0, 0), (0, 3), (.5, 2), (1, 1), (2, 0), (2.5, 1), (3, 2)], [(0, 1), (.5, 1), (1, 0), (2, 2), (2.5, 2), (3, 0)],
         [(0, 0), (1, 2), (1.5, 2), (2, 1), (3, 0), (3, 3)], [(0, 0), (.5, 1), (1, 0), (2, 3)]]
HARD = [[(0, 0), (0, 3), (.5, 2), (1, 1), (1.5, 2), (2, 0), (2.5, 2), (3, 1), (3.5, 2)],
        [(0, 0), (.5, 1), (1, 2), (1.5, 2), (2, 0), (2.5, 1), (3, 2), (3.25, 2), (3.5, 2), (3.75, 2)],
        [(0, 0), (.5, 2), (1, 1), (1.5, 1), (2, 0), (2, 3), (3, 1), (3.5, 2)],
        [(0, 0), (1, 1), (2, 3, 2)]]
HARD_C = [[(0, 0), (2, 1)], [(0, 0), (1, 2), (2, 1), (3, 2)], [(0, 0), (2, 1)], [(0, 0), (1, 2), (2, 3, 2)]]
CHART = {'easy': {'A': EASY, 'A1': EASY, 'B': EASY_B},
         'medium': {'A': MED, 'B': MED_B, 'B2': MED_B},
         'hard': {'A': HARD, 'B': HARD, 'C': HARD_C}}


def build(song):
    beat = 60 / song['bpm']
    bars = song['intro'] + sum(int(sum(d for _, d in mel) // 4) for _, mel in song['sections']) + song['outro']
    length = bars * 4 * beat + 2.0
    mix = np.zeros(int(SR * length) + SR * 2)

    def place(sig, sec, gain=1.0):
        i = int(sec * SR); mix[i:i + len(sig)] += gain * sig[:len(mix) - i]

    tonic = song['tonic']
    # 前奏：棍子数拍（最后一小节四下）
    for b in range(song['intro']):
        for k in range(4):
            place(sticks(0.9 if k == 0 else 0.6), (b * 4 + k) * beat)
    notes = []
    bar0 = song['intro']
    for name, mel in song['sections']:
        nb = int(sum(d for _, d in mel) // 4)
        # 旋律
        t = bar0 * 4
        for d, dur in mel:
            if d >= 0:
                f = midi(deg2midi(tonic, d))
                sec, length_s = t * beat, dur * beat * 0.96
                if song['lead'] in ('dizi', 'both'):
                    place(dizi(f * (2 if song['lead'] == 'both' else 1), length_s, 0.6 if song['lead'] == 'dizi' else 0.3), sec)
                if song['lead'] in ('suona', 'both'):
                    place(suona(f, length_s, 0.55), sec)
            t += dur
        # 鼓谱（前景，谱面上的每一下）
        pats = CHART[song['level']][name]
        for i in range(nb):
            pat = pats[i % len(pats)]
            if song['level'] == 'easy' and name == 'A1' and i == nb - 1:
                pat = [(0, 0), (1, 3)]
            for hit in pat:
                bt, lane = hit[0], hit[1]
                sec = ((bar0 + i) * 4 + bt) * beat
                n = {'time': round(sec * 1000), 'lane': lane}
                if len(hit) > 2:
                    n['dur'] = round(hit[2] * beat * 1000)
                    place(cymbal_roll(hit[2] * beat), sec)
                else:
                    place(INST[lane](1.0), sec)
                notes.append(n)
        # 伴奏：每拍拨弦（宫、徵、高宫、徵），很轻的八分音符棍声
        for i in range(nb):
            for k, d in enumerate([0, 3, 5, 3]):
                place(pluck(midi(deg2midi(tonic - 12, d)), 0.3 if k == 0 else 0.2), ((bar0 + i) * 4 + k) * beat)
            for h in range(8):
                place(sticks(0.13), ((bar0 + i) * 4 + h / 2) * beat)
        bar0 += nb
    # 收尾：大鼓 + 长钹 + 主音
    end = bar0 * 4 * beat
    place(big_drum(1.0), end); place(cymbal(0.8, decay=1.0), end)
    notes.append({'time': round(end * 1000), 'lane': 0})
    place(pluck(midi(tonic - 12), 0.35, 1.8), end); place(pluck(midi(tonic - 24), 0.3, 1.8), end)
    if song['lead'] != 'suona':
        place(dizi(midi(tonic + (12 if song['lead'] == 'both' else 0)), 2.5 * beat, 0.5), end)
    else:
        place(suona(midi(tonic), 2.5 * beat, 0.5), end)

    out = mix.copy()
    for dly, g in [(0.031, 0.18), (0.067, 0.12)]:
        k = int(dly * SR); out[k:] += mix[:-k] * g
    out = out[:int(SR * length)]
    out = out / np.max(np.abs(out)) * 0.89
    fade = int(SR * 0.5); out[-fade:] *= np.linspace(1, 0, fade)
    notes.sort(key=lambda n: (n['time'], n['lane']))
    return out, notes, length


def main():
    adir = os.path.join(ROOT, 'assets/audio/yingge'); os.makedirs(adir, exist_ok=True)
    meta = {
        "_说明": "英歌节奏三首歌 = 三个难度。time = 从音频开头算起的毫秒；dur = 长按的毫秒数（只有困难有）；同一个 time 两个音符 = 双押。前奏没有音符。判定以音频播放时间为准。全部由 tools/make_yingge_songs.py 用代码合成，原创，可自由使用（记进 AI 使用记录）。",
        "lanes": [{"key": "ArrowLeft", "alt": "D", "sound": "big drum 大鼓"}, {"key": "ArrowUp", "alt": "F", "sound": "small drum 小鼓"},
                  {"key": "ArrowRight", "alt": "J", "sound": "sticks 对棍"}, {"key": "ArrowDown", "alt": "K", "sound": "cymbal 钹"}],
        "judge_ms": {"perfect": 100, "good": 200},
        "songs": []
    }
    for s in SONGS:
        audio, notes, length = build(s)
        wav = os.path.join(adir, s['id'] + '.wav')
        with wave.open(wav, 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((audio * 32767).astype(np.int16).tobytes())
        for ext, args in [('ogg', ['-c:a', 'libvorbis', '-q:a', '5']), ('mp3', ['-c:a', 'libmp3lame', '-b:a', '128k'])]:
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, *args, os.path.join(adir, s['id'] + '.' + ext)], check=True)
        os.remove(wav)
        meta['songs'].append({"id": s['id'], "en": s['en'], "zh": s['zh'], "level": s['level'], "bpm": s['bpm'],
                              "length_ms": round(length * 1000), "first_note_ms": notes[0]['time'],
                              "audio": [f"assets/audio/yingge/{s['id']}.ogg", f"assets/audio/yingge/{s['id']}.mp3"],
                              "counts": {"notes": len(notes), "doubles": len(notes) - len({n['time'] for n in notes}), "holds": sum('dur' in n for n in notes)},
                              "notes": notes})
        print(s['id'], s['level'], f"{length:.1f}s", len(notes), 'notes')
    json.dump(meta, open(os.path.join(ROOT, 'data/yingge_charts.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
