# Local trailer 2 assembly from the review renders. Run via render.sh.
import math
import subprocess as sp
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

root = Path(__file__).resolve().parents[3]
F = 30


def time(b):
    return b * 60 / 174


def frame(b):
    return round(time(b) * F)


def source(id):
    names = {"i": "game-intro", "b": "bensas-day", "n": "nightfall", "u": "under-the-refinery"}
    return (
        root / "public/films" / (names[id] + ".mp4")
        if id in names
        else root / "cinematics/trailer2-scenes/out" / (id + ".mp4")
    )


# End beat, film, first and last source seconds, optional credit
cuts = [
    (6, "vagen", 0, 2.2),
    (14, "vagen", 2.2, 5.23),
    (24, "vagen", 5.23, 12),
    (40, "kartan", 0.2, 7.6),
    (46, "borga", 2, 4.7),
    (52, "pressen", 1.6, 5.1),
    (56, "pressen", 5.1, 6),
    (60, "u", 25.7, 27.7),
    (64, "u", 28.55, 30.18),
    (76, "n", 21.6, 26.5),
    (80, "n", 54.9, 56.5),
    (92, "b", 19.65, 23.39, "Bensa"),
    (96, "b", 72.12, 74.68),
    (104, "i", 66.63, 69.2),
    (116, "i", 69.24, 72.7, "Familjen"),
    (126, "garaget", 0.15, 7.48),
    (128, "wheelie", 0.2, 0.9),
    (138, "wheelie", 0.9, 4.95),
    (146, "avant", 0.7, 4.95),
    (150, "u", 32.65, 34.45),
    (154, "u", 34.6, 36.16),
    (166, "parkour", 0.85, 7.45),
    (180, "karnan", 0.1, 6.93),
    (184, "u", 72.75, 74.95),
    (188, "i", 83.48, 85.6),
    (200, "flykten", 0.2, 7.4),
    (204, "i", 88.08, 89.86),
    (216, "i", 89.92, 93.15, "Ville"),
    (220, "i", 93.25, 94.98),
    (224, "i", 74.57, 75.9),
    (228, "i", 76, 77.76),
    (236, "i", 77.83, 81),
    (244, "i", 81.05, 83.37),
    (256, "i", 100.17, 104.33),
    (258, "black", 0, 0),
    (270, "buggar", 0, 4.45),
    (272, "black", 0, 0),
]
size = (1280, 720)


def font(kind, s):
    p = root / "node_modules/@fontsource" / kind / "files"
    return ImageFont.truetype(
        str(next(p.glob("*-latin-" + ("400" if kind == "alfa-slab-one" else "700") + "-normal.woff2"))), s
    )


def card(name):
    role, color = {
        "Bensa": ("Nattchef", "#ffae79"),
        "Familjen": ("Finansiering", "#86ebcd"),
        "Ville": ("Persontransport", "#84ccff"),
    }[name]
    mask = Image.new("L", size)
    d = ImageDraw.Draw(mask)
    x = 363 if name != "Familjen" else 887
    if name == "Bensa":
        d.ellipse((111, 177, 615, 604), 255)
        d.polygon([(125, 365), (116, 86), (320, 211), (426, 211), (612, 86), (602, 365)], 255)
        for s in [-1, 1]:
            for i in range(-1, 2):
                d.line((x + s * 195, 433 + i * 26, x + s * 326, 438 + i * 59), 255, 7)
    elif name == "Familjen":
        d.rounded_rectangle((571, 187, 1203, 533), 15, 255)
        d.rounded_rectangle((584, 200, 1190, 520), 12, outline=0, width=5)
        for a, b in [(638, 243), (1136, 471)]:
            d.text((a, b), "103", font=font("alfa-slab-one", 33), anchor="mm", fill=0)
        mask = mask.rotate(10, center=(x, 360), resample=Image.Resampling.BICUBIC)
    else:
        d.ellipse((96, 93, 630, 627), 255)
        for i in range(41):
            t = math.radians(140 + i * 6.5)

            def pt(r, t=t):
                return x + math.cos(t) * r, 360 + math.sin(t) * r

            d.line((pt(222 if i % 5 == 0 else 240), pt(258)), 0, 7 if i % 5 == 0 else 3)
        d.text((363, 552), "km/h", font=font("alfa-slab-one", 34), anchor="mm", fill=0)
    mask = mask.filter(ImageFilter.GaussianBlur(1))
    edge = ImageChops.subtract(mask.filter(ImageFilter.MaxFilter(5)), mask)
    bg = Image.new("RGB", size, "#151525")
    d = ImageDraw.Draw(bg)
    for i in range(-720, 2000, 44):
        for j in [-1, 1]:
            d.line((i, 0, i + j * 540, 720), fill="#1d1d30", width=2)
    bg.paste(color, (0, 0, *size), edge.filter(ImageFilter.GaussianBlur(9)).point(lambda i: min(255, i * 3)))
    bg.paste(color, (0, 0, *size), edge)
    tx = 925 if x < 600 else 286
    for title, sz, y, kind, c in [
        (role, 68, 295, "caveat", color),
        (name, 108, 395, "alfa-slab-one", "#fff8ee"),
    ]:
        label = Image.new("L", (800, 200))
        ImageDraw.Draw(label).text((400, 100), title, font=font(kind, sz), anchor="mm", fill=255)
        if title == role:
            label = label.rotate(4, resample=Image.Resampling.BICUBIC)
        else:
            label = label.resize((610, 200), Image.Resampling.LANCZOS)
        matte = Image.new("L", size)
        matte.paste(label, (tx - label.width // 2, y - 100))
        bg.paste(c, (0, 0, *size), matte.filter(ImageFilter.GaussianBlur(13)).point(lambda i: i * 0.45))
        bg.paste(c, (0, 0, *size), matte)
        if title == role:
            first = bg.copy()
    return first, bg, mask, x


def wipe(im, k, params):
    first, bg, mask, x = params
    amt = min(1, max(0, (k - 34) / 6))
    c = Image.blend(first, bg, amt) if amt < 1 else bg.copy()
    # Keep the action moving while the picture closes into the stencil.
    u = min(1, max(0, (k - 17) / 15))
    if u <= 0:
        return im
    pos = round(640 + (x - 640) * u)
    w = round(1280 - (360 if x > 600 else 412) * u)
    pic = im.resize((w, round(w * 9 / 16)), Image.Resampling.BILINEAR)
    layer = Image.new("RGB", size)
    layer.paste(pic, (pos - w // 2, 360 - pic.height // 2))
    c.paste(layer, mask=mask)
    if u < 1:
        m = Image.new("L", size)
        p = round(u * 1580) - 300
        ImageDraw.Draw(m).polygon([(0, 0), (p + 300, 0), (p, 720), (0, 720)], 255)
        if x > 600:
            m = m.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        c = Image.composite(c, im, m)
        d = ImageDraw.Draw(c)
        for a in range(-6, 7):
            z = p + a
            d.line(
                (z + 300, 0, z, 720) if x < 600 else (980 - z, 0, 1280 - z, 720),
                fill=(255 - abs(a) * 21, 250 - abs(a) * 18, 250),
                width=2,
            )
    return c


def ff(*args):
    return ["ffmpeg", "-nostdin", "-v", "error", "-threads", "3", "-filter_threads", "2", *map(str, args)]


def render():
    out = sp.Popen(
        ff(
            "-f",
            "rawvideo",
            "-pix_fmt",
            "yuv420p",
            "-s",
            "1280x720",
            "-r",
            30,
            "-i",
            "-",
            "-c:v",
            "libx264",
            "-preset",
            "veryfast",
            "-crf",
            16,
            "-threads",
            7,
            "-y",
            "picture.mp4",
        ),
        stdin=sp.PIPE,
    )
    start = 0
    for end, id, a, b, *credit in cuts:
        n = frame(end) - frame(start)
        print(start, id, n, flush=True)
        if id == "black":
            out.stdin.write((bytes([16]) * 921600 + bytes([128]) * 460800) * n)
            start = end
            continue
        lo, hi = round(a * 30), round(b * 30)
        pix = "rgb24" if credit else "yuv420p"
        # Raw frames must have the same dimensions even with production copies installed.
        read = sp.Popen(
            ff(
                "-ss",
                lo / 30,
                "-i",
                source(id),
                "-an",
                "-frames:v",
                n,
                "-vf",
                f"trim=end_frame={hi - lo},scale=1280:720,settb=1/90000,setpts=N*3000*{n}/{hi - lo},fps=30:round=near,tpad=stop_mode=clone:stop_duration=0.1",
                "-pix_fmt",
                pix,
                "-f",
                "rawvideo",
                "-",
            ),
            stdout=sp.PIPE,
        )
        if credit:
            params = card(*credit)
            conv = sp.Popen(
                ff(
                    "-f",
                    "rawvideo",
                    "-pix_fmt",
                    "rgb24",
                    "-s",
                    "1280x720",
                    "-r",
                    30,
                    "-i",
                    "-",
                    "-pix_fmt",
                    "yuv420p",
                    "-f",
                    "rawvideo",
                    "-",
                ),
                stdin=sp.PIPE,
                stdout=out.stdin,
            )
        for j in range(n):
            data = read.stdout.read(2764800 if credit else 1382400)
            if len(data) != (2764800 if credit else 1382400):
                raise RuntimeError(f"Short frame from {source(id)} at frame {j}")
            if credit:
                im = wipe(Image.frombytes("RGB", size, data), j, params)
                if j in [16, 27, 63, 94]:
                    im.resize((480, 270)).save(str(credit[0]) + str(j) + ".jpg", quality=93)
                conv.stdin.write(im.tobytes())
            else:
                out.stdin.write(data)
        if read.wait():
            raise RuntimeError("FFmpeg failed during read")
        if credit:
            conv.stdin.close()
            if conv.wait():
                raise RuntimeError("FFmpeg failed during conv")
        start = end
    out.stdin.close()
    if out.wait():
        raise RuntimeError("FFmpeg failed during out")


if __name__ == "__main__":
    render()
