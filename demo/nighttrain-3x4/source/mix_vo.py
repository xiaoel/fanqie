import json, wave, numpy as np, os
SR = 48000
def read_wav(p):
    w = wave.open(p, 'rb'); n = w.getnframes(); ch = w.getnchannels()
    a = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768.0
    a = a.reshape(-1, ch)
    if ch == 1: a = np.repeat(a, 2, axis=1)
    return a, w.getframerate()

_raw = open('vo/plan.json','rb').read()
try: plan = json.loads(_raw.decode('utf-8'))
except UnicodeDecodeError: plan = json.loads(_raw.decode('gbk'))
dur = 22.5
N = int(dur * SR) + SR // 2
vo = np.zeros((N, 2), dtype=np.float32)
for p in plan:
    a, sr = read_wav(p['wav'])
    if sr != SR: raise SystemExit('bad sr')
    i = int(p['start'] * SR)
    j = min(N, i + len(a))
    vo[i:j] += a[:j - i]

sfx, sr = read_wav('sfx.wav')
if sr != SR: raise SystemExit('bad sfx sr')
if len(sfx) < N: sfx = np.pad(sfx, ((0, N - len(sfx)), (0, 0)))
else: sfx = sfx[:N]

def peak(x): return float(np.abs(x).max()) or 1e-9
vo *= 10 ** (-3.6 / 20) / peak(vo)
sfx *= 10 ** (-14.0 / 20) / peak(sfx)

env = np.abs(vo).max(axis=1)
k = int(0.08 * SR); kern = np.ones(k) / k
env = np.convolve(env, kern, mode='same')
gate = np.clip(env / 0.02, 0, 1)
sfx *= (1 - 0.62 * gate)[:, None]

mix = vo + sfx
p = peak(mix)
if p > 10 ** (-1.0 / 20):
    mix *= 10 ** (-1.0 / 20) / p
# fade the very end
tail = int(0.25 * SR)
mix[-tail:] *= np.linspace(1, 0, tail)[:, None]

out = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
w = wave.open('vo_mix.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes(out.tobytes()); w.close()
print('vo peak', round(20*np.log10(peak(vo)),1), 'sfx peak', round(20*np.log10(peak(sfx)),1),
      'mix peak', round(20*np.log10(peak(mix)),1), 'dur', round(len(mix)/SR,2))
