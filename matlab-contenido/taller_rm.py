"""Edición tipo comercial sobre video real: Taller de Razonamiento Matemático (verano).
Misma paleta que el de finanzas, con acabado más 'fancy' (degradados, brillos, letras con volumen,
destellos), un problema resuelto con modelo de barras y la voz grave/saturada en el tramo dramático.

Uso: python3 taller_rm.py VIDEO.mov SUBTITULOS.srt [--frame 3.2 ...]
"""
import io, math, os, re, subprocess, sys, wave
import cairo
import numpy as np
from PIL import Image, ImageFilter
from render import hexc, rrect, NAVY, YEL, GREEN, RED, WHITE, ORANGE, PINK
from kit import pop, prog, ease_out, ease_in_out, clamp, sc, music_pop
from carrusel_errores import LOGO
from campana_rescate import PHONE
from audio import SR, sfx, add
from robots import spr
import taller_finanzas as tf
from taller_finanzas import read_srt, word_times, tw, word, cta, end_card, SKY

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
W, H, FPS = 1080, 1920, 30
END_CARD = 2.4
BLUE2 = "#12408A"
# Paleta de marketing (su primer video): blanco y amarillo con contorno rojo y sombra roja oscura
MK_RED, MK_RED2, MK_DARK, MK_YEL = "#E3241C", "#B5120E", "#8A0C0C", "#FDE40C"
tf.SKY = MK_RED                 # fondo del cierre de marca
tf.NAVY = MK_DARK               # texto de la barra de WhatsApp
SKY = MK_RED
KEYWORDS = {"problema", "empezar", "verano", "taller", "razonamiento", "matemático", "analizar", "encontrar",
            "caminos", "fáciles", "escríbenos"}
iskey = lambda s: re.sub(r"[^\wáéíóúñ]", "", s.lower()) in KEYWORDS

def v2(name):
    s = cairo.ImageSurface.create_from_png(os.path.join(HERE, "assets", "robots_v2", name + ".png"))
    return s

def put(c, surf, cx, bottom, h, alpha=1.0, rot=0.0):
    k = h / surf.get_height()
    c.save(); c.translate(cx, bottom); c.rotate(rot); c.scale(k, k)
    c.translate(-surf.get_width() / 2, -surf.get_height()); c.set_source_surface(surf)
    c.get_source().set_filter(cairo.FILTER_BEST); c.paint_with_alpha(alpha); c.restore()


# ---------- piezas "fancy" ----------
def glass_box(c, x, y, w, h, r=34, alpha=1.0):
    """Caja azul con degradado, borde de luz y brillo superior."""
    rrect(c, x, y + 10, w, h, r); c.set_source_rgba(0, 0, 0, 0.28 * alpha); c.fill()
    g = cairo.LinearGradient(0, y, 0, y + h)
    g.add_color_stop_rgba(0, *hexc(MK_RED)[:3], 0.95 * alpha); g.add_color_stop_rgba(1, *hexc(MK_RED2)[:3], 0.95 * alpha)
    rrect(c, x, y, w, h, r); c.set_source(g); c.fill()
    c.save(); rrect(c, x, y, w, h, r); c.clip()
    gl = cairo.LinearGradient(0, y, 0, y + h * 0.5)
    gl.add_color_stop_rgba(0, 1, 1, 1, 0.16 * alpha); gl.add_color_stop_rgba(1, 1, 1, 1, 0)
    c.rectangle(x, y, w, h * 0.5); c.set_source(gl); c.fill(); c.restore()
    rrect(c, x + 1.5, y + 1.5, w - 3, h - 3, r - 1); c.set_line_width(3)
    c.set_source_rgba(1, 0.75, 0.7, 0.6 * alpha); c.stroke()

def shine(c, x, y, w, h, r, t, t0, dur=0.6):
    """Destello diagonal que cruza una forma."""
    p = prog(t, t0, t0 + dur)
    if not (0 < p < 1): return
    c.save(); rrect(c, x, y, w, h, r); c.clip()
    sx = x - 200 + (w + 400) * p
    g = cairo.LinearGradient(sx - 80, 0, sx + 80, 0)
    g.add_color_stop_rgba(0, 1, 1, 1, 0); g.add_color_stop_rgba(0.5, 1, 1, 1, 0.55); g.add_color_stop_rgba(1, 1, 1, 1, 0)
    c.move_to(sx - 60, y - 10); c.line_to(sx + 100, y - 10); c.line_to(sx + 40, y + h + 10); c.line_to(sx - 120, y + h + 10)
    c.close_path(); c.set_source(g); c.fill(); c.restore()

def sparkle(c, x, y, s, alpha=1.0, col=(1, 0.95, 0.6)):
    """Destello de 4 puntas."""
    if s <= 0.5: return
    c.save(); c.translate(x, y)
    pts = []
    for i in range(8):
        a = i * math.pi / 4 - math.pi / 2
        r = s if i % 2 == 0 else s * 0.22
        pts.append((r * math.cos(a), r * math.sin(a)))
    c.move_to(*pts[0])
    for p in pts[1:]: c.line_to(*p)
    c.close_path(); c.set_source_rgba(*col, alpha); c.fill(); c.restore()

def burst(c, t, t0, x, y, n=6, r=90):
    p = prog(t, t0, t0 + 0.55)
    if not (0 < p < 1): return
    for i in range(n):
        a = i * 2 * math.pi / n + 0.3
        rr = r * ease_out(p)
        sparkle(c, x + math.cos(a) * rr, y + math.sin(a) * rr, 18 * (1 - p) + 4, 1 - p)

def setfred(c, size):
    c.select_font_face("Fredoka", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c.set_font_size(size)

def twf(c, s, size):
    setfred(c, size); return c.text_extents(s).x_advance

def word3d(c, s, x, y, size, top=MK_YEL, bottom=MK_YEL, depth=10, alpha=1.0):
    """Estilo marketing: relleno blanco o amarillo, contorno rojo grueso y volumen rojo oscuro."""
    setfred(c, size)
    c.set_line_join(cairo.LINE_JOIN_ROUND)
    for d in range(depth, 0, -1):
        c.move_to(x + d * 0.4, y + d); c.text_path(s)
        c.set_line_width(size * 0.2); c.set_source_rgba(*hexc(MK_DARK, alpha)); c.stroke_preserve(); c.fill()
    c.move_to(x, y); c.text_path(s)
    c.set_line_width(size * 0.2); c.set_source_rgba(*hexc(MK_RED2, alpha)); c.stroke_preserve()
    g = cairo.LinearGradient(0, y - size * 0.75, 0, y)
    g.add_color_stop_rgba(0, *hexc(top)[:3], alpha); g.add_color_stop_rgba(1, *hexc(bottom)[:3], alpha)
    c.set_source(g); c.fill()
    # brillo superior
    c.save(); c.move_to(x, y); c.text_path(s); c.clip()
    gl = cairo.LinearGradient(0, y - size * 0.8, 0, y - size * 0.35)
    gl.add_color_stop_rgba(0, 1, 1, 1, 0.45 * alpha); gl.add_color_stop_rgba(1, 1, 1, 1, 0)
    c.rectangle(x - 10, y - size, twf(c, s, size) + 20, size * 0.65); c.set_source(gl); c.fill(); c.restore()

def caption(c, t, a, b, text, y=1300, size=68):
    if not (a - 0.05 <= t < b + 0.35): return
    out = 1 - ease_in_out(prog(t, b + 0.05, b + 0.35))
    words = word_times(a, b, text)
    space = tw(c, " ", size) + size * 0.16
    PAD = 16
    lines, cur, cw = [], [], 0
    for wt, s in words:
        w_ = tw(c, s, size) + (2 * PAD if iskey(s) else 0)
        if cur and cw + space + w_ > 900:
            lines.append((cur, cw)); cur, cw = [], 0
        cur.append((wt, s, w_)); cw += (space if len(cur) > 1 else 0) + w_
    lines.append((cur, cw))
    lh = size * 1.28
    bw = max(l[1] for l in lines) + 90; bh = lh * len(lines) + 50
    k = pop(t, a - 0.05, 0.35) * out
    c.save(); c.translate(W / 2, y); sc(c, k)
    glass_box(c, -bw / 2, -bh / 2, bw, bh)
    shine(c, -bw / 2, -bh / 2, bw, bh, 34, t, a + 0.1)
    for i, (ws, lw) in enumerate(lines):
        x = -lw / 2; yy = -bh / 2 + 25 + lh * (i + 0.5) + size * 0.33
        for wt, s, w_ in ws:
            kp = pop(t, wt, 0.28)
            if kp > 0.001:
                c.save(); c.translate(x + w_ / 2, yy - size * 0.33); sc(c, kp); c.translate(-(x + w_ / 2), -(yy - size * 0.33))
                if iskey(s):
                    hx, hy, hw, hh = x + PAD - 12, yy - size * 0.84, w_ - 2 * PAD + 24, size * 1.06
                    word(c, s, x + PAD, yy, size, MK_YEL, outline=MK_DARK)
                    burst(c, t, wt + 0.05, hx + hw, hy, 5, 60)
                else:
                    word(c, s, x, yy, size, WHITE)
                c.restore()
            x += w_ + space
    c.restore()


# ---------- el problema y su solución ----------
PROB = ["Ana tiene el doble de canicas", "que Luis. Juntos tienen 18.", "¿Cuántas tiene Ana?"]

def problem_card(c, t, a, solve, end):
    """Tarjeta superior: primero el enunciado; luego se resuelve con un modelo de barras."""
    if not (a <= t < end + 0.4): return
    k = ease_out(prog(t, a, a + 0.45)) * (1 - ease_in_out(prog(t, end, end + 0.4)))
    x, w, h = 60, W - 120, 380
    y = 110 - 520 * (1 - k)
    c.save()
    rrect(c, x, y + 12, w, h, 40); c.set_source_rgba(0, 0, 0, 0.28); c.fill()
    rrect(c, x, y, w, h, 40); c.set_source_rgb(1, 1, 1); c.fill()
    c.save(); rrect(c, x, y, w, h, 40); c.clip()
    g = cairo.LinearGradient(0, y, 0, y + 74); g.add_color_stop_rgb(0, *hexc(MK_RED)[:3]); g.add_color_stop_rgb(1, *hexc(MK_RED2)[:3])
    c.rectangle(x, y, w, 74); c.set_source(g); c.fill(); c.restore()
    s = 56 / LOGO.get_height()
    c.save(); c.translate(x + 24, y + 9); c.scale(s, s); c.set_source_surface(LOGO); c.paint(); c.restore()
    label = "PROBLEMA" if t < solve else "¡A RAZONAR!"
    word(c, label, x + 110, y + 52, 38, WHITE)
    shine(c, x, y, w, h, 40, t, a + 0.5, 0.7)
    sol = prog(t, solve - 0.2, solve + 0.2)
    # enunciado
    if sol < 1:
        for i, line in enumerate(PROB):
            kk = ease_out(prog(t, a + 0.25 + i * 0.35, a + 0.55 + i * 0.35))
            col = NAVY if i < 2 else RED
            word(c, line, x + 50, y + 150 + i * 72 + 15 * (1 - kk), 50 if i < 2 else 54, col, alpha=kk * (1 - sol))
    # modelo de barras
    if sol > 0:
        bx, unit, bh = x + 230, 190, 70
        rows = [("Luis", 1, MK_RED, y + 130), ("Ana", 2, "#F5B800", y + 230)]
        for name, n, col, ry in rows:
            word(c, name, x + 50, ry + 50, 46, NAVY, alpha=sol)
            for j in range(n):
                p = ease_out(prog(t, solve + 0.1 + j * 0.25 + (0.3 if n == 2 else 0), solve + 0.4 + j * 0.25 + (0.3 if n == 2 else 0)))
                if p <= 0: continue
                rrect(c, bx + j * (unit + 10), ry, unit * p, bh, 14)
                g = cairo.LinearGradient(0, ry, 0, ry + bh)
                g.add_color_stop_rgb(0, *[min(1, v + 0.15) for v in hexc(col)[:3]]); g.add_color_stop_rgb(1, *hexc(col)[:3])
                c.set_source(g); c.fill()
                st = solve + 2.2
                if t >= st:
                    kv = pop(t, st, 0.35)
                    c.save(); c.translate(bx + j * (unit + 10) + unit / 2, ry + bh / 2); sc(c, kv)
                    word(c, "6", -tw(c, "6", 48) / 2, 17, 48, WHITE); c.restore()
        # llave "= 18"
        p = ease_out(prog(t, solve + 1.0, solve + 1.4))
        if p > 0:
            ex = bx + 2 * (unit + 10) + 20
            c.move_to(ex, y + 130); c.curve_to(ex + 40, y + 130, ex + 20, y + 215, ex + 50, y + 215)
            c.curve_to(ex + 20, y + 215, ex + 40, y + 300, ex, y + 300)
            c.set_line_width(6); c.set_source_rgba(*hexc(NAVY, p)); c.stroke()
            word(c, "18", ex + 60, y + 235, 64, NAVY, alpha=p)
        st = solve + 2.9
        if t >= st:
            kr = pop(t, st, 0.45)
            c.save(); c.translate(x + w - 200, y + 345); sc(c, kr)
            rrect(c, -150, -38, 300, 76, 38); c.set_source_rgba(*hexc(MK_RED)); c.fill()
            word(c, "Ana = 12", -tw(c, "Ana = 12", 44) / 2, 16, 44, WHITE)
            c.restore()
            burst(c, t, st + 0.1, x + w - 60, y + 320, 7, 100)
    c.restore()

def title_card(c, t, a, b):
    if not (a <= t < b + 0.4): return
    k = ease_out(prog(t, a, a + 0.45)) * (1 - ease_in_out(prog(t, b, b + 0.4)))
    y = 130 - 300 * (1 - k); w = 900; x = (W - w) / 2; h = 210
    glass_box(c, x, y, w, h, 40)
    rrect(c, x + 20, y + 20, 170, 170, 30); c.set_source_rgb(1, 1, 1); c.fill()
    s = 150 / LOGO.get_width()
    c.save(); c.translate(x + 30, y + 30); c.scale(s, s); c.set_source_surface(LOGO); c.paint(); c.restore()
    lab = "VERANO 2027"
    rrect(c, x + 215, y + 28, tw(c, lab, 30) + 44, 50, 25); c.set_source_rgba(*hexc(ORANGE)); c.fill()
    word(c, lab, x + 237, y + 64, 30, WHITE)
    word(c, "Taller de", x + 215, y + 122, 38, "#BFE6FF", w="semi")
    word3d(c, "RAZONAMIENTO", x + 215, y + 182, 56, depth=6)
    shine(c, x, y, w, h, 40, t, a + 0.4, 0.7)

def big_title(c, t, a, b):
    """'RAZONAMIENTO MATEMÁTICO' en grande, con volumen, rebote y destellos."""
    if not (a <= t < b + 0.35): return
    out = 1 - ease_in_out(prog(t, b, b + 0.35))
    for i, (s, size, col) in enumerate((("RAZONAMIENTO", 122, WHITE), ("MATEMÁTICO", 146, MK_YEL))):
        k = pop(t, a + i * 0.18, 0.5) * out
        if k <= 0.001: continue
        wob = 0.02 * math.sin(t * 5 + i)
        c.save(); c.translate(W / 2, 1150 + i * 165); c.rotate(-0.05 + wob); sc(c, k)
        word3d(c, s, -twf(c, s, size) / 2, size * 0.35, size, col, col, depth=12)
        c.restore()
    for i in range(7):
        ph = (t * 1.3 + i * 0.37) % 1
        x = W / 2 + 470 * math.cos(i * 2.1) * 0.95; y = 1230 + 220 * math.sin(i * 1.7)
        sparkle(c, x, y, 26 * math.sin(math.pi * ph) * out, out)

def slow_shout(c, t, a, b):
    """Tramo dramático: '¡Caminos más FÁCILES!' que crece lento, acompañando la voz grave."""
    if not (a <= t < b + 0.35): return
    out = 1 - ease_in_out(prog(t, b, b + 0.35))
    grow = 0.85 + 0.2 * prog(t, a, b)
    for i, (s, size, top, bot, st) in enumerate((("¡Caminos más", 100, WHITE, WHITE, 0.0),
                                                 ("FÁCILES!", 176, MK_YEL, MK_YEL, 0.9))):
        k = ease_out(prog(t, a + st, a + st + 0.6)) * out
        if k <= 0.001: continue
        c.save(); c.translate(W / 2, 1180 + i * 190); sc(c, k * grow)
        for g in (3, 2, 1):   # estela fantasma, efecto 'cámara lenta'
            c.save(); c.translate(0, g * 14); setfred(c, size); c.move_to(-twf(c, s, size) / 2, size * 0.35); c.text_path(s)
            c.set_source_rgba(*hexc(MK_RED, 0.14 * k)); c.fill()
            c.restore()
        word3d(c, s, -twf(c, s, size) / 2, size * 0.35, size, top, bot, depth=12 if i else 8)
        c.restore()
    burst(c, t, a + 1.0, W / 2 + 330, 1300, 8, 140)

def numi(c, t, surf, a, b, x, bottom, h):
    if not (a <= t < b + 0.3): return
    k = pop(t, a, 0.45) * (1 - prog(t, b, b + 0.3))
    hov = 10 * math.sin(t * 2.4)
    c.save(); c.translate(x, bottom - hov); sc(c, k); put(c, surf, 0, 0, h); c.restore()


# ---------- voz grave en el tramo dramático ----------
def heavy_voice(src_wav, dst_wav, a, b):
    """Grave, gruesa y saturada, sin cambiar la duración (labios sincronizados)."""
    tmp = dst_wav + ".fx.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src_wav, "-af",
                    "rubberband=pitch=0.72:formant=preserved,bass=g=9:f=120,asoftclip=type=tanh:threshold=0.5,"
                    "aecho=0.8:0.6:45:0.25,volume=0.9", tmp], check=True)
    def load(p):
        with wave.open(p) as w_:
            return np.frombuffer(w_.readframes(w_.getnframes()), np.int16).astype(float) / 32768, w_.getframerate()
    dry, sr = load(src_wav); wet, _ = load(tmp)
    n = min(len(dry), len(wet)); dry, wet = dry[:n], wet[:n]
    t = np.arange(n) / sr
    m = np.clip((t - a) / 0.08, 0, 1) * np.clip((b - t) / 0.08, 0, 1)
    seg = (t >= a) & (t < b)
    gain = 1.9 * np.sqrt((dry[seg] ** 2).mean()) / max(1e-6, np.sqrt((wet[seg] ** 2).mean()))   # ~ +5,5 dB sobre la voz normal
    out = dry * (1 - m) + np.tanh(wet * gain * 1.2) / np.tanh(1.2) * m
    with wave.open(dst_wav, "wb") as w_:
        w_.setnchannels(1); w_.setsampwidth(2); w_.setframerate(sr)
        w_.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
    os.remove(tmp)


def main():
    video, srt = sys.argv[1], sys.argv[2]
    segs = read_srt(srt)
    S = {i + 1: s for i, s in enumerate(segs)}
    dur_v = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video]))
    DUR = dur_v + END_CARD
    DRAMA = (13.53, 16.6)                      # tramo con bordes negros del original
    SOLVE = S[5][0]
    NUMI_Q, NUMI_IDEA = v2("numi_d02"), v2("numi_a05")

    def overlay(c, t, frozen=None):
        if frozen is not None and t >= dur_v:
            end_card(c, t, dur_v, frozen); cta(c, t, S[7][0]); return
        problem_card(c, t, S[1][0], SOLVE, DRAMA[0] + 1.6)
        numi(c, t, NUMI_Q, S[2][0], S[4][0] - 0.2, 880, 1900, 420)
        numi(c, t, NUMI_IDEA, SOLVE + 1.4, DRAMA[0] - 0.2, 880, 1900, 420)
        big_title(c, t, S[4][0], S[4][0] + 2.4)
        for i, (a, b, txt) in enumerate(segs, 1):
            if i == 6:
                slow_shout(c, t, a, b)
            elif i == 4:
                caption(c, t, a + 2.4, b, "de matLab aprenderá")
            else:
                caption(c, t, a, b, txt)
        cta(c, t, S[7][0])

    os.makedirs(OUT, exist_ok=True)
    reader = subprocess.Popen(["ffmpeg", "-v", "error", "-i", video, "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "bgra", "-"],
                              stdout=subprocess.PIPE)
    fsize = W * H * 4
    if "--frame" in sys.argv:
        want = sorted(float(x) for x in sys.argv[sys.argv.index("--frame") + 1:])
        i = 0
        while want:
            buf = reader.stdout.read(fsize)
            if len(buf) < fsize: break
            t = i / FPS
            if t >= want[0]:
                arr = bytearray(buf)
                surf = cairo.ImageSurface.create_for_data(arr, cairo.FORMAT_ARGB32, W, H)
                overlay(cairo.Context(surf), t); surf.flush()
                surf.write_to_png(f"{OUT}/rm_{want[0]}.png"); want.pop(0)
            i += 1
        reader.kill(); return

    raw = f"{OUT}/rm_voz_raw.wav"; vwav = f"{OUT}/rm_voz.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", video, "-af", "highpass=f=80,loudnorm=I=-16:TP=-2:LRA=9",
                    "-ar", str(SR), "-ac", "1", raw], check=True)
    heavy_voice(raw, vwav, *DRAMA)
    with wave.open(vwav) as w_:
        voice = np.frombuffer(w_.readframes(w_.getnframes()), np.int16).astype(float) / 32768
    n = int(DUR * SR)
    mix = np.zeros(n + SR); mix[:min(n, len(voice))] += voice[:n]
    tt = np.arange(n) / SR
    mus = music_pop(DUR, transpose=4, bpm=118)
    duck = np.where(tt < dur_v, 0.10, 0.35) * np.clip((DUR - tt) / 1.2, 0, 1)
    duck *= np.where((tt > DRAMA[0]) & (tt < DRAMA[1]), 0.35, 1.0)   # la música casi se va en el tramo dramático
    mix[:n] += mus[:n] * duck
    fx = [(S[1][0], "whoosh", 0), (S[2][0], "question", 0), (S[4][0], "boom", 0), (S[4][0] + 0.18, "boom", 1),
          (SOLVE, "whoosh", 0), (SOLVE + 2.9, "success", 0), (DRAMA[0], "boom", 0), (S[7][0], "whoosh", 0),
          (dur_v + 0.15, "fanfare", 0)]
    for tm, kind, p in fx:
        add(mix, sfx(kind, p) * 0.45, tm)
    mix = mix[:n]; mix = np.tanh(mix * 1.1) / np.tanh(1.1); mix *= 0.89 / np.abs(mix).max()
    awav = f"{OUT}/rm_mix.wav"
    with wave.open(awav, "wb") as w_:
        pcm = (mix * 32767).astype(np.int16)
        w_.setnchannels(2); w_.setsampwidth(2); w_.setframerate(SR); w_.writeframes(np.stack([pcm, pcm], 1).tobytes())

    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}", "-r", str(FPS),
                            "-i", "-", "-i", awav, "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
                            "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", f"{OUT}/taller_razonamiento.mp4"],
                           stdin=subprocess.PIPE)
    i, last = 0, None
    while True:
        buf = reader.stdout.read(fsize)
        if len(buf) < fsize: break
        arr = bytearray(buf); last = bytes(buf)
        surf = cairo.ImageSurface.create_for_data(arr, cairo.FORMAT_ARGB32, W, H)
        overlay(cairo.Context(surf), i / FPS); surf.flush()
        enc.stdin.write(bytes(arr)); i += 1
    img = Image.frombuffer("RGBA", (W, H), last, "raw", "BGRA", 0, 1).filter(ImageFilter.GaussianBlur(18))
    b = io.BytesIO(); img.save(b, "PNG"); b.seek(0)
    frozen = cairo.ImageSurface.create_from_png(b)
    dur_v = i / FPS
    for j in range(int(END_CARD * FPS)):
        surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
        overlay(cairo.Context(surf), dur_v + j / FPS, frozen); surf.flush()
        enc.stdin.write(bytes(surf.get_data()))
    enc.stdin.close(); enc.wait()
    print("listo:", f"{OUT}/taller_razonamiento.mp4")

if __name__ == "__main__":
    main()
