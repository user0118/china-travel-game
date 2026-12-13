"""英歌节奏 20 秒 Demo「出巡 Drum Awakening」：用代码合成的原创鼓乐 + 谱面。

90 BPM，4/4。第 1 小节只有棍子数拍（不出音符），第 2–7 小节出音符，第 8 小节前两拍收尾。
四条轨道 = 四种声音：0 ← 大鼓、1 ↑ 小鼓、2 → 对棍、3 ↓ 钹。谱面里每个音符都对着一下真的敲击；
背景只有很轻的八分音符棍声和低音，不出音符。全部用 numpy 合成，没有采样，没有版权问题。

用法：python3 tools/make_yingge_demo.py
输出：assets/audio/yingge/drum_awakening_demo.ogg、.mp3，data/yingge_chart_demo.json
"""
import json, subprocess, numpy as np, wave, os

SR = 44100
BPM = 90
BEAT = 60 / BPM
rng = np.random.default_rng(2027)

def env(n, decay):
    t = np.arange(n) / SR
    return np.exp(-t / decay)

def big_drum(v=1.0):           # 大鼓：120 → 50 Hz 下滑 + 低频噪声
    n = int(SR * 0.7); t = np.arange(n) / SR
    f = 50 + 70 * np.exp(-t / 0.04)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * env(n, 0.28)
    thump = np.convolve(rng.standard_normal(n), np.ones(40) / 40, 'same') * env(n, 0.03) * 0.6
    return v * (body + thump)

def small_drum(v=1.0):         # 小鼓：220 → 170 Hz + 中频噪声
    n = int(SR * 0.3); t = np.arange(n) / SR
    f = 170 + 60 * np.exp(-t / 0.02)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.09)
    noise = np.convolve(rng.standard_normal(n), [1, -0.6], 'same') * env(n, 0.05) * 0.35
    return v * (body + noise) * 0.8

def sticks(v=1.0):             # 对棍：木棍相击，短促的高频
    n = int(SR * 0.08); t = np.arange(n) / SR
    tone = (np.sin(2 * np.pi * 2150 * t) + 0.6 * np.sin(2 * np.pi * 3320 * t) + 0.3 * np.sin(2 * np.pi * 1240 * t))
    noise = np.diff(rng.standard_normal(n + 1)) * 0.25
    return v * (tone * 0.5 + noise) * env(n, 0.015)

def cymbal(v=1.0, decay=0.45): # 钹：一组不成谐波的金属泛音 + 高频噪声
    n = int(SR * (decay * 3)); t = np.arange(n) / SR
    freqs = [523, 741, 989, 1291, 1663, 2207, 2903, 3611]
    metal = sum(np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28)) / (i + 1) ** 0.5 for i, f in enumerate(freqs))
    hiss = np.diff(rng.standard_normal(n + 1)) * 0.5
    return v * (metal * 0.25 + hiss * 0.5) * env(n, decay) * 0.6

INST = [big_drum, small_drum, sticks, cymbal]

# 谱面：(拍号, 轨道)，拍号从 0 开始；第 0–3 拍是数拍
B = lambda bar, beat: (bar - 1) * 4 + beat
notes = []
def bar(n, pattern):
    for beat, lane in pattern:
        notes.append((B(n, beat), lane))
# 第 2–3 小节：四分音符，大鼓开场
bar(2, [(0, 0), (1, 2), (2, 0), (3, 2)])
bar(3, [(0, 0), (1, 1), (2, 0), (3, 3)])
# 第 4–5 小节：加八分音符
bar(4, [(0, 0), (1, 2), (1.5, 2), (2, 0), (3, 1)])
bar(5, [(0, 0), (1, 1), (2, 2), (2.5, 2), (3, 3)])
# 第 6–7 小节：大鼓、小鼓一问一答
bar(6, [(0, 0), (0.5, 1), (1, 0), (2, 2), (2.5, 2), (3, 1)])
bar(7, [(0, 0), (1, 1), (1.5, 1), (2, 2), (3, 3)])
# 第 8 小节：大鼓 + 钹收尾
bar(8, [(0, 0), (1, 3)])

length = B(8, 2) * BEAT + 1.6
mix = np.zeros(int(SR * length) + SR)
def place(sig, sec):
    i = int(sec * SR); mix[i:i + len(sig)] += sig[:len(mix) - i]

# 背景：第 1 小节棍子数拍（四下），之后很轻的八分音符棍声 + 每小节一下低音
for k in range(4): place(sticks(0.9 if k == 0 else 0.7), k * BEAT)
for b8 in range(8, int(B(8, 0) * 2)):
    place(sticks(0.16), b8 * BEAT / 2)
for b in range(1, 8): place(big_drum(0.25), B(b + 1, 0) * BEAT - 0.0)
# 前景：谱面上的每一下
chart = []
for beat, lane in notes:
    sec = beat * BEAT
    place(INST[lane](1.0), sec)
    chart.append({"time": round(sec * 1000), "lane": lane})
# 结尾的钹长一点
place(cymbal(0.7, decay=0.9), B(8, 1) * BEAT)

# 简单的空间感：两路短延迟
out = mix.copy()
for d, g in [(0.031, 0.18), (0.067, 0.12)]:
    k = int(d * SR); out[k:] += mix[:-k] * g
out = out[:int(SR * length)]
out = out / np.max(np.abs(out)) * 0.89
fade = int(SR * 0.4); out[-fade:] *= np.linspace(1, 0, fade)
pcm = (out * 32767).astype(np.int16)

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
adir = os.path.join(root, 'assets/audio/yingge'); os.makedirs(adir, exist_ok=True)
wav = os.path.join(adir, 'drum_awakening_demo.wav')
with wave.open(wav, 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
for ext, args in [('ogg', ['-c:a', 'libvorbis', '-q:a', '5']), ('mp3', ['-c:a', 'libmp3lame', '-b:a', '128k'])]:
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, *args, os.path.join(adir, 'drum_awakening_demo.' + ext)], check=True)
os.remove(wav)
meta = {
    "song": {"id": "drum_awakening", "en": "Drum Awakening", "zh": "出巡", "bpm": BPM, "length_ms": round(length * 1000),
             "audio": ["assets/audio/yingge/drum_awakening_demo.ogg", "assets/audio/yingge/drum_awakening_demo.mp3"],
             "source": "原创：tools/make_yingge_demo.py 用 numpy 合成（Claude 写的代码，没有采样、没有现成音乐），可自由使用；记进 AI 使用记录"},
    "lanes": [{"key": "ArrowLeft", "alt": "D", "sound": "big drum 大鼓"}, {"key": "ArrowUp", "alt": "F", "sound": "small drum 小鼓"},
              {"key": "ArrowRight", "alt": "J", "sound": "sticks 对棍"}, {"key": "ArrowDown", "alt": "K", "sound": "cymbal 钹"}],
    "judge_ms": {"perfect": 100, "good": 200},
    "note": "time = 从音频开头算起的毫秒；第 1 小节（0–2667 ms）是数拍，没有音符。判定以音频播放时间为准。",
    "notes": chart
}
json.dump(meta, open(os.path.join(root, 'data/yingge_chart_demo.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(chart), 'notes,', round(length, 2), 's')
