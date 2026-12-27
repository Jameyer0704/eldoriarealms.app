#!/usr/bin/env python3
"""Build Kael Thornmantle 64x96 sheets from chroma-green painterly refs.

Matches the Lyra world contract: 64x96 frames, feet at y=93, ~90px figure height,
4 directions (down, left, right, up). Right-facing rows are mirrored from left.
"""

from __future__ import annotations

import json
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[2]
RAW = Path(__file__).resolve().parent / "raw" / "kael-thornmantle"
OUT = ROOT / "public" / "game" / "sprites" / "characters" / "kael-thornmantle"
PREVIEW = Path("/tmp/eldoria-char-preview")

W, H = 64, 96
FEET_Y = 93
TARGET_H = 90
MAX_W = 62
DIRECTIONS = ["down", "left", "right", "up"]
ANIMS = {"idle": 4, "walk": 8, "attack": 4, "hurt": 2, "death": 4}


def chroma_key(im: Image.Image) -> Image.Image:
    arr = np.asarray(im.convert("RGBA")).astype(np.int16)
    r, g, b, a = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2], arr[:, :, 3]
    green = ((g > 80) & (g > r + 22) & (g > b + 22)) | (
        (g > r + 8) & (g > b + 8) & (r < 70) & (b < 70) & (g > 24)
    )
    fringe = (~green) & (g > r + 10) & (g > b + 10) & (g > 70)
    arr[:, :, 3] = np.where(green, 0, a)
    # Despill remaining green fringe toward the stronger of r/b.
    max_rb = np.maximum(r, b)
    arr[:, :, 1] = np.where(fringe, np.minimum(g, max_rb + 8), g)
    arr[:, :, 3] = np.where(fringe & (g > max_rb + 28), np.maximum(0, a - 90), arr[:, :, 3])
    return Image.fromarray(arr.astype(np.uint8), "RGBA")


def components(mask: np.ndarray, min_area: int) -> list[tuple[int, int, int, int]]:
    h, w = mask.shape
    seen = np.zeros_like(mask, dtype=bool)
    boxes: list[tuple[int, int, int, int, int]] = []
    for y in range(h):
        for x in range(w):
            if not mask[y, x] or seen[y, x]:
                continue
            q = deque([(x, y)])
            seen[y, x] = True
            minx = maxx = x
            miny = maxy = y
            area = 0
            while q:
                cx, cy = q.popleft()
                area += 1
                minx, maxx = min(minx, cx), max(maxx, cx)
                miny, maxy = min(miny, cy), max(maxy, cy)
                for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                    if 0 <= nx < w and 0 <= ny < h and mask[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        q.append((nx, ny))
            if area >= min_area:
                boxes.append((minx, miny, maxx + 1, maxy + 1, area))
    boxes.sort(key=lambda b: b[0])
    return [(a, b, c, d) for a, b, c, d, _ in boxes]


# Manual column cuts for strips whose weapons or collapsed poses bridge the gap.
MANUAL_CUTS = {
    "attack-left.jpg": [0, 300, 545, 990, 1280],
    "death-left.jpg": [0, 322, 610, 980, 1280],
}


def split_cuts(keyed: Image.Image, cuts: list[int]) -> list[Image.Image]:
    return [keyed.crop((cuts[i], 0, cuts[i + 1], keyed.height)) for i in range(len(cuts) - 1)]


def split_figures(path: Path, expected: int) -> list[Image.Image]:
    keyed = chroma_key(Image.open(path))
    if path.name in MANUAL_CUTS:
        figures = split_cuts(keyed, MANUAL_CUTS[path.name])
        if len(figures) != expected:
            raise SystemExit(f"{path.name}: manual cuts produced {len(figures)} figures")
        return figures
    alpha = np.asarray(keyed)[:, :, 3] > 24
    boxes = components(alpha, min_area=800)
    if len(boxes) != expected:
        raise SystemExit(f"{path.name}: expected {expected} figures, found {len(boxes)}")
    figures = []
    for box in boxes:
        pad = 4
        x0 = max(0, box[0] - pad)
        y0 = max(0, box[1] - pad)
        x1 = min(keyed.width, box[2] + pad)
        y1 = min(keyed.height, box[3] + pad)
        figures.append(keyed.crop((x0, y0, x1, y1)))
    return figures


def content_bbox(im: Image.Image) -> tuple[int, int, int, int]:
    alpha = np.asarray(im)[:, :, 3]
    ys, xs = np.where(alpha > 20)
    if len(xs) == 0:
        raise SystemExit("empty figure after chroma key")
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def fit_frame(figure: Image.Image, bob: int = 0) -> Image.Image:
    cropped = figure.crop(content_bbox(figure))
    cw, ch = cropped.size
    scale = min(TARGET_H / ch, MAX_W / cw)
    nw = max(1, int(round(cw * scale)))
    nh = max(1, int(round(ch * scale)))
    scaled = cropped.resize((nw, nh), Image.Resampling.LANCZOS)
    frame = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    x = (W - nw) // 2
    y = FEET_Y - nh + 1 + bob
    y = max(1, min(H - nh, y))
    frame.paste(scaled, (x, y), scaled)
    return frame


def mirror(frame: Image.Image) -> Image.Image:
    return ImageOps.mirror(frame)


def opposite_stride(frame: Image.Image) -> Image.Image:
    """Mirror the lower body about the torso axis to invent the opposite contact pose."""
    waist = 58
    out = frame.copy()
    lower = frame.crop((0, waist, W, H)).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    out.paste(Image.new("RGBA", (W, H - waist), (0, 0, 0, 0)), (0, waist))
    out.paste(lower, (0, waist), lower)
    return out


def expand_walk(keys: list[Image.Image]) -> list[Image.Image]:
    if len(keys) != 4:
        raise SystemExit(f"walk keys must be 4, got {len(keys)}")
    # Hold each contact/passing pose for two frames so the 8-frame contract stays readable.
    return [keys[0], keys[0], keys[1], keys[1], keys[2], keys[2], keys[3], keys[3]]


def idle_cycle(pose: Image.Image) -> list[Image.Image]:
    return [pose, fit_shift(pose, -1), fit_shift(pose, -1), pose]


def fit_shift(frame: Image.Image, dy: int) -> Image.Image:
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    out.paste(frame, (0, dy), frame)
    return out


def stitch(rows: list[list[Image.Image]]) -> Image.Image:
    cols = len(rows[0])
    sheet = Image.new("RGBA", (cols * W, len(rows) * H), (0, 0, 0, 0))
    for r, row in enumerate(rows):
        for c, frame in enumerate(row):
            sheet.paste(frame, (c * W, r * H), frame)
    return sheet


def frame_delta(a: Image.Image, b: Image.Image) -> float:
    aa = np.asarray(a).astype(np.int16)
    bb = np.asarray(b).astype(np.int16)
    return float(np.abs(aa - bb).mean())


def walk_keys_cycle(figures: list[Image.Image]) -> list[Image.Image]:
    """Contact, passing, then the opposite stride so a near-duplicate strip still walks."""
    fitted = [fit_frame(fig) for fig in figures]
    contact = fitted[0]
    passing = max(fitted[1:], key=lambda frame: frame_delta(contact, frame))
    return [contact, passing, opposite_stride(contact), opposite_stride(passing)]


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    PREVIEW.mkdir(parents=True, exist_ok=True)

    turnaround = [fit_frame(fig) for fig in split_figures(RAW / "turnaround.jpg", 4)]
    # Turnaround front faces the camera. The separate idle-down ref is a three-quarter pose.
    idle_poses = {
        "down": turnaround[0],
        "left": turnaround[1],
        "right": turnaround[3],
        "up": turnaround[2],
    }

    walk_left = walk_keys_cycle(split_figures(RAW / "walk-left.jpg", 4))
    walk_down = walk_keys_cycle(split_figures(RAW / "walk-down.jpg", 4))
    walk_up = walk_keys_cycle(split_figures(RAW / "walk-up.jpg", 4))
    walk_keys = {
        "down": walk_down,
        "left": walk_left,
        "right": [mirror(frame) for frame in walk_left],
        "up": walk_up,
    }

    attack = {
        "down": [fit_frame(fig) for fig in split_figures(RAW / "attack-down.jpg", 4)],
        "left": [fit_frame(fig) for fig in split_figures(RAW / "attack-left.jpg", 4)],
        "up": [fit_frame(fig) for fig in split_figures(RAW / "attack-up.jpg", 4)],
    }
    attack["right"] = [mirror(frame) for frame in attack["left"]]
    # Last up-attack ref turns toward camera; recover to the back idle instead.
    attack["up"][3] = idle_poses["up"]

    hurt = {
        "down": [fit_frame(fig) for fig in split_figures(RAW / "hurt-down.jpg", 2)],
        "left": [fit_frame(fig) for fig in split_figures(RAW / "hurt-left.jpg", 2)],
        "up": [fit_frame(split_figures(RAW / "death-up.jpg", 4)[0]), idle_poses["up"]],
    }
    hurt["right"] = [mirror(frame) for frame in hurt["left"]]

    death = {
        "down": [fit_frame(fig) for fig in split_figures(RAW / "death-down.jpg", 4)],
        "left": [fit_frame(fig) for fig in split_figures(RAW / "death-left.jpg", 4)],
        "up": [fit_frame(fig) for fig in split_figures(RAW / "death-up.jpg", 4)],
    }
    death["right"] = [mirror(frame) for frame in death["left"]]

    sheets = {
        "idle": [[idle_cycle(idle_poses[d])[i] for i in range(4)] for d in DIRECTIONS],
        "walk": [expand_walk(walk_keys[d]) for d in DIRECTIONS],
        "attack": [attack[d] for d in DIRECTIONS],
        "hurt": [hurt[d] for d in DIRECTIONS],
        "death": [death[d] for d in DIRECTIONS],
    }

    atlas = {
        "id": "kael-thornmantle",
        "frameWidth": W,
        "frameHeight": H,
        "origin": {"x": 0.5, "y": 1.0},
        "scale": 0.5,
        "feetY": FEET_Y,
        "directions": DIRECTIONS,
        "sheets": {},
    }
    for anim, rows in sheets.items():
        stitch(rows).save(OUT / f"{anim}.png")
        frames = []
        for row, direction in enumerate(DIRECTIONS):
            for col in range(ANIMS[anim]):
                frames.append(
                    {
                        "name": f"{anim}-{direction}-{col}",
                        "x": col * W,
                        "y": row * H,
                        "w": W,
                        "h": H,
                        "direction": direction,
                        "index": col,
                    }
                )
        atlas["sheets"][anim] = {
            "file": f"{anim}.png",
            "cols": ANIMS[anim],
            "rows": 4,
            "frameW": W,
            "frameH": H,
            "framesPerDirection": ANIMS[anim],
            "frames": frames,
        }
    (OUT / "atlas.json").write_text(json.dumps(atlas, indent=2) + "\n", encoding="utf8")

    # Inspection previews at 4x nearest, matching in-game readability checks.
    idle_poses["down"].resize((W * 4, H * 4), Image.Resampling.NEAREST).save(PREVIEW / "kael-slice-idle-down-x4.png")
    walk_left[0].resize((W * 4, H * 4), Image.Resampling.NEAREST).save(PREVIEW / "kael-slice-walk-left-x4.png")
    idle_poses["up"].resize((W * 4, H * 4), Image.Resampling.NEAREST).save(PREVIEW / "kael-slice-idle-up-x4.png")
    print(f"wrote {OUT}")


if __name__ == "__main__":
    main()
