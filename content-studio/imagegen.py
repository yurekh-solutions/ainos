"""Local editorial cover-image renderer for the AINOS Content Studio.

Every cover is drawn on the server with Pillow: no image API, no key, no
download, no rate limit. The same topic + seed always produces the same
image, so the URL can be cached forever by the browser and CDN.
"""

import hashlib
import io
import math
import random
import re
from PIL import Image, ImageDraw, ImageFilter, ImageFont

PALETTES = [
    {"top": (14, 10, 38), "bottom": (65, 28, 130), "accent": (167, 139, 250), "accent2": (56, 189, 248), "text": (255, 255, 255), "muted": (203, 213, 225)},
    {"top": (6, 22, 40), "bottom": (10, 74, 105), "accent": (56, 189, 248), "accent2": (45, 212, 191), "text": (255, 255, 255), "muted": (186, 214, 226)},
    {"top": (24, 14, 12), "bottom": (110, 52, 22), "accent": (251, 146, 60), "accent2": (250, 204, 21), "text": (255, 255, 255), "muted": (239, 215, 196)},
    {"top": (5, 28, 25), "bottom": (8, 86, 68), "accent": (52, 211, 153), "accent2": (163, 230, 53), "text": (255, 255, 255), "muted": (190, 226, 208)},
    {"top": (20, 16, 40), "bottom": (76, 29, 149), "accent": (192, 132, 252), "accent2": (244, 114, 182), "text": (255, 255, 255), "muted": (221, 210, 245)},
]

FONT_CANDIDATES_BOLD = [
    "C:/Windows/Fonts/segoeuib.ttf",
    "C:/Windows/Fonts/arialbd.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation2/LiberationSans-Bold.ttf",
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
]
FONT_CANDIDATES_REGULAR = [
    "C:/Windows/Fonts/segoeui.ttf",
    "C:/Windows/Fonts/arial.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    "/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf",
    "/System/Library/Fonts/Supplemental/Arial.ttf",
]

STOPWORDS = {
    "the", "and", "for", "with", "from", "that", "this", "your", "you", "are", "was",
    "were", "will", "have", "has", "had", "how", "what", "when", "where", "why",
    "which", "who", "into", "over", "after", "before", "about", "more", "most",
    "best", "top", "guide", "tips", "ways", "complete", "ultimate", "practical",
}

_THEME_WORDS = {
    "growth": ["growth", "marketing", "sales", "seo", "revenue", "scale", "brand", "content", "customer", "lead"],
    "cart": ["ecommerce", "e-commerce", "retail", "shop", "store", "product", "order", "inventory", "sales"],
    "tech": ["software", "saas", "ai", "automation", "cloud", "data", "technology", "digital", "app", "analytics"],
    "finance": ["finance", "gst", "tax", "invoice", "accounting", "payroll", "budget", "payment", "compliance", "audit"],
    "people": ["hr", "team", "hiring", "talent", "leadership", "culture", "employee", "people", "training"],
    "shield": ["security", "risk", "compliance", "privacy", "legal", "policy", "quality", "safe"],
    "ops": ["operations", "manufacturing", "logistics", "supply", "warehouse", "project", "process", "workflow", "service"],
}


def _load_font(size: int, bold: bool = False):
    candidates = FONT_CANDIDATES_BOLD if bold else FONT_CANDIDATES_REGULAR
    for path in candidates:
        try:
            return ImageFont.truetype(path, size)
        except (OSError, IOError):
            continue
    try:
        return ImageFont.load_default(size=size)  # Pillow 10+
    except TypeError:
        return ImageFont.load_default()


def _lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def _theme_for(text: str) -> str:
    lower = (text or "").lower()
    best, best_hits = "growth", 0
    for theme, words in _THEME_WORDS.items():
        hits = sum(1 for w in words if re.search(rf"\b{re.escape(w)}\b", lower))
        if hits > best_hits:
            best, best_hits = theme, hits
    return best


def _wrap(draw: ImageDraw.ImageDraw, text: str, font, max_width: int) -> list[str]:
    words = text.split()
    lines: list[str] = []
    line = ""
    for word in words:
        candidate = f"{line} {word}".strip()
        if draw.textlength(candidate, font=font) <= max_width or not line:
            line = candidate
        else:
            lines.append(line)
            line = word
    if line:
        lines.append(line)
    return lines


def _fit_title(draw, text: str, max_width: int, max_lines: int, start_size: int, min_size: int = 28):
    size = start_size
    while size >= min_size:
        font = _load_font(size, bold=True)
        lines = _wrap(draw, text, font, max_width)
        if len(lines) <= max_lines and all(draw.textlength(l, font=font) <= max_width for l in lines):
            return font, lines, size
        size -= 2
    font = _load_font(min_size, bold=True)
    lines = _wrap(draw, text, font, max_width)[:max_lines]
    if lines:
        lines[-1] = lines[-1][: max(8, len(lines[-1]) - 3)].rstrip() + "..."
    return font, lines, min_size


def _rounded(draw, box, radius, fill=None, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def _draw_icon(draw, theme: str, cx: int, cy: int, scale: float, accent, accent2, bg_dark):
    """Draw a simple geometric illustration tied to the article subject."""
    s = scale
    if theme == "growth":
        # Rising bars with an upward trend line.
        base_y = cy + int(70 * s)
        heights = [40, 68, 54, 96, 128]
        for i, h in enumerate(heights):
            x0 = cx - int(120 * s) + i * int(48 * s)
            y0 = base_y - int(h * s)
            color = accent if i < 4 else accent2
            _rounded(draw, (x0, y0, x0 + int(30 * s), base_y), int(8 * s), fill=color + (235,))
        pts = [
            (cx - int(105 * s), base_y - int(62 * s)),
            (cx - int(55 * s), base_y - int(94 * s)),
            (cx - int(5 * s), base_y - int(82 * s)),
            (cx + int(45 * s), base_y - int(128 * s)),
            (cx + int(105 * s), base_y - int(160 * s)),
        ]
        draw.line(pts, fill=(255, 255, 255, 230), width=max(3, int(5 * s)), joint="curve")
        for px, py in pts:
            r = int(8 * s)
            draw.ellipse((px - r, py - r, px + r, py + r), fill=(255, 255, 255, 245))
        # Arrow head
        ax, ay = pts[-1]
        draw.polygon([(ax + int(26 * s), ay - int(18 * s)), (ax - int(6 * s), ay - int(22 * s)), (ax + int(12 * s), ay + int(10 * s))], fill=accent2 + (255,))
    elif theme == "cart":
        # Shopping bag outline.
        w, h = int(120 * s), int(140 * s)
        _rounded(draw, (cx - w // 2, cy - h // 2 + int(18 * s), cx + w // 2, cy + h // 2), int(18 * s), fill=accent + (90,), outline=(255, 255, 255, 230), width=max(3, int(5 * s)))
        draw.arc((cx - int(38 * s), cy - int(92 * s), cx + int(38 * s), cy + int(4 * s)), 200, 340, fill=accent2 + (255,), width=max(4, int(7 * s)))
        draw.line((cx - int(22 * s), cy + int(8 * s), cx - int(22 * s), cy + int(48 * s)), fill=(255, 255, 255, 200), width=max(3, int(5 * s)))
        draw.line((cx + int(22 * s), cy + int(8 * s), cx + int(22 * s), cy + int(48 * s)), fill=(255, 255, 255, 200), width=max(3, int(5 * s)))
    elif theme == "tech":
        # Connected network nodes.
        nodes = [(cx, cy - int(78 * s)), (cx - int(90 * s), cy + int(40 * s)), (cx + int(90 * s), cy + int(40 * s)), (cx - int(26 * s), cy + int(84 * s)), (cx + int(42 * s), cy + int(84 * s))]
        edges = [(0, 1), (0, 2), (1, 3), (2, 4), (3, 4), (1, 2)]
        for a, b in edges:
            draw.line((nodes[a], nodes[b]), fill=(255, 255, 255, 120), width=max(2, int(4 * s)))
        for i, (nx, ny) in enumerate(nodes):
            r = int(20 * s) if i == 0 else int(14 * s)
            color = accent2 if i == 0 else accent
            draw.ellipse((nx - r, ny - r, nx + r, ny + r), fill=color + (245,), outline=(255, 255, 255, 210), width=max(2, int(3 * s)))
    elif theme == "finance":
        # Document card with a rising chart.
        w, h = int(130 * s), int(156 * s)
        _rounded(draw, (cx - w // 2, cy - h // 2, cx + w // 2, cy + h // 2), int(18 * s), fill=(255, 255, 255, 24), outline=(255, 255, 255, 180), width=max(2, int(4 * s)))
        for i in range(3):
            y = cy - int(40 * s) + i * int(26 * s)
            draw.line((cx - int(42 * s), y, cx + int(42 * s if i == 0 else 18 * s), y), fill=(255, 255, 255, 130), width=max(3, int(5 * s)))
        pts = [(cx - int(40 * s), cy + int(44 * s)), (cx - int(10 * s), cy + int(26 * s)), (cx + int(14 * s), cy + int(34 * s)), (cx + int(44 * s), cy + int(6 * s))]
        draw.line(pts, fill=accent2 + (255,), width=max(3, int(5 * s)), joint="curve")
        for px, py in pts:
            r = int(6 * s)
            draw.ellipse((px - r, py - r, px + r, py + r), fill=(255, 255, 255, 240))
    elif theme == "people":
        # Three connected profile circles.
        for dx, dy, r, color in [(-62, 14, 30, accent), (0, -26, 36, accent2), (62, 14, 30, accent)]:
            x, y = cx + int(dx * s), cy + int(dy * s)
            rr = int(r * s)
            draw.ellipse((x - rr, y - rr, x + rr, y + rr), fill=color + (225,), outline=(255, 255, 255, 200), width=max(2, int(3 * s)))
        draw.line((cx - int(36 * s), cy + int(82 * s), cx + int(36 * s), cy + int(82 * s)), fill=(255, 255, 255, 140), width=max(4, int(8 * s)))
    elif theme == "shield":
        pts = [
            (cx, cy - int(92 * s)), (cx + int(76 * s), cy - int(56 * s)),
            (cx + int(62 * s), cy + int(48 * s)), (cx, cy + int(96 * s)),
            (cx - int(62 * s), cy + int(48 * s)), (cx - int(76 * s), cy - int(56 * s)),
        ]
        draw.polygon(pts, fill=accent + (80,), outline=(255, 255, 255, 220))
        draw.line(pts + [pts[0]], fill=(255, 255, 255, 220), width=max(3, int(5 * s)))
        draw.line((cx - int(30 * s), cy + int(4 * s), cx - int(6 * s), cy + int(30 * s), cx + int(36 * s), cy - int(24 * s)), fill=accent2 + (255,), width=max(5, int(9 * s)), joint="curve")
    else:
        # Operations: interlocking gears simplified as rings.
        for dx, dy, r, color in [(-34, 10, 54, accent), (34, -26, 44, accent2)]:
            x, y = cx + int(dx * s), cy + int(dy * s)
            rr = int(r * s)
            draw.ellipse((x - rr, y - rr, x + rr, y + rr), outline=color + (235,), width=max(6, int(12 * s)))
            rr2 = int(r * 0.38 * s)
            draw.ellipse((x - rr2, y - rr2, x + rr2, y + rr2), fill=(255, 255, 255, 225))


def render_cover(prompt: str, seed: int = 0, width: int = 1200, height: int = 630) -> bytes:
    width = max(600, min(1920, int(width or 1200)))
    height = max(320, min(1080, int(height or 630)))
    title = re.sub(r"\s+", " ", (prompt or "").strip()) or "Practical business insights"
    if len(title) > 96:
        title = title[:96].rsplit(" ", 1)[0]
    key = f"{title.lower()}|{seed}"
    digest = hashlib.sha256(key.encode("utf-8")).hexdigest()
    seed_int = abs(int(seed or 0)) or int(digest[:8], 16)
    rng = random.Random(seed_int)
    palette = PALETTES[int(digest[:4], 16) % len(PALETTES)]
    theme = _theme_for(title)

    # Background: vertical gradient + soft light blobs.
    img = Image.new("RGB", (width, height))
    bg_draw = ImageDraw.Draw(img)
    for y in range(height):
        t = y / max(1, height - 1)
        bg_draw.line([(0, y), (width, y)], fill=_lerp(palette["top"], palette["bottom"], t))

    glow = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(glow)
    accent, accent2 = palette["accent"], palette["accent2"]
    gdraw.ellipse((int(width * 0.58), -int(height * 0.35), int(width * 1.15), int(height * 0.75)), fill=accent + (95,))
    gdraw.ellipse((int(width * 0.72), int(height * 0.35), int(width * 1.18), int(height * 1.15)), fill=accent2 + (70,))
    gdraw.ellipse((-int(width * 0.18), int(height * 0.55), int(width * 0.36), int(height * 1.25)), fill=accent + (45,))
    glow = glow.filter(ImageFilter.GaussianBlur(radius=max(40, width // 18)))
    img = Image.alpha_composite(img.convert("RGBA"), glow)

    overlay = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    text_color = palette["text"]
    muted = palette["muted"]

    # Subtle dot grid on the bottom-left.
    spacing = max(22, width // 44)
    dot_r = max(1, width // 720)
    for gy in range(int(height * 0.62), height - int(height * 0.08), spacing):
        for gx in range(int(width * 0.04), int(width * 0.46), spacing):
            draw.ellipse((gx - dot_r, gy - dot_r, gx + dot_r, gy + dot_r), fill=(255, 255, 255, 38))

    # Right-hand editorial panel with theme illustration.
    panel_w = int(width * 0.355)
    panel_h = int(height * 0.62)
    panel_x0 = int(width * 0.585)
    panel_y0 = int(height * 0.19)
    panel_box = (panel_x0, panel_y0, panel_x0 + panel_w, panel_y0 + panel_h)
    # Accent border glow + glass panel.
    draw.rounded_rectangle((panel_box[0] - 3, panel_box[1] - 3, panel_box[2] + 3, panel_box[3] + 3), radius=int(height * 0.075), fill=accent + (35,))
    draw.rounded_rectangle(panel_box, radius=int(height * 0.07), fill=(10, 12, 28, 150), outline=(255, 255, 255, 85), width=max(2, width // 500))
    draw.ellipse((panel_x0 + int(panel_w * 0.08), panel_y0 + int(panel_h * 0.08), panel_x0 + int(panel_w * 0.2), panel_y0 + int(panel_h * 0.2)), fill=accent2 + (220,))
    draw.ellipse((panel_x0 + int(panel_w * 0.23), panel_y0 + int(panel_h * 0.12), panel_x0 + int(panel_w * 0.29), panel_y0 + int(panel_h * 0.12) + int(panel_w * 0.06)), fill=(255, 255, 255, 120))
    scale = min(panel_w / 330.0, panel_h / 330.0) * 0.78
    _draw_icon(draw, theme, panel_x0 + panel_w // 2, panel_y0 + int(panel_h * 0.6), scale, accent, accent2, palette["top"])

    # Bottom-right caption strip inside the panel.
    strip_font = _load_font(max(12, int(height * 0.028)), bold=True)
    strip_text = "AINOS INSIGHT"
    draw.text((panel_x0 + int(panel_w * 0.08), panel_y0 + panel_h - int(height * 0.09)), strip_text, font=strip_font, fill=(255, 255, 255, 185))

    # Left-hand editorial typography.
    margin_x = int(width * 0.075)
    kicker_y = int(height * 0.155)
    kicker_font = _load_font(max(12, int(height * 0.032)), bold=True)
    kicker = "AINOS | PRACTICAL GUIDE"
    draw.text((margin_x, kicker_y), kicker, font=kicker_font, fill=accent2 + (255,))
    draw.rounded_rectangle((margin_x, kicker_y + int(height * 0.058), margin_x + int(width * 0.075), kicker_y + int(height * 0.066)), radius=6, fill=accent + (255,))

    title_max_width = int(width * 0.47)
    title_font, lines, size = _fit_title(draw, title, title_max_width, max_lines=4, start_size=int(height * 0.12), min_size=max(24, int(height * 0.055)))
    line_height = int(size * 1.22)
    title_y = max(kicker_y + int(height * 0.17), int(height * 0.29))
    for i, line in enumerate(lines):
        y = title_y + i * line_height
        draw.text((margin_x + 2, y + 3), line, font=title_font, fill=(0, 0, 0, 110))
        draw.text((margin_x, y), line, font=title_font, fill=text_color + (255,))

    # Short descriptor line. Using key-word salad from the title read awkwardly.
    sub_line = "Practical steps, clear framework, measurable results"
    sub_font = _load_font(max(13, int(height * 0.036)), bold=False)
    sub_y = min(height - int(height * 0.19), title_y + len(lines) * line_height + int(height * 0.055))
    draw.text((margin_x, sub_y), sub_line[:64], font=sub_font, fill=muted + (235,))

    # Footer rule and wordmark.
    footer_y = int(height * 0.885)
    draw.line((margin_x, footer_y - int(height * 0.03), int(width * 0.535), footer_y - int(height * 0.03)), fill=(255, 255, 255, 55), width=1)
    footer_font = _load_font(max(12, int(height * 0.03)), bold=False)
    draw.text((margin_x, footer_y), "ainossuite.com", font=footer_font, fill=(255, 255, 255, 170))

    # Thin accent frame line along the bottom edge.
    draw.rectangle((0, height - max(5, height // 90), width, height), fill=accent + (220,))

    result = Image.alpha_composite(img, overlay).convert("RGB")
    buf = io.BytesIO()
    result.save(buf, format="PNG", optimize=False)
    return buf.getvalue()
