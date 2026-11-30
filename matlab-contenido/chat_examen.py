"""Comercial 'Chat del examen': la conversación de mamá e hija (ya escrita), el sticker de Numi llorando
suena al tocarlo, la mamá responde con una carita triste y cierra matLab: '¿Que no te pase?'."""
import io, math, os, wave
import cairo
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from render import hexc, rrect, WHITE
from kit import pop, prog, ease_out, ease_in_out, clamp, sc, music_pop, run
import kit
from audio import SR, env, lowpass, add, sfx
import taller_rm as rm
from taller_finanzas import cta, word, tw

HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 1080, 1920
DUR = 17.0
T_TAP, T_SAD, T_Q, T_BRAND = 2.6, 6.4, 8.2, 10.4
BG, OUT_B, IN_B = "#EFE7DD", "#D9FDD3", "#FFFFFF"
HEAD, TXT, META, TICK = "#F6F6F6", "#111B21", "#667781", "#53BDEB"

# ---------- recursos ----------
def emoji_surface(ch, px=160):
    f = ImageFont.truetype("/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf", 109)
    im = Image.new("RGBA", (136, 128), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((0, 0), ch, font=f, embedded_color=True)
    im = im.crop(im.getbbox()).resize((px, px), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, "PNG"); b.seek(0)
    return cairo.ImageSurface.create_from_png(b)

SAD = emoji_surface("😔")
STICKER = cairo.ImageSurface.create_from_png(os.path.join(HERE, "assets", "robots_v2", "numi_b04.png"))

def blit(c, surf, x, y, w, alpha=1.0, rot=0.0, sx=1.0, sy=1.0):
    k = w / surf.get_width()
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(k * sx, k * sy)
    c.translate(-surf.get_width() / 2, -surf.get_height() / 2)
    c.set_source_surface(surf); c.get_source().set_filter(cairo.FILTER_BEST); c.paint_with_alpha(alpha); c.restore()

def font(c, size, bold=False):
    c.select_font_face("Poppins" if not bold else "Poppins SemiBold", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size)

def txt(c, s, x, y, size, col, bold=False, align="l", alpha=1.0):
    font(c, size, bold); w = c.text_extents(s).x_advance
    c.move_to(x - (w if align == "r" else w / 2 if align == "c" else 0), y); c.text_path(s)
    c.set_source_rgba(*hexc(col, alpha)); c.fill()
    return w

def ticks(c, x, y, col=TICK):
    c.set_line_width(3.2); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_source_rgba(*hexc(col))
    for dx in (0, 9):
        c.move_to(x + dx, y - 6); c.line_to(x + dx + 6, y); c.line_to(x + dx + 18, y - 14)
    c.stroke()


# ---------- pantalla de chat ----------
def wallpaper(c):
    c.set_source_rgba(*hexc(BG)); c.paint()
    c.set_source_rgba(0.55, 0.45, 0.35, 0.07)
    font(c, 54)
    syms = "+ − × ÷ = π √ % ∑ ½".split()
    for r in range(18):
        for k in range(7):
            s = syms[(r * 3 + k * 5) % len(syms)]
            c.save(); c.translate(80 + k * 160 + (r % 2) * 70, 200 + r * 110); c.rotate(((r + k) % 5 - 2) * 0.2)
            c.select_font_face("DejaVu Sans"); c.set_font_size(48); c.move_to(0, 0); c.text_path(s); c.fill(); c.restore()

def status_bar(c):
    txt(c, "12:41", 70, 62, 34, TXT, bold=True)
    for i in range(4):
        rrect(c, W - 250 + i * 16, 58 - 8 - i * 6, 10, 8 + i * 6, 2); c.set_source_rgba(*hexc(TXT)); c.fill()
    rrect(c, W - 150, 34, 64, 30, 8); c.set_line_width(3); c.set_source_rgba(*hexc(TXT)); c.stroke()
    rrect(c, W - 145, 39, 40, 20, 4); c.fill(); rrect(c, W - 84, 43, 6, 12, 2); c.fill()

def header(c):
    c.rectangle(0, 0, W, 250); c.set_source_rgba(*hexc(HEAD)); c.fill()
    status_bar(c)
    c.set_line_width(6); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_source_rgba(*hexc(TXT))
    c.move_to(70, 140); c.line_to(48, 165); c.line_to(70, 190); c.stroke()
    c.arc(160, 165, 50, 0, 2 * math.pi); c.set_source_rgba(*hexc("#F7C7D9")); c.fill()
    txt(c, "H", 160, 182, 44, "#B0336B", bold=True, align="c")
    txt(c, "Hijita de mi corazón 💛"[:-2], 235, 158, 42, TXT, bold=True)
    txt(c, "en línea", 235, 200, 30, META)
    for i, x in enumerate((W - 240, W - 140)):
        c.set_source_rgba(*hexc(TXT)); c.set_line_width(5)
        if i == 0:
            rrect(c, x - 26, 148, 40, 34, 8); c.stroke(); c.move_to(x + 16, 160); c.line_to(x + 32, 150); c.line_to(x + 32, 182); c.line_to(x + 16, 172); c.close_path(); c.stroke()
        else:
            c.move_to(x - 16, 150); c.curve_to(x - 20, 175, x + 5, 190, x + 18, 186); c.stroke()
    for i in range(3):
        c.arc(W - 50, 145 + i * 20, 5, 0, 2 * math.pi); c.fill()
    c.rectangle(0, 250, W, 2); c.set_source_rgba(0, 0, 0, 0.08); c.fill()

def bubble(c, x, y, w, h, out, tail=True):
    col = OUT_B if out else IN_B
    rrect(c, x, y + 3, w, h, 22); c.set_source_rgba(0, 0, 0, 0.08); c.fill()
    rrect(c, x, y, w, h, 22); c.set_source_rgba(*hexc(col)); c.fill()
    if tail:
        if out: c.move_to(x + w - 24, y); c.line_to(x + w + 18, y); c.line_to(x + w, y + 26)
        else: c.move_to(x + 24, y); c.line_to(x - 18, y); c.line_to(x, y + 26)
        c.close_path(); c.fill()

def msg_out(c, y, lines, time, tail=True):
    size = 40
    font(c, size); wmax = max(c.text_extents(l).x_advance for l in lines)
    w = max(wmax, 0) + 70 + 120; h = 52 * len(lines) + 70
    x = W - 50 - w
    bubble(c, x, y, w, h, True, tail)
    for i, l in enumerate(lines):
        txt(c, l, x + 32, y + 58 + i * 52, size, TXT)
    txt(c, time, x + w - 70, y + h - 20, 26, META, align="r"); ticks(c, x + w - 58, y + h - 26)
    return y + h + 14

def date_chip(c, y, s):
    font(c, 30); w = c.text_extents(s).x_advance + 50
    rrect(c, W / 2 - w / 2, y, w, 56, 16); c.set_source_rgba(1, 1, 1, 0.92); c.fill()
    txt(c, s, W / 2, y + 38, 30, META, align="c")

def input_bar(c):
    rrect(c, 30, H - 150, W - 190, 110, 55); c.set_source_rgb(1, 1, 1); c.fill()
    txt(c, "Mensaje", 140, H - 80, 40, "#8696A0")
    c.arc(W - 90, H - 95, 56, 0, 2 * math.pi); c.set_source_rgba(*hexc("#00A884")); c.fill()
    rrect(c, W - 102, H - 128, 24, 44, 12); c.set_source_rgb(1, 1, 1); c.fill()
    c.set_line_width(5); c.set_source_rgb(1, 1, 1); c.arc(W - 90, H - 98, 22, 0.2, math.pi - 0.2); c.stroke()

STK = (300, 1060, 430)   # centro x, centro y y tamaño del sticker

def chat(c, t):
    wallpaper(c); header(c)
    date_chip(c, 300, "HOY")
    y = msg_out(c, 400, ["Hijita, ¿cómo te fue", "en el examen de mate?"], "12:38")
    y = msg_out(c, y, ["Hoy les entregaban la nota, ¿no?"], "12:38", tail=False)
    # sticker con sonido de la hija (sin burbuja, como los stickers)
    cx, cy, s = STK
    playing = prog(t, T_TAP + 0.15, T_TAP + 3.0)
    wob = 0.06 * math.sin(t * 22) * (0 < playing < 1)
    squash = 1 + 0.05 * math.sin(t * 15) * (0 < playing < 1)
    blit(c, STICKER, cx, cy, s * 0.82, rot=wob, sx=1 / squash, sy=squash)
    if 0 < playing < 1:   # lágrimas
        for i in range(4):
            p = (t * 1.6 + i * 0.25) % 1
            for side in (-1, 1):
                tx, ty = cx + side * 70, cy - 60 + 230 * p
                c.move_to(tx, ty - 18); c.curve_to(tx + 12, ty, tx + 12, ty + 12, tx, ty + 14)
                c.curve_to(tx - 12, ty + 12, tx - 12, ty, tx, ty - 18)
                c.set_source_rgba(0.35, 0.7, 1, 0.85 * (1 - p)); c.fill()
    # insignia de 'sticker con sonido'
    bx, by = cx + s * 0.36, cy + s * 0.42
    c.arc(bx, by, 34, 0, 2 * math.pi); c.set_source_rgba(0, 0, 0, 0.55); c.fill()
    c.move_to(bx - 14, by - 8); c.line_to(bx - 4, by - 8); c.line_to(bx + 8, by - 18); c.line_to(bx + 8, by + 18)
    c.line_to(bx - 4, by + 8); c.line_to(bx - 14, by + 8); c.close_path(); c.set_source_rgb(1, 1, 1); c.fill()
    if 0 < playing < 1:
        for r in (1, 2):
            a = 0.5 + 0.5 * math.sin(t * 10 - r)
            c.arc(bx + 6, by, 10 + r * 9, -0.7, 0.7); c.set_line_width(3); c.set_source_rgba(1, 1, 1, a); c.stroke()
    txt(c, "12:40", cx + s * 0.05, cy + s * 0.56, 26, META, align="c")
    # respuesta de mamá: solo la carita triste (emoji grande, sin burbuja)
    if t >= T_SAD:
        k = pop(t, T_SAD, 0.45)
        ex, ey = W - 190, 1450
        c.save(); c.translate(ex, ey); sc(c, k); blit(c, SAD, 0, 0, 210); c.restore()
        if k > 0.9:
            txt(c, "12:41", ex + 40, ey + 145, 26, META, align="r"); ticks(c, ex + 52, ey + 139)
    input_bar(c)
    # toque del dedo sobre el sticker
    tp = prog(t, T_TAP - 0.25, T_TAP + 0.45)
    if 0 < tp < 1:
        r = 40 + 90 * ease_out(tp)
        c.arc(cx, cy, r, 0, 2 * math.pi); c.set_source_rgba(1, 1, 1, 0.45 * (1 - tp)); c.fill()
        c.arc(cx, cy, 38, 0, 2 * math.pi); c.set_source_rgba(0.2, 0.2, 0.2, 0.25 * (1 - tp)); c.fill()


# ---------- cierre de marca ----------
def draw(c, t):
    # cámara: leve acercamiento al sticker y luego a la carita triste
    z = 1 + 0.06 * ease_in_out(prog(t, 0, T_TAP)) + 0.08 * ease_in_out(prog(t, T_SAD - 0.3, T_Q))
    fx = STK[0] + (W - 190 - STK[0]) * ease_in_out(prog(t, T_SAD - 0.3, T_Q - 0.3))
    fy = STK[1] + (1450 - STK[1]) * ease_in_out(prog(t, T_SAD - 0.3, T_Q - 0.3))
    if t < T_Q + 0.6:
        c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-(W / 2 + (fx - W / 2) * (z - 1) / z * 4),
                                                                    -(H / 2 + (fy - H / 2) * (z - 1) / z * 4))
        chat(c, t); c.restore()
    if t >= T_Q:
        d = ease_in_out(prog(t, T_Q, T_Q + 0.5))
        c.rectangle(0, 0, W, H); c.set_source_rgba(*hexc(rm.PURPLE2, 0.94 * d)); c.paint()
        # '¿Que no te pase?' con el estilo de título que les gusta
        out = ease_in_out(prog(t, T_BRAND + 1.8, T_BRAND + 2.2))
        for i, (s_, size, col) in enumerate((("¿Que no", 150, WHITE), ("te pase?", 170, "#FDE40C"))):
            k = pop(t, T_Q + 0.3 + i * 0.25, 0.5) * (1 - out)
            if k <= 0.001: continue
            yy = 760 + i * 190 - 360 * ease_in_out(prog(t, T_BRAND - 0.2, T_BRAND + 0.4))
            c.save(); c.translate(W / 2, yy); c.rotate(-0.04 + 0.02 * math.sin(t * 5 + i)); sc(c, k)
            rm.word3d_red(c, s_, -rm.twf(c, s_, size) / 2, size * 0.35, size, col)
            c.restore()
        rm.logo_build(c, t, T_BRAND + 0.2, DUR + 5, cx=W / 2, cy=1000, size=360)
        for i, (s_, size, col, st) in enumerate((("Clases 1 a 1 de matemática", 52, WHITE, 1.1),
                                                 ("antes del próximo examen", 46, "#FFD45C", 1.4))):
            k = ease_out(prog(t, T_BRAND + st, T_BRAND + st + 0.4))
            word(c, s_, W / 2 - tw(c, s_, size) / 2, 1340 + i * 70 + 20 * (1 - k), size, col, alpha=k)
        cta(c, t, T_BRAND + 1.8)

# ---------- sonido ----------
def sad_trombone():
    """'Wah wah wah waaah': cuatro notas descendentes de metal con sordina; la última con vibrato."""
    notes = [(196.0, 0.42), (185.0, 0.42), (174.6, 0.42), (164.8, 1.5)]
    out = np.zeros(int(3.2 * SR)); t0 = 0.0
    for i, (f, d) in enumerate(notes):
        n = int(d * SR); tt = np.arange(n) / SR
        vib = 1 + (0.025 * np.sin(2 * np.pi * 6 * tt) * np.clip(tt / 0.3, 0, 1) if i == 3 else 0)
        ph = 2 * np.pi * np.cumsum(f * vib) / SR
        wah = 0.5 + 0.5 * np.clip(np.sin(np.pi * tt / d), 0, 1)        # sordina que abre y cierra
        s = sum(np.sin(k * ph) * (wah ** (k * 0.35)) / k ** 0.8 for k in range(1, 14))
        s = lowpass(s, 2600) * env(n, 0.03, d, 1.2 if i == 3 else 2.0)
        add(out, s * 0.22, t0); t0 += d - 0.04
    return out

def tink():
    out = np.zeros(int(0.4 * SR))
    for f, d in ((1568, 0), (2093, 0.07)):
        n = int(0.16 * SR); tt = np.arange(n) / SR
        add(out, np.sin(2 * np.pi * f * tt) * env(n, 0.002, 0.16, 6) * 0.25, d)
    return out

def build_audio(path, dur, *_):
    n = int(dur * SR); mix = np.zeros(n + 4 * SR); tt = np.arange(n) / SR
    add(mix, sfx("pop", 0) * 0.5, T_TAP)
    add(mix, sad_trombone(), T_TAP + 0.15)
    add(mix, tink(), T_SAD)
    add(mix, sfx("whoosh", 0) * 0.6, T_Q); add(mix, sfx("boom", 0) * 0.6, T_Q + 0.3)
    add(mix, sfx("whoosh", 0) * 0.5, T_BRAND); add(mix, sfx("success", 1) * 0.5, T_BRAND + 0.4)
    mus = music_pop(dur, transpose=0, bpm=120)
    mlev = np.clip((tt - T_Q) / 0.3, 0, 1) * 0.42 * np.clip((dur - tt) / 1.2, 0, 1)
    mix[:n] += mus[:n] * mlev
    mix = mix[:n]; mix = np.tanh(mix * 1.2) / np.tanh(1.2); mix *= 0.89 / np.abs(mix).max()
    pcm = (mix * 32767).astype(np.int16)
    with wave.open(path, "wb") as w_:
        w_.setnchannels(2); w_.setsampwidth(2); w_.setframerate(SR); w_.writeframes(np.stack([pcm, pcm], 1).tobytes())

if __name__ == "__main__":
    kit.build_audio = build_audio
    kit.logo = lambda *a, **k: None          # sin pestaña de logo encima del chat
    kit.draw_symbols = lambda *a, **k: None
    kit.make_background = lambda: cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    kit.run("chat_examen", DUR, draw, [])
