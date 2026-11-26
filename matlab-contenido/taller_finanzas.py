"""Edición tipo comercial sobre video real: Taller de Finanzas (verano).
Subtítulos animados palabra por palabra sincronizados con el .srt, palabras clave resaltadas,
gráficos animados por frase, logo con entrada/salida y cierre con WhatsApp + QR.

Uso: python3 taller_finanzas.py VIDEO.mov SUBTITULOS.srt [--frame 3.2 ...]
"""
import io, math, os, re, subprocess, sys, wave
import cairo
import numpy as np
from PIL import Image, ImageFilter
from render import hexc, rrect, NAVY, YEL, GREEN, RED, WHITE, ORANGE, PINK
from kit import pop, prog, ease_out, ease_in_out, clamp, fade, sc, check, bulb, music_pop, CONF
from carrusel_errores import LOGO, setf
from campana_rescate import qr_block, wa_icon, PHONE, IG
from audio import SR, sfx, add

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
W, H, FPS = 1080, 1920, 30
SKY, GOLD, GOLD2 = "#1AA7EC", "#FFC93C", "#E8A317"
END_CARD = 2.4                      # segundos extra de cierre después del video
KEYWORDS = {"propina", "nada", "mamá", "emprender", "talleres", "finanzas", "administrar",
            "ahorrar", "potenciar", "futuro", "financiero", "escríbenos"}


# ---------- subtítulos ----------
def read_srt(path):
    txt = open(path, encoding="utf-8-sig").read()
    segs = []
    for m in re.finditer(r"(\d\d):(\d\d):(\d\d),(\d+)\s*-->\s*(\d\d):(\d\d):(\d\d),(\d+)\s*\n(.+?)(?:\n\s*\n|\Z)", txt, re.S):
        g = m.groups()
        a = int(g[0]) * 3600 + int(g[1]) * 60 + int(g[2]) + int(g[3]) / 1000
        b = int(g[4]) * 3600 + int(g[5]) * 60 + int(g[6]) + int(g[7]) / 1000
        segs.append((a, b, " ".join(g[8].split())))
    return segs

def word_times(a, b, text):
    """Reparte la frase en palabras con tiempos proporcionales a su largo."""
    words = text.split()
    wts = [len(w) + 2 for w in words]
    tot = sum(wts); t = a; out = []
    for w, k in zip(words, wts):
        out.append((t, w)); t += (b - a) * k / tot
    return out


# ---------- texto ----------
def tw(c, s, size, w="xbold"):
    setf(c, w, size); return c.text_extents(s).x_advance

def word(c, s, x, y, size, color, alpha=1.0, w="xbold", outline=None):
    setf(c, w, size); c.move_to(x, y); c.text_path(s)
    if outline:
        c.set_line_join(cairo.LINE_JOIN_ROUND); c.set_line_width(size * 0.16)
        c.set_source_rgba(*hexc(outline, alpha)); c.stroke_preserve()
    c.set_source_rgba(*hexc(color, alpha)); c.fill()

def caption(c, t, a, b, text, y=1270, size=70):
    """Frase en caja oscura; cada palabra entra con 'pop' y las palabras clave se resaltan en amarillo."""
    if not (a - 0.05 <= t < b + 0.35): return
    out = 1 - ease_in_out(prog(t, b + 0.05, b + 0.35))
    words = word_times(a, b, text)
    space = tw(c, " ", size) + size * 0.08
    PAD = 16                                  # margen extra a cada lado de una palabra resaltada
    iskey = lambda s: re.sub(r"[^\wáéíóúñ]", "", s.lower()) in KEYWORDS
    lines, cur, cw = [], [], 0
    for wt, s in words:
        w_ = tw(c, s, size) + (2 * PAD if iskey(s) else 0)
        if cur and cw + space + w_ > 900:
            lines.append((cur, cw)); cur, cw = [], 0
        cur.append((wt, s, w_)); cw += (space if len(cur) > 1 else 0) + w_
    lines.append((cur, cw))
    lh = size * 1.25
    bw = max(l[1] for l in lines) + 90; bh = lh * len(lines) + 50
    k = pop(t, a - 0.05, 0.35) * out
    c.save(); c.translate(W / 2, y); sc(c, k)
    rrect(c, -bw / 2, -bh / 2 + 8, bw, bh, 34); c.set_source_rgba(0, 0, 0, 0.25); c.fill()
    rrect(c, -bw / 2, -bh / 2, bw, bh, 34); c.set_source_rgba(*hexc(NAVY, 0.88)); c.fill()
    for i, (ws, lw) in enumerate(lines):
        x = -lw / 2; yy = -bh / 2 + 25 + lh * (i + 0.5) + size * 0.33
        for wt, s, w_ in ws:
            kp = pop(t, wt, 0.28)
            if kp > 0.001:
                key = iskey(s)
                c.save(); c.translate(x + w_ / 2, yy - size * 0.33); sc(c, kp); c.translate(-(x + w_ / 2), -(yy - size * 0.33))
                if key:   # el resaltado avanza; la parte aún no cubierta sigue en blanco
                    hl = ease_out(prog(t, wt, wt + 0.2))
                    word(c, s, x + PAD, yy, size, WHITE)
                    c.save(); rrect(c, x + PAD - 10, yy - size * 0.82, (w_ - 2 * PAD + 20) * hl, size * 1.02, 14); c.clip()
                    c.set_source_rgba(*hexc(YEL)); c.paint()
                    word(c, s, x + PAD, yy, size, NAVY); c.restore()
                else:
                    word(c, s, x, yy, size, WHITE)
                c.restore()
            x += w_ + space
    c.restore()


# ---------- gráficos ----------
def coin(c, x, y, r, rot=0.0, alpha=1.0):
    c.save(); c.translate(x, y); c.scale(max(0.08, abs(math.cos(rot))), 1)
    c.arc(0, 0, r, 0, 2 * math.pi); c.set_source_rgba(*hexc(GOLD2, alpha)); c.fill()
    c.arc(0, -r * 0.06, r * 0.86, 0, 2 * math.pi); c.set_source_rgba(*hexc(GOLD, alpha)); c.fill()
    c.arc(0, -r * 0.06, r * 0.66, 0, 2 * math.pi); c.set_line_width(r * 0.08); c.set_source_rgba(*hexc(GOLD2, alpha)); c.stroke()
    setf(c, "xbold", r * 0.8); e = c.text_extents("S/")
    c.move_to(-e.x_advance / 2, r * 0.22); c.text_path("S/"); c.set_source_rgba(*hexc("#9A6A00", alpha)); c.fill()
    c.restore()

def coins_scene(c, t, a, b, nada_t):
    """Lluvia de monedas en 'propina'; en 'nada' se desvanecen y queda S/ 0.00."""
    if not (a <= t < b + 0.4): return
    rng = np.random.default_rng(3)
    for i in range(9):
        x = 140 + i * 100 + rng.uniform(-30, 30)
        st = a + 0.5 + i * 0.07
        p = prog(t, st, st + 0.7)
        if p <= 0: continue
        y = -80 + (250 + 40 * (i % 3) + 80) * ease_out(p)
        gone = prog(t, nada_t, nada_t + 0.35)
        if gone >= 1: continue
        coin(c, x, y + 60 * gone, 46 * (1 - gone), t * 4 + i, 1 - gone)
    if t >= nada_t:
        k = pop(t, nada_t + 0.1, 0.4) * (1 - prog(t, b + 0.1, b + 0.4))
        sh = 10 * math.sin(t * 50) * (1 - prog(t, nada_t + 0.1, nada_t + 0.6))
        c.save(); c.translate(W / 2 + sh, 300); c.rotate(-0.05); sc(c, k)
        rrect(c, -230, -70, 460, 140, 30); c.set_source_rgba(*hexc(RED)); c.fill()
        word(c, "S/ 0.00", -tw(c, "S/ 0.00", 90) / 2, 32, 90, WHITE)
        c.restore()

def big_shout(c, t, a, b, s):
    if not (a - 0.1 <= t < b + 0.3): return
    k = pop(t, a - 0.1, 0.35) * (1 - prog(t, b, b + 0.3))
    sh = 6 * math.sin(t * 45)
    for i, line in enumerate(s):
        size = 132
        c.save(); c.translate(W / 2 + sh * (1 if i else -1), 1180 + i * 150); c.rotate(-0.05); sc(c, k)
        word(c, line, -tw(c, line, size) / 2, size * 0.35, size, YEL if i else WHITE, outline=NAVY)
        c.restore()
    bulb(c, W - 170, 1060, 80 * k, 1)

def title_card(c, t, a, b):
    """Rótulo superior del taller con el logo integrado."""
    if not (a <= t < b + 0.4): return
    k = ease_out(prog(t, a, a + 0.45)) * (1 - ease_in_out(prog(t, b, b + 0.4)))
    y = 150 - 260 * (1 - k)
    w = 900; x = (W - w) / 2
    rrect(c, x, y + 10, w, 200, 40); c.set_source_rgba(0, 0, 0, 0.25); c.fill()
    rrect(c, x, y, w, 200, 40); c.set_source_rgb(1, 1, 1); c.fill()
    s = 150 / LOGO.get_width()
    c.save(); c.translate(x + 25, y + 25); c.scale(s, s); c.set_source_surface(LOGO); c.paint(); c.restore()
    rrect(c, x + 200, y + 30, tw(c, "VERANO 2027", 30) + 44, 50, 25); c.set_source_rgba(*hexc(ORANGE)); c.fill()
    word(c, "VERANO 2027", x + 222, y + 66, 30, WHITE)
    word(c, "Taller de", x + 200, y + 125, 40, NAVY, w="semi")
    word(c, "FINANZAS", x + 200, y + 180, 62, SKY)
    for i in range(3):
        coin(c, x + w - 120 + i * 18, y + 100 - i * 22, 40, t * 2 + i)

def chip_icon(c, kind, x, y, s, t, p):
    c.save(); c.translate(x, y)
    if kind == "wallet":
        rrect(c, -s, -s * 0.7, s * 2, s * 1.4, s * 0.25); c.set_source_rgba(*hexc("#6B4BD8")); c.fill()
        rrect(c, s * 0.2, -s * 0.3, s * 0.8, s * 0.6, s * 0.15); c.set_source_rgba(*hexc("#9C84FF")); c.fill()
        c.arc(s * 0.55, 0, s * 0.12, 0, 2 * math.pi); c.set_source_rgb(1, 1, 1); c.fill()
    elif kind == "pig":
        c.arc(0, 0, s * 0.9, 0, 2 * math.pi); c.set_source_rgba(*hexc(PINK)); c.fill()
        c.arc(s * 0.75, s * 0.05, s * 0.32, 0, 2 * math.pi); c.set_source_rgba(*hexc("#FF8FB0")); c.fill()
        c.rectangle(-s * 0.3, -s * 0.95, s * 0.6, s * 0.14); c.set_source_rgba(*hexc(NAVY)); c.fill()
        coin(c, 0, -s * 1.1 - 40 * (1 - ease_out(p)), s * 0.35, t * 5)
    else:   # gráfico que sube
        c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND)
        pts = [(-s, s * 0.6), (-s * 0.35, s * 0.1), (s * 0.15, s * 0.35), (s, -s * 0.7)]
        n = clamp(p) * 3
        c.move_to(*pts[0])
        for i in range(1, 4):
            f = clamp(n - (i - 1))
            if f <= 0: break
            x0, y0 = pts[i - 1]; x1, y1 = pts[i]
            c.line_to(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f)
        c.set_line_width(s * 0.22); c.set_source_rgba(*hexc(GREEN)); c.stroke()
        if p >= 1:
            c.move_to(s, -s * 0.7); c.line_to(s * 0.55, -s * 0.65); c.move_to(s, -s * 0.7); c.line_to(s * 0.95, -s * 0.25)
            c.set_line_width(s * 0.22); c.stroke()
    c.restore()

def chips(c, t, items, end):
    """Beneficios que aparecen cuando ella los nombra."""
    for i, (st, label, kind) in enumerate(items):
        if not (st <= t < end + 0.4): continue
        k = pop(t, st, 0.4) * (1 - prog(t, end, end + 0.4))
        x = 90 + i * 310; y = 1500
        c.save(); c.translate(x + 140, y + 110); sc(c, k)
        rrect(c, -140, -110 + 8, 280, 220, 36); c.set_source_rgba(0, 0, 0, 0.22); c.fill()
        rrect(c, -140, -110, 280, 220, 36); c.set_source_rgb(1, 1, 1); c.fill()
        chip_icon(c, kind, 0, -30, 46, t, prog(t, st + 0.2, st + 1.0))
        word(c, label, -tw(c, label, 38) / 2, 78, 38, NAVY)
        c.restore()

def logo_tab(c, t, a, b):
    """Pestaña con el logo: entra con rebote y sale deslizándose hacia arriba."""
    if not (a <= t < b + 0.4): return
    k = pop(t, a, 0.5); out = ease_in_out(prog(t, b, b + 0.4))
    y = -60 - 300 * out
    c.save(); c.translate(180, y + 135); sc(c, k); c.translate(-180, -(y + 135))
    rrect(c, 80, y + 8, 200, 270, 50); c.set_source_rgba(0, 0, 0, 0.2); c.fill()
    rrect(c, 80, y, 200, 270, 50); c.set_source_rgb(1, 1, 1); c.fill()
    s = 150 / LOGO.get_width()
    c.translate(105, y + 110); c.scale(s, s); c.set_source_surface(LOGO); c.paint()
    c.restore()

def cta(c, t, a):
    if t < a: return
    k = ease_out(prog(t, a, a + 0.5))
    y = 1560 + 320 * (1 - k); h = 210
    rrect(c, 70, y + 10, W - 140, h, 44); c.set_source_rgba(0, 0, 0, 0.25); c.fill()
    rrect(c, 70, y, W - 140, h, 44); c.set_source_rgba(*hexc(YEL)); c.fill()
    wa_icon(c, 160, y + h / 2, 48)
    word(c, "Escríbenos al WhatsApp", 235, y + h / 2 - 22, 36, NAVY, w="semi")
    word(c, PHONE, 235, y + h / 2 + 48, 66, NAVY)
    qr_block(c, W - 70 - h + 24, y + 24, h - 48)

def end_card(c, t, t0, frozen):
    if t < t0: return
    p = ease_in_out(prog(t, t0, t0 + 0.4))
    c.set_source_surface(frozen); c.paint()
    c.set_source_rgba(*hexc(SKY, 0.0 + 0.82 * p)); c.paint()
    k = pop(t, t0 + 0.15, 0.6)
    s = 420 / LOGO.get_width()
    c.save(); c.translate(W / 2, 640); c.rotate(-0.6 * (1 - clamp(k))); sc(c, k)
    c.arc(0, 0, 290, 0, 2 * math.pi); c.set_source_rgb(1, 1, 1); c.fill()
    c.scale(s, s); c.translate(-LOGO.get_width() / 2, -LOGO.get_height() / 2); c.set_source_surface(LOGO); c.paint()
    c.restore()
    k2 = pop(t, t0 + 0.5, 0.4)
    c.save(); c.translate(W / 2, 1040); sc(c, k2)
    rrect(c, -330, -55, 660, 110, 55); c.set_source_rgba(*hexc(RED)); c.fill()
    word(c, "¡Sabemos la fórmula!", -tw(c, "¡Sabemos la fórmula!", 54) / 2, 20, 54, WHITE)
    c.restore()
    k3 = ease_out(prog(t, t0 + 0.7, t0 + 1.0))
    word(c, f"Talleres de verano  ·  {IG}", W / 2 - tw(c, f"Talleres de verano  ·  {IG}", 40, "semi") / 2, 1200, 40, WHITE, k3, w="semi")


# ---------- render ----------
def main():
    video, srt = sys.argv[1], sys.argv[2]
    segs = read_srt(srt)
    dur_v = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video]))
    DUR = dur_v + END_CARD
    S = {i + 1: s for i, s in enumerate(segs)}
    wt1 = dict((w.lower().strip(".,"), t) for t, w in word_times(*S[1]))
    nada_t = wt1.get("nada", S[1][1] - 0.4)
    benef = []
    for n, key, label, kind in ((5, "administrar", "Administrar", "wallet"), (6, "ahorrar", "Ahorrar", "pig"), (7, "futuro", "Su futuro", "chart")):
        d = dict((w.lower().strip(".,"), t) for t, w in word_times(*S[n]))
        benef.append((d.get(key, S[n][0]), label, kind))
    T_TITLE, T_TITLE_END = S[4][0], S[7][1] + 0.3
    T_CTA = S[8][0]

    def overlay(c, t, frozen=None):
        if frozen is not None and t >= dur_v:
            end_card(c, t, dur_v, frozen)
            cta(c, t, T_CTA)
            return
        logo_tab(c, t, 0.3, T_TITLE - 0.4)
        coins_scene(c, t, S[1][0], S[1][1], nada_t)
        title_card(c, t, T_TITLE, T_TITLE_END)
        chips(c, t, benef, S[7][1] + 0.2)
        for i, (a, b, txt) in enumerate(segs, 1):
            if i == 3:
                big_shout(c, t, a, b, ["¡Quiero", "EMPRENDER!"])
            else:
                caption(c, t, a, b, txt, y=1270 if i < 8 else 1300)
        cta(c, t, T_CTA)
        if T_CTA <= t: logo_tab(c, t, T_CTA + 0.3, 99)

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
                surf.write_to_png(f"{OUT}/finanzas_{want[0]}.png"); want.pop(0)
            i += 1
        reader.kill(); return

    # audio: voz normalizada + música suave + efectos
    vwav = f"{OUT}/finanzas_voz.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", video, "-af", "highpass=f=80,loudnorm=I=-16:TP=-2:LRA=9",
                    "-ar", str(SR), "-ac", "1", vwav], check=True)
    with wave.open(vwav) as w_:
        voice = np.frombuffer(w_.readframes(w_.getnframes()), np.int16).astype(float) / 32768
    n = int(DUR * SR)
    mix = np.zeros(n + SR)
    mix[:len(voice)] += voice[:n]
    tt = np.arange(n) / SR
    mus = music_pop(DUR, transpose=2, bpm=118)
    duck = np.where(tt < dur_v, 0.10, 0.35) * np.clip((DUR - tt) / 1.2, 0, 1)
    mix[:n] += mus[:n] * duck
    fx = [(S[1][0] + 0.5 + i * 0.07, "note", i) for i in range(9)] + [(nada_t, "wrong", 0)]
    fx += [(S[3][0] - 0.1, "boom", 0), (T_TITLE, "whoosh", 0)] + [(b[0], "pop", i) for i, b in enumerate(benef)]
    fx += [(T_CTA, "whoosh", 0), (dur_v + 0.15, "fanfare", 0)]
    for tm, kind, p in fx:
        add(mix, sfx(kind, p) * 0.45, tm)
    mix = mix[:n]; mix = np.tanh(mix * 1.1) / np.tanh(1.1); mix *= 0.89 / np.abs(mix).max()
    awav = f"{OUT}/finanzas_mix.wav"
    with wave.open(awav, "wb") as w_:
        pcm = (mix * 32767).astype(np.int16)
        w_.setnchannels(2); w_.setsampwidth(2); w_.setframerate(SR); w_.writeframes(np.stack([pcm, pcm], 1).tobytes())

    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}", "-r", str(FPS),
                            "-i", "-", "-i", awav, "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
                            "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", f"{OUT}/taller_finanzas.mp4"],
                           stdin=subprocess.PIPE)
    i, last = 0, None
    while True:
        buf = reader.stdout.read(fsize)
        if len(buf) < fsize: break
        arr = bytearray(buf); last = bytes(buf)
        surf = cairo.ImageSurface.create_for_data(arr, cairo.FORMAT_ARGB32, W, H)
        overlay(cairo.Context(surf), i / FPS); surf.flush()
        enc.stdin.write(bytes(arr)); i += 1
    # cierre sobre el último cuadro desenfocado
    img = Image.frombuffer("RGBA", (W, H), last, "raw", "BGRA", 0, 1).filter(ImageFilter.GaussianBlur(18))
    b = io.BytesIO(); img.save(b, "PNG"); b.seek(0)
    frozen = cairo.ImageSurface.create_from_png(b)
    dur_v = i / FPS
    for j in range(int(END_CARD * FPS)):
        surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
        overlay(cairo.Context(surf), dur_v + j / FPS, frozen); surf.flush()
        enc.stdin.write(bytes(surf.get_data()))
    enc.stdin.close(); enc.wait()
    print("listo:", f"{OUT}/taller_finanzas.mp4")

if __name__ == "__main__":
    main()
