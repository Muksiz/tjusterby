# The new material in cut.py, numbered alike on the contact sheet and in the optional subtitle track.
import subprocess as sp
from pathlib import Path

from cut import F, ff, font, frame, timeline
from PIL import Image, ImageDraw


def stamp(beat):
    minutes, ms = divmod(round(frame(beat) * 1000 / F), 60000)
    return f"00:{minutes:02}:{ms // 1000:02},{ms % 1000:03}"


def review():
    picks = [(start, shot) for start, shot in timeline if shot.pick]
    width, height = 432, 243
    sheet = Image.new("RGB", (1392, 132 + 306 * ((len(picks) + 2) // 3)), "#141421")
    draw = ImageDraw.Draw(sheet)
    title = font("alfa-slab-one", 40)
    label = font("rubik", 24)
    small = font("rubik", 19)
    draw.text((24, 31), "Tjusterby Tycoon", "#fff8ee", font=title)
    draw.text((1366, 55), "TRAILER 2    /    SLAM     +     NYA SCENER", "#86ebcd", font=label, anchor="rm")
    captions = []
    for i, (start, shot) in enumerate(picks):
        number = f"{i + 1:02}"
        captions.append(f"{i + 1}\n{stamp(start)} --> {stamp(shot.end)}\n{number}   {shot.pick}\n\n")
        # Sample the moment of action, before the wheel lands or the worm fills the frame.
        moment = {
            "balar": 0.86, "signalen": 0.86, "fartkamera": 0.86, "forradet": 0.86,
            "brytning": 0.44, "vittnet": 0.85, "smallen": 0.43,
            "masken": 0.35 if shot.first == 3 else 0.59,
        }.get(shot.film, 0.59)
        at = frame(start + (shot.end - start) * moment)
        pixels = sp.check_output(
            ff(
                "-ss",
                at / F,
                "-i",
                "picture.mp4",
                "-frames:v",
                1,
                "-vf",
                f"scale={width}:{height}",
                "-pix_fmt",
                "rgb24",
                "-f",
                "rawvideo",
                "-",
            )
        )
        x, y = 24 + i % 3 * 456, 108 + i // 3 * 306
        sheet.paste(Image.frombytes("RGB", (width, height), pixels), (x, y))
        y += height + 23
        draw.text((x, y), number, "#86ebcd", font=label, anchor="lm")
        draw.text((x + 48, y), shot.pick, "#fff8ee", font=label, anchor="lm")
        draw.text((x + width, y), stamp(start)[3:10].replace(",", "."), "#bcbcd2", font=small, anchor="rm")
    Path("picks.srt").write_text("".join(captions), encoding="utf-8")
    sheet.save("../trailer2-slam.jpg", quality=94)


if __name__ == "__main__":
    review()
