import os
import wave
import numpy as np

OUT_DIR = "/workspace/assets/audio"
os.makedirs(OUT_DIR, exist_ok=True)
SR = 44100


def save_wav(filename, samples):
    samples = np.clip(samples, -1.0, 1.0)
    pcm = (samples * 32767.0).astype(np.int16)
    path = os.path.join(OUT_DIR, filename)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"Wrote {path} ({len(samples) / SR:.2f}s)")


def env_exp(t, attack=0.004, decay=0.12):
    a = np.minimum(1.0, t / max(attack, 1e-5))
    d = np.exp(-t / max(decay, 1e-5))
    return a * d


def pop_burst(t, f0=360.0, f1=980.0, dur=0.065):
    # Crisp upward pitch-swept bubble pop
    mask = t < dur
    tt = t[mask]
    out = np.zeros_like(t)
    phase = 2 * np.pi * (f0 * tt + 0.5 * (f1 - f0) * (tt ** 2) / dur)
    out[mask] = np.sin(phase) * env_exp(tt, 0.002, 0.022)
    return out


def chime_note(t, start, freq, decay=0.18, amp=0.5):
    tt = t - start
    mask = tt >= 0
    out = np.zeros_like(t)
    tm = tt[mask]
    sig = (
        0.72 * np.sin(2 * np.pi * freq * tm)
        + 0.22 * np.sin(2 * np.pi * freq * 2.0 * tm) * np.exp(-tm / (decay * 0.45))
        + 0.06 * np.sin(2 * np.pi * freq * 3.0 * tm) * np.exp(-tm / (decay * 0.25))
    )
    out[mask] = sig * env_exp(tm, 0.003, decay) * amp
    return out


def gen_pickup_10():
    t = np.linspace(0, 0.36, int(SR * 0.36), endpoint=False)
    sig = 0.65 * pop_burst(t, 380, 1050, 0.06)
    sig += chime_note(t, 0.02, 587.33, 0.14, 0.45)  # D5
    sig += chime_note(t, 0.075, 880.0, 0.18, 0.48)  # A5
    save_wav("sfx_pickup_10.wav", sig * 0.85)


def gen_pickup_20():
    t = np.linspace(0, 0.46, int(SR * 0.46), endpoint=False)
    sig = 0.65 * pop_burst(t, 420, 1220, 0.06)
    sig += chime_note(t, 0.02, 659.25, 0.14, 0.42)  # E5
    sig += chime_note(t, 0.07, 830.61, 0.15, 0.42)  # G#5
    sig += chime_note(t, 0.12, 987.77, 0.22, 0.48)  # B5
    save_wav("sfx_pickup_20.wav", sig * 0.85)


def gen_pickup_50():
    t = np.linspace(0, 0.65, int(SR * 0.65), endpoint=False)
    sig = 0.65 * pop_burst(t, 480, 1480, 0.07)
    notes = [523.25, 659.25, 783.99, 1046.50, 1318.51]  # C5 E5 G5 C6 E6
    for i, f in enumerate(notes):
        sig += chime_note(t, 0.02 + i * 0.055, f, 0.24, 0.34)
    save_wav("sfx_pickup_50.wav", sig * 0.85)


def gen_hit():
    t = np.linspace(0, 0.45, int(SR * 0.45), endpoint=False)
    rng = np.random.default_rng(42)
    # Hollow boat hull thud
    freq = 150.0 * np.exp(-t * 9.0) + 52.0
    phase = 2 * np.pi * np.cumsum(freq) / SR
    thud = np.sin(phase) * env_exp(t, 0.003, 0.11) * 0.75
    # Filtered water splash noise
    noise = rng.standard_normal(len(t))
    kernel = np.ones(18) / 18.0
    splash = np.convolve(noise, kernel, mode="same") * env_exp(t, 0.008, 0.16) * 0.55
    # Low warning boop
    boop = np.sin(2 * np.pi * 190.0 * t) * env_exp(t, 0.01, 0.14) * 0.25
    save_wav("sfx_hit.wav", (thud + splash + boop) * 0.9)


def gen_goal():
    t = np.linspace(0, 1.45, int(SR * 1.45), endpoint=False)
    melody = [
        (0.00, 523.25, 0.18, 0.38),  # C5
        (0.11, 659.25, 0.18, 0.38),  # E5
        (0.22, 783.99, 0.20, 0.40),  # G5
        (0.35, 1046.5, 0.65, 0.45),  # C6
        (0.35, 783.99, 0.60, 0.28),  # G5
        (0.35, 659.25, 0.60, 0.25),  # E5
        (0.55, 1318.5, 0.65, 0.32),  # E6 shimmer
    ]
    sig = np.zeros_like(t)
    for st, f, dec, amp in melody:
        sig += chime_note(t, st, f, dec, amp)
    save_wav("sfx_goal.wav", sig * 0.85)


def gen_gameover():
    t = np.linspace(0, 1.0, int(SR * 1.0), endpoint=False)
    notes = [
        (0.00, 523.25, 0.20, 0.40),  # C5
        (0.18, 493.88, 0.20, 0.38),  # B4
        (0.36, 440.00, 0.22, 0.38),  # A4
        (0.54, 392.00, 0.42, 0.42),  # G4
    ]
    sig = np.zeros_like(t)
    for st, f, dec, amp in notes:
        sig += chime_note(t, st, f, dec, amp)
    save_wav("sfx_gameover.wav", sig * 0.85)


def gen_ui():
    t = np.linspace(0, 0.12, int(SR * 0.12), endpoint=False)
    sig = 0.75 * pop_burst(t, 520, 1100, 0.045) + chime_note(t, 0.01, 987.77, 0.06, 0.3)
    save_wav("sfx_ui.wav", sig * 0.8)


if __name__ == "__main__":
    gen_pickup_10()
    gen_pickup_20()
    gen_pickup_50()
    gen_hit()
    gen_goal()
    gen_gameover()
    gen_ui()
    print("All SFX generated.")
