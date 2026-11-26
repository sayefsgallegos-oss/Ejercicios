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
# Paleta sobria: morado del logo de matLab, blanco y un amarillo suave solo para resaltar
PURPLE, PURPLE2, INK, ACCENT = "#5B2E91", "#3E1D6B", "#2B1250", "#FFD45C"
MK_RED, MK_RED2, MK_DARK, MK_YEL = PURPLE, PURPLE2, INK, ACCENT   # nombres antiguos usados más abajo
tf.SKY = PURPLE                 # fondo del cierre de marca
tf.NAVY = INK                   # texto de la barra de WhatsApp
SKY = PURPLE
CAP_Y = 1650                    # subtítulos abajo, a la altura de la cintura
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
def glass_box(c, x, y, w, h, r=26, alpha=1.0):
    """Franja oscura translúcida y discreta, con un filo morado a la izquierda."""
    rrect(c, x, y, w, h, r); c.set_source_rgba(0.06, 0.05, 0.12, 0.58 * alpha); c.fill()
    c.save(); rrect(c, x, y, w, h, r); c.clip()
    c.rectangle(x, y, 8, h); c.set_source_rgba(*hexc(PURPLE, alpha)); c.fill(); c.restore()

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

def caption(c, t, a, b, text, y=None, size=52):
    """Subtítulo natural: entra deslizándose y aparece por palabras (fundido), sin rebotes."""
    y = CAP_Y if y is None else y
    if not (a - 0.1 <= t < b + 0.3): return
    k = ease_out(prog(t, a - 0.1, a + 0.2)) * (1 - ease_in_out(prog(t, b, b + 0.3)))
    words = word_times(a, b, text)
    space = tw(c, " ", size) + size * 0.06
    lines, cur, cw = [], [], 0
    for wt, s in words:
        w_ = tw(c, s, size)
        if cur and cw + space + w_ > 880:
            lines.append((cur, cw)); cur, cw = [], 0
        cur.append((wt, s, w_)); cw += (space if len(cur) > 1 else 0) + w_
    lines.append((cur, cw))
    lh = size * 1.3
    bw = max(l[1] for l in lines) + 70; bh = lh * len(lines) + 34
    c.save(); c.translate(W / 2, y + 18 * (1 - k))
    glass_box(c, -bw / 2, -bh / 2, bw, bh, alpha=k)
    for i, (ws, lw) in enumerate(lines):
        x = -lw / 2; yy = -bh / 2 + 17 + lh * (i + 0.5) + size * 0.33
        for wt, s, w_ in ws:
            kp = ease_out(prog(t, wt - 0.05, wt + 0.15)) * k
            if kp > 0.001:
                word(c, s, x, yy + 6 * (1 - kp), size, ACCENT if iskey(s) else WHITE, alpha=kp)
                if iskey(s):   # subrayado fino que se dibuja
                    ul = ease_out(prog(t, wt, wt + 0.3))
                    rrect(c, x, yy + 10, w_ * ul, 5, 2.5); c.set_source_rgba(*hexc(ACCENT, kp)); c.fill()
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
    sol = prog(t, solve - 0.2, solve + 0.2)
    # enunciado
    if sol < 1:
        for i, line in enumerate(PROB):
            kk = ease_out(prog(t, a + 0.25 + i * 0.35, a + 0.55 + i * 0.35))
            col = INK if i < 2 else PURPLE
            word(c, line, x + 50, y + 150 + i * 72 + 15 * (1 - kk), 50 if i < 2 else 54, col, alpha=kk * (1 - sol))
    # modelo de barras
    if sol > 0:
        bx, unit, bh = x + 230, 190, 70
        rows = [("Luis", 1, PURPLE, y + 130), ("Ana", 2, "#F2B705", y + 230)]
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

def soft_title(c, t, a, b, lines, y):
    """Título mediano en franja oscura; cada línea entra deslizándose de lado con fundido."""
    if not (a <= t < b + 0.35): return
    out = 1 - ease_in_out(prog(t, b, b + 0.35))
    widths = [tw(c, s, size) for s, size, col in lines]
    bw = max(widths) + 90; bh = sum(size * 1.2 for _, size, _ in lines) + 40
    k = ease_out(prog(t, a, a + 0.35)) * out
    c.save(); c.translate(W / 2, y)
    glass_box(c, -bw / 2, -bh / 2, bw, bh, 30, alpha=k)
    yy = -bh / 2 + 20
    for i, ((s, size, col), w_) in enumerate(zip(lines, widths)):
        kk = ease_out(prog(t, a + 0.1 + i * 0.18, a + 0.5 + i * 0.18)) * out
        yy += size * 1.2
        word(c, s, -w_ / 2 - 40 * (1 - kk), yy - size * 0.28, size, col, alpha=kk)
    c.restore()

def hero_title(c, t, a, b, y=1420):
    """La 'vedette': RAZONAMIENTO cae letra por letra, MATEMÁTICO crece desde una línea morada,
    un barrido de luz los cruza y al final se elevan y desvanecen con suavidad."""
    if not (a - 0.1 <= t < b + 0.5): return
    out = ease_in_out(prog(t, b, b + 0.3))
    c.save(); c.translate(0, -40 * out)
    # velo suave detrás para dar contraste sin caja
    k0 = ease_out(prog(t, a - 0.1, a + 0.3)) * (1 - out)
    g = cairo.LinearGradient(0, y - 260, 0, y + 200)
    g.add_color_stop_rgba(0, 0.05, 0.03, 0.12, 0); g.add_color_stop_rgba(0.5, 0.05, 0.03, 0.12, 0.55 * k0)
    g.add_color_stop_rgba(1, 0.05, 0.03, 0.12, 0)
    c.rectangle(0, y - 260, W, 460); c.set_source(g); c.fill()
    lines = [("RAZONAMIENTO", 92, WHITE, y - 70, 0.0), ("MATEMÁTICO", 128, ACCENT, y + 70, 0.55)]
    for s_, size, col, yy, d in lines:
        tf.setf(c, "xbold", size)
        total = c.text_extents(s_).x_advance + (len(s_) - 1) * size * 0.04
        x = W / 2 - total / 2
        for i, ch in enumerate(s_):
            tf.setf(c, "xbold", size); cw = c.text_extents(ch).x_advance
            st = a + d + i * 0.045
            p = prog(t, st, st + 0.4)
            if p > 0:
                e = 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2      # rebote corto
                al = clamp(p * 2.5) * (1 - out)
                c.save(); c.translate(x + cw / 2, yy - 70 * (1 - e)); c.rotate(0.25 * (1 - e))
                tf.setf(c, "xbold", size); c.move_to(-cw / 2 + 3, 5); c.text_path(ch)
                c.set_source_rgba(0, 0, 0, 0.35 * al); c.fill()
                word(c, ch, -cw / 2, 0, size, col, alpha=al)
                c.restore()
            x += cw + size * 0.04
        # barrido de luz por la palabra
        sp = prog(t, a + d + 0.75, a + d + 1.35)
        if 0 < sp < 1:
            x0 = W / 2 - total / 2
            c.save(); tf.setf(c, "xbold", size)
            xx = x0
            for ch in s_:
                c.move_to(xx, yy); c.text_path(ch); tf.setf(c, "xbold", size); xx += c.text_extents(ch).x_advance + size * 0.04
            c.clip()
            sx = x0 - 150 + (total + 300) * sp
            gl = cairo.LinearGradient(sx - 90, 0, sx + 90, 0)
            gl.add_color_stop_rgba(0, 1, 1, 1, 0); gl.add_color_stop_rgba(0.5, 1, 1, 1, 0.85); gl.add_color_stop_rgba(1, 1, 1, 1, 0)
            c.rectangle(sx - 90, yy - size, 180, size * 1.2); c.set_source(gl); c.fill(); c.restore()
    # línea morada que se extiende entre las dos palabras
    lp = ease_out(prog(t, a + 0.35, a + 0.8)) * (1 - out)
    if lp > 0:
        rrect(c, W / 2 - 300 * lp, y - 32, 600 * lp, 9, 4.5); c.set_source_rgba(*hexc(PURPLE, 1)); c.fill()
    c.restore()

def word3d_red(c, s, x, y, size, col, depth=12, alpha=1.0):
    """Estilo de marketing: relleno blanco/amarillo, contorno rojo grueso, volumen rojo oscuro y brillo."""
    setfred(c, size); c.set_line_join(cairo.LINE_JOIN_ROUND)
    for d in range(depth, 0, -1):
        c.move_to(x + d * 0.4, y + d); c.text_path(s)
        c.set_line_width(size * 0.2); c.set_source_rgba(*hexc("#8A0C0C", alpha)); c.stroke_preserve(); c.fill()
    c.move_to(x, y); c.text_path(s)
    c.set_line_width(size * 0.2); c.set_source_rgba(*hexc("#D81E16", alpha)); c.stroke_preserve()
    c.set_source_rgba(*hexc(col, alpha)); c.fill()
    c.save(); c.move_to(x, y); c.text_path(s); c.clip()
    gl = cairo.LinearGradient(0, y - size * 0.8, 0, y - size * 0.35)
    gl.add_color_stop_rgba(0, 1, 1, 1, 0.45 * alpha); gl.add_color_stop_rgba(1, 1, 1, 1, 0)
    c.rectangle(x - 10, y - size, twf(c, s, size) + 20, size * 0.65); c.set_source(gl); c.fill(); c.restore()

def big_title(c, t, a, b, y0=235):
    """'RAZONAMIENTO MATEMÁTICO' arriba: entra con rebote, se mece con suavidad y lo rodean destellos."""
    if not (a <= t < b + 0.35): return
    out = 1 - ease_in_out(prog(t, b, b + 0.35))
    for i, (s_, size, col) in enumerate((("RAZONAMIENTO", 118, WHITE), ("MATEMÁTICO", 142, "#FDE40C"))):
        k = pop(t, a + i * 0.18, 0.5) * out
        if k <= 0.001: continue
        wob = 0.02 * math.sin(t * 5 + i)
        c.save(); c.translate(W / 2, y0 + i * 150); c.rotate(-0.04 + wob); sc(c, k)
        word3d_red(c, s_, -twf(c, s_, size) / 2, size * 0.35, size, col)
        c.restore()
    for i in range(7):
        ph = (t * 1.3 + i * 0.37) % 1
        x = W / 2 + 470 * math.cos(i * 2.1) * 0.95; y = y0 + 80 + 170 * math.sin(i * 1.7)
        sparkle(c, x, y, 26 * math.sin(math.pi * ph) * out, out)

def slow_shout(c, t, a, b):
    """Tramo del fondo negro: frase importante, sobria, que aparece lento."""
    soft_title(c, t, a, b, [("Caminos más", 56, WHITE), ("FÁCILES", 88, ACCENT)], CAP_Y - 40)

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


_PIECES = None
def logo_pieces():
    """Separa el logo por color en piezas (pétalos y barra roja con el texto) para animarlas por separado."""
    global _PIECES
    if _PIECES is not None: return _PIECES
    from scipy import ndimage
    a = np.array(Image.open(os.path.join(HERE, "assets", "logo.png")).convert("RGBA"))
    rgb = a[..., :3].astype(float); op = a[..., 3] > 10
    cents = {"rojo": (205, 25, 25), "morado": (95, 50, 140), "azul": (20, 165, 220), "amarillo": (245, 205, 20),
             "verde": (130, 200, 50), "verde2": (20, 125, 60), "rosa": (215, 20, 130), "naranja": (245, 130, 20)}
    names = list(cents); C = np.array([cents[k] for k in names], float)
    d = ((rgb[..., None, :] - C) ** 2).sum(-1)
    lab = np.argmin(d, -1)
    white = (rgb.min(-1) > 200)
    red = op & (lab == names.index("rojo")) & ~white
    ys, xs = np.nonzero(red)
    inbar = np.zeros_like(white); inbar[ys.min():ys.max() + 1, xs.min():xs.max() + 1] = True
    lab[white & inbar] = names.index("rojo")    # solo el texto blanco dentro de la barra va con ella
    op = op & ~(white & ~inbar)                 # los contornos blancos sobran: el círculo ya es blanco
    pieces = []
    for i, nm in enumerate(names):
        m = op & (lab == i)
        if nm != "rojo":                         # un color puede tener varias tiras: cada una es su pieza
            cc, n = ndimage.label(m)
            parts = [cc == j for j in range(1, n + 1) if (cc == j).sum() > 120]
        else:
            parts = [m] if m.sum() else []
        for pm in parts:
            pa = a.copy(); pa[..., 3] = np.where(ndimage.binary_dilation(pm, iterations=1), a[..., 3], 0)
            ys, xs = np.nonzero(pm)
            b = io.BytesIO(); Image.fromarray(pa).save(b, "PNG"); b.seek(0)
            pieces.append((nm, cairo.ImageSurface.create_from_png(b), xs.mean(), ys.mean()))
    pieces.sort(key=lambda p: p[0] == "rojo")   # la barra roja al final (encima)
    _PIECES = (pieces, a.shape[1], a.shape[0])
    return _PIECES

def logo_build(c, t, t0, t_out, cx=W / 2, cy=1330, size=300):
    """Insignia: círculo blanco que late, pétalos que llegan girando desde afuera, la barra roja con 'matLab'
    que entra deslizándose justo al decir la palabra, onda de luz y destellos; sale encogiéndose con un giro."""
    if not (t0 - 0.6 <= t < t_out + 0.45): return
    pieces, lw, lh = logo_pieces()
    k_out = ease_in_out(prog(t, t_out, t_out + 0.4))
    float_y = 8 * math.sin(t * 2.6)
    c.save(); c.translate(cx, cy + float_y - 120 * k_out)
    c.rotate(0.5 * k_out); sc(c, 1 - 0.85 * k_out)
    # círculo de fondo
    kb = pop(t, t0 - 0.6, 0.45)
    if kb > 0:
        c.save(); sc(c, kb)
        c.arc(0, 8, size * 0.56, 0, 2 * math.pi); c.set_source_rgba(0, 0, 0, 0.22 * (1 - k_out)); c.fill()
        c.arc(0, 0, size * 0.56, 0, 2 * math.pi); c.set_source_rgba(1, 1, 1, 1 - k_out); c.fill()
        c.restore()
    s = size / lw
    petals = [p for p in pieces if p[0] != "rojo"]
    for i, (nm, surf, px, py) in enumerate(pieces):
        if nm == "rojo":
            st = t0 - 0.05; p = ease_out(prog(t, st, st + 0.35))
            dx, dy, rot, scl = -size * 1.4 * (1 - p), 0, 0, 1
            stretch = 1 + 0.25 * (1 - p)
            alpha = clamp(p * 3)
        else:
            st = t0 - 0.5 + i * 0.05; p = pop(t, st, 0.45)
            vx, vy = px - lw / 2, py - lh / 2; nrm = math.hypot(vx, vy) or 1
            dx, dy = vx / nrm * size * 0.9 * (1 - clamp(p)), vy / nrm * size * 0.9 * (1 - clamp(p))
            rot = (1.2 if i % 2 else -1.2) * (1 - clamp(p)); scl = max(p, 0.001); stretch = 1
            alpha = clamp(p * 2)
        if alpha <= 0: continue
        c.save(); c.translate(dx, dy); c.rotate(rot); c.scale(scl * stretch, scl)
        c.scale(s, s); c.translate(-lw / 2, -lh / 2)
        c.set_source_surface(surf); c.get_source().set_filter(cairo.FILTER_BEST); c.paint_with_alpha(alpha * (1 - k_out))
        c.restore()
    # onda de luz y brillo al completarse
    rp = prog(t, t0 + 0.3, t0 + 1.0)
    if 0 < rp < 1:
        c.arc(0, 0, size * (0.56 + 0.5 * ease_out(rp)), 0, 2 * math.pi)
        c.set_line_width(10 * (1 - rp)); c.set_source_rgba(*hexc(MK_YEL, 1 - rp)); c.stroke()
    c.save(); c.arc(0, 0, size * 0.56, 0, 2 * math.pi); c.clip()
    shine(c, -size * 0.6, -size * 0.6, size * 1.2, size * 1.2, 0, t, t0 + 0.35, 0.6)
    c.restore()
    c.restore()
    burst(c, t, t0 + 0.3, cx, cy, 8, size * 0.75)


def main():
    video, srt = sys.argv[1], sys.argv[2]
    segs = read_srt(srt)
    S = {i + 1: s for i, s in enumerate(segs)}
    dur_v = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video]))
    DUR = dur_v + END_CARD
    DRAMA = (13.53, 16.6)                      # tramo con bordes negros del original
    SOLVE = S[5][0]
    NUMI_Q, NUMI_IDEA = v2("numi_d02"), v2("numi_a05")
    T_MATLAB = next(t for t, w in word_times(*S[4]) if w.lower().startswith("matlab"))
    LOGO_OUT = S[4][1] + 0.15

    def overlay(c, t, frozen=None):
        if frozen is not None and t >= dur_v:
            end_card(c, t, dur_v, frozen); cta(c, t, S[7][0]); return
        big_title(c, t, S[4][0] - 0.05, T_MATLAB - 0.55)
        logo_build(c, t, T_MATLAB + 0.15, LOGO_OUT)
        for i, (a, b, txt) in enumerate(segs, 1):
            if i == 6:
                slow_shout(c, t, a, b)
            elif i == 4:
                caption(c, t, T_MATLAB - 0.25, b, "de matLab aprenderá")
            elif i == 7:
                caption(c, t, a, b, txt, y=1450)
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
    vwav = raw                                  # voz normal, sin efecto
    with wave.open(vwav) as w_:
        voice = np.frombuffer(w_.readframes(w_.getnframes()), np.int16).astype(float) / 32768
    n = int(DUR * SR)
    mix = np.zeros(n + SR); mix[:min(n, len(voice))] += voice[:n]
    tt = np.arange(n) / SR
    mus = music_pop(DUR, transpose=4, bpm=122)
    # 'ducking': la música baja cuando ella habla y sube en las pausas
    env = np.abs(np.concatenate([voice[:n], np.zeros(max(0, n - len(voice)))]))
    win = int(0.12 * SR); env = np.convolve(env, np.ones(win) / win, "same")
    env = env / (env.max() + 1e-9)
    level = 0.30 - 0.17 * np.clip(env * 4, 0, 1)
    level = np.where(tt < dur_v, level, 0.45)
    # en el fondo negro la música se corta (para que se centre en lo importante) y luego vuelve
    cut = np.clip((DRAMA[0] - tt) / 0.12, 0, 1) + np.clip((tt - DRAMA[1]) / 0.25, 0, 1)
    level *= np.clip(cut, 0, 1) * np.clip((DUR - tt) / 1.2, 0, 1) * np.clip(tt / 0.4, 0, 1)
    mix[:n] += mus[:n] * level
    fx = [(S[1][0], "whoosh", 0), (S[2][0], "question", 0), (S[4][0], "boom", 0), (S[4][0] + 0.18, "boom", 1),
          (S[4][0], "whoosh", 0), (S[4][0] + 0.6, "pop", 1), (DRAMA[0], "boom", 0), (DRAMA[1], "whoosh", 0),
          (T_MATLAB - 0.5, "whoosh", 0), (T_MATLAB, "pop", 2), (T_MATLAB + 0.3, "success", 1), (S[7][0], "whoosh", 0),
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
