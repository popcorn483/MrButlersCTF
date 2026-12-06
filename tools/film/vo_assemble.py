#!/usr/bin/env python3
"""The opening film's narration put together from its takes (v217): one Kokoro take per sentence (tools/film/vo_raw), trimmed,
levelled to one loudness, and laid out line by line with pauses between the sentences - a longer beat before each punchline - and
a tail after each line so its joke lands before the next shot. Writes replica/media/voice/lineN.mp3 and prints each shot's length
for js/cine.js. Usage: vo_assemble.py"""
import json, os, subprocess, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(HERE, 'vo_raw'); OUT = os.path.join(HERE, '..', '..', 'replica', 'media', 'voice')
SR = 24000
# each line: lead-in, then [take, pause after it] ..., the last take's pause being the tail before the next shot
LINES = [
    [0.25, ('s1a', 0.5), ('s1b', 0.6)],
    [0.25, ('s2a', 0.4), ('s2b', 0.4), ('s2c', 0.8), ('s2d', 1.1)],          # (the beat before the sticky note)
    [0.25, ('s3a', 0.6), ('s3b', 0.5), ('s3c', 1.1)],
    [0.35, ('s4a', 1.2)],
    [0.25, ('s5a', 0.45), ('s5b', 0.8), ('s5c', 0.45), ('s5d', 1.1)],         # ('And yes.' ... 'We tried turning it off and on again.')
    [0.25, ('s6a', 0.8), ('s6b', 1.3)],                                       # (the Dunnes Stores voucher)
    [0.25, ('s7a', 0.6), ('s7b', 0.85), ('s7c', 1.1)],                        # (Year 9 ... 'Nobody has noticed.')
    [0.25, ('s8a', 0.71), ('s8b', 0.55), ('s8c', 1.2)],                       # (the one with no Wi-Fi; v218: Portora said Port-tor-rah - the
                                                                              #  longer take's 0.09 s taken from its pause, so the shot keeps its length)
    [0.25, ('s9a', 0.5), ('s9b', 1.6)],
]
def load(name):
    with wave.open(os.path.join(RAW, name + '.wav')) as w:
        assert w.getframerate() == SR and w.getnchannels() == 1
        a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
    # trim the silence either end: where the 10 ms envelope first and last rises above -42 dB of the take's peak
    env = np.sqrt(np.convolve(a * a, np.ones(240) / 240, mode='same')); th = env.max() * 10 ** (-42 / 20)
    on = np.nonzero(env > th)[0]; i0 = max(0, on[0] - int(0.03 * SR)); i1 = min(len(a), on[-1] + int(0.09 * SR))
    a = a[i0:i1]; f = int(0.008 * SR); a[:f] *= np.linspace(0, 1, f); a[-f:] *= np.linspace(1, 0, f)
    return a
def rms_db(a):   # (loudness of the speech: the RMS over the frames that are speaking)
    fr = a[: len(a) // 480 * 480].reshape(-1, 480); r = np.sqrt((fr ** 2).mean(1)); r = r[r > r.max() * 0.1]
    return 20 * np.log10(np.sqrt((r ** 2).mean()) + 1e-9)
TARGET = -19.0
out = {'lines': [], 'speech': [], 'shot': []}
for n, L in enumerate(LINES, 1):
    lead, parts = L[0], L[1:]; segs = [np.zeros(int(lead * SR), np.float32)]; tail = 0; speech = 0
    for k, (name, pause) in enumerate(parts):
        a = load(name); a *= 10 ** ((TARGET - rms_db(a)) / 20); speech += len(a) / SR; segs.append(a)
        if k < len(parts) - 1: segs.append(np.zeros(int(pause * SR), np.float32))
        else: tail = pause
    y = np.concatenate(segs); pk = np.abs(y).max()
    if pk > 0.89: y *= 0.89 / pk   # (peaks kept below -1 dB)
    y = np.concatenate([y, np.zeros(int(0.15 * SR), np.float32)])   # (a little room after the last word)
    wav = '/tmp/vo_line%d.wav' % n
    with wave.open(wav, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype(np.int16).tobytes())
    mp3 = os.path.join(OUT, 'line%d.mp3' % n)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '96k', mp3], check=True)
    dur = len(y) / SR; shot = round(dur - 0.15 + tail, 2)
    out['lines'].append(round(dur, 2)); out['speech'].append(round(speech, 2)); out['shot'].append(shot)
print(json.dumps(out))
