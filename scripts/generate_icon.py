#!/usr/bin/env python3
"""
BookInShorts icon — open book with a constellation of stars rising from its pages.
"""

from PIL import Image, ImageDraw, ImageFilter
import math, os, random

SIZE    = 1024
OUT_DIR = os.path.join(os.path.dirname(__file__), '..', 'assets')

# Brand palette
BG_TOP    = (0,  38,  58)   # very deep navy
BG_MID    = (0,  62,  90)
BG_BOT    = (0,  90, 125)
PAGE_COL  = (225, 242, 252)  # cool white page
PAGE_SHAD = (195, 222, 240)  # page shadow
SPINE_COL = (255, 255, 255)
STAR_BIG  = (200, 230, 255)  # bright white-blue star
STAR_MED  = (135, 200, 240)  # #87c8f0
STAR_GLOW = (100, 180, 230)
LINE_COL  = (120, 175, 210)

def lerp(a, b, t):
    return a + (b - a) * t

def lerp_color(c1, c2, t):
    return tuple(int(lerp(c1[i], c2[i], t)) for i in range(3))

# ── Background ────────────────────────────────────────────────
def make_bg(size):
    img = Image.new('RGBA', (size, size))
    px  = img.load()
    cx, cy = size / 2, size / 2
    for y in range(size):
        for x in range(size):
            t   = y / size
            col = lerp_color(lerp_color(BG_TOP, BG_MID, t * 1.4),
                             BG_BOT, max(0, t - 0.4) * 1.8)
            # radial vignette — darker at edges
            d = math.hypot(x - cx, y - cy) / (size * 0.65)
            d = min(d, 1.0)
            col = lerp_color(col, BG_TOP, d * 0.5)
            px[x, y] = (*col, 255)
    return img

# ── Helpers ───────────────────────────────────────────────────
def star_polygon(cx, cy, r_out, r_in, points=4):
    pts = []
    for i in range(points * 2):
        angle = math.radians(i * 180 / points - 90)
        r = r_out if i % 2 == 0 else r_in
        pts.append((cx + r * math.cos(angle), cy + r * math.sin(angle)))
    return pts

def draw_star(draw, cx, cy, r, color, alpha=255):
    pts = star_polygon(cx, cy, r, r * 0.38, 4)
    c   = (*color[:3], alpha)
    draw.polygon(pts, fill=c)

def draw_glow(layer, cx, cy, r, color, intensity=80):
    """Soft radial glow around a star using a blurred ellipse on a separate layer."""
    glow = Image.new('RGBA', layer.size, (0, 0, 0, 0))
    gd   = ImageDraw.Draw(glow)
    gr   = r * 2.8
    gd.ellipse([cx - gr, cy - gr, cx + gr, cy + gr], fill=(*color[:3], intensity))
    glow = glow.filter(ImageFilter.GaussianBlur(r * 1.8))
    layer.alpha_composite(glow)

def draw_dot(draw, cx, cy, r, color, alpha=200):
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(*color[:3], alpha))

def rounded_mask(size, radius):
    m = Image.new('L', (size, size), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size-1, size-1], radius=radius, fill=255)
    return m

# ── Book ──────────────────────────────────────────────────────
def draw_book(layer, cx, cy, bw, bh):
    d   = ImageDraw.Draw(layer)
    hw  = bw // 2
    hh  = bh // 2

    # Drop shadow
    shadow = Image.new('RGBA', layer.size, (0, 0, 0, 0))
    sd     = ImageDraw.Draw(shadow)
    sd.polygon([(cx - hw + 10, cy - hh + 50),
                (cx + hw - 10, cy - hh + 50),
                (cx + hw - 10, cy + hh + 20),
                (cx - hw + 10, cy + hh + 20)], fill=(0, 20, 40, 90))
    shadow = shadow.filter(ImageFilter.GaussianBlur(28))
    layer.alpha_composite(shadow)

    # Left page
    lpts = [(cx - hw,     cy - hh + 28),
            (cx - 7,      cy - hh),
            (cx - 7,      cy + hh),
            (cx - hw,     cy + hh - 22)]
    d.polygon(lpts, fill=(*PAGE_COL, 255))
    # inner shadow strip
    d.polygon([(cx - hw + 6,  cy - hh + 34),
               (cx - 13,      cy - hh + 6),
               (cx - 13,      cy + hh - 6),
               (cx - hw + 6,  cy + hh - 28)], fill=(*PAGE_SHAD, 255))

    # Right page
    rpts = [(cx + 7,      cy - hh),
            (cx + hw,     cy - hh + 28),
            (cx + hw,     cy + hh - 22),
            (cx + 7,      cy + hh)]
    d.polygon(rpts, fill=(*PAGE_COL, 255))
    d.polygon([(cx + 13,      cy - hh + 6),
               (cx + hw - 6,  cy - hh + 34),
               (cx + hw - 6,  cy + hh - 28),
               (cx + 13,      cy + hh - 6)], fill=(*PAGE_SHAD, 255))

    # Spine
    d.rounded_rectangle([cx - 9, cy - hh, cx + 9, cy + hh],
                        radius=5, fill=(*SPINE_COL, 255))

    # Binding arc at bottom
    d.arc([cx - hw + 30, cy + hh - 30, cx + hw - 30, cy + hh + 55],
          start=0, end=180, fill=(180, 215, 238, 200), width=9)

# ── Stars constellation on pages ─────────────────────────────
def draw_constellation(layer, cx, cy, bw, bh):
    hw = bw // 2
    hh = bh // 2

    # Define star positions as (rel_x, rel_y, size_class, side)
    # side: 'L' = left page, 'R' = right page, 'both' = near spine / above
    # rel_x/y are fractions of the half-page area
    stars = [
        # --- large feature stars ---
        (-0.52, -0.30, 'XL',  'L'),   # top-left hero
        ( 0.55, -0.15, 'XL',  'R'),   # top-right hero
        ( 0.10,  0.20, 'L',   'R'),   # mid-right cluster centre

        # --- medium stars ---
        (-0.28, -0.55, 'M',  'L'),
        (-0.62,  0.08, 'M',  'L'),
        (-0.18,  0.38, 'M',  'L'),
        ( 0.42,  0.42, 'M',  'R'),
        ( 0.68, -0.48, 'M',  'R'),
        (-0.72, -0.55, 'S',  'L'),
        ( 0.28, -0.52, 'S',  'R'),
        (-0.40,  0.58, 'S',  'L'),
        ( 0.62,  0.18, 'S',  'R'),
        (-0.10, -0.10, 'S',  'L'),   # near spine left
        ( 0.22,  0.60, 'S',  'R'),

        # --- tiny sparkle dots ---
        (-0.55,  0.42, 'XS', 'L'),
        (-0.20, -0.68, 'XS', 'L'),
        ( 0.80,  0.52, 'XS', 'R'),
        ( 0.48, -0.68, 'XS', 'R'),
        (-0.78,  0.20, 'XS', 'L'),
        ( 0.15,  0.78, 'XS', 'R'),
    ]

    # Constellation lines (indices into stars list for major stars)
    lines = [
        (0, 3), (3, 5), (5, 8),       # left page trail
        (1, 7), (7, 9), (9, 2),       # right page trail
        (2, 6),                        # cross-link
    ]

    size_map = {
        'XL': int(bw * 0.070),
        'L':  int(bw * 0.048),
        'M':  int(bw * 0.034),
        'S':  int(bw * 0.022),
        'XS': int(bw * 0.012),
    }

    # Convert relative positions to absolute pixel positions
    page_cx_L = cx - hw * 0.44
    page_cx_R = cx + hw * 0.44

    def abs_pos(rx, ry, side):
        px = (page_cx_L if side == 'L' else page_cx_R) + rx * hw * 0.55
        py = cy + ry * hh * 0.75
        return (px, py)

    positions = [abs_pos(rx, ry, side) for rx, ry, _, side in stars]
    sizes     = [size_map[sc] for _, _, sc, _ in stars]

    # Draw faint connection lines first (below stars)
    ld = ImageDraw.Draw(layer)
    for (i, j) in lines:
        x0, y0 = positions[i]
        x1, y1 = positions[j]
        # dashed-ish line: draw multiple short segments
        steps = 12
        for s in range(steps):
            t0 = s / steps
            t1 = (s + 0.55) / steps
            sx0 = int(lerp(x0, x1, t0)); sy0 = int(lerp(y0, y1, t0))
            sx1 = int(lerp(x0, x1, t1)); sy1 = int(lerp(y0, y1, t1))
            ld.line([(sx0, sy0), (sx1, sy1)], fill=(*STAR_GLOW, 55), width=2)

    # Draw glow + star for each
    for idx, ((sx, sy), sr) in enumerate(zip(positions, sizes)):
        sc_label = stars[idx][2]
        if sc_label in ('XL', 'L'):
            draw_glow(layer, sx, sy, sr, STAR_BIG, intensity=70)
        elif sc_label == 'M':
            draw_glow(layer, sx, sy, sr, STAR_MED, intensity=45)

        d = ImageDraw.Draw(layer)
        if sc_label == 'XS':
            draw_dot(d, sx, sy, sr, STAR_BIG, alpha=180)
        else:
            col   = STAR_BIG if sc_label in ('XL', 'L') else STAR_MED
            alpha = 255 if sc_label in ('XL', 'L') else 230
            draw_star(d, sx, sy, sr, col, alpha)

    # Extra micro-dots scattered on pages for a starfield feel
    random.seed(42)
    for _ in range(28):
        side  = random.choice(['L', 'R'])
        rx    = random.uniform(-0.85, 0.85)
        ry    = random.uniform(-0.78, 0.78)
        px, py = abs_pos(rx, ry, side)
        r     = random.randint(2, 5)
        a     = random.randint(80, 160)
        draw_dot(ImageDraw.Draw(layer), px, py, r, STAR_MED, alpha=a)


# ── Main builder ──────────────────────────────────────────────
def build(size=1024, adaptive=False):
    bg    = make_bg(size)
    layer = Image.new('RGBA', (size, size), (0, 0, 0, 0))

    cx = size // 2
    cy = int(size * 0.50)
    bw = int(size * 0.72)
    bh = int(size * 0.56)

    draw_book(layer, cx, cy, bw, bh)
    draw_constellation(layer, cx, cy, bw, bh)

    bg.alpha_composite(layer)

    if not adaptive:
        radius = int(size * 0.225)
        mask   = rounded_mask(size, radius)
        out    = Image.new('RGBA', (size, size), (0, 0, 0, 0))
        out.paste(bg.convert('RGB'), mask=mask)
        return out.convert('RGB')

    return bg.convert('RGB')


if __name__ == '__main__':
    os.makedirs(OUT_DIR, exist_ok=True)

    print('Generating icon.png …')
    build(1024, adaptive=False).save(os.path.join(OUT_DIR, 'icon.png'))

    print('Generating adaptive-icon.png …')
    build(1024, adaptive=True).save(os.path.join(OUT_DIR, 'adaptive-icon.png'))

    print('Generating splash-icon.png …')
    splash = build(512, adaptive=False).resize((200, 200), Image.LANCZOS)
    splash.save(os.path.join(OUT_DIR, 'splash-icon.png'))

    print('Generating favicon.png …')
    build(256, adaptive=False).resize((48, 48), Image.LANCZOS).save(
        os.path.join(OUT_DIR, 'favicon.png'))

    print('Done!')
