#!/usr/bin/env python3
"""Compose the README screenshot strip from docs/screenshots."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
DOCS = ROOT / 'docs'
FONT = ROOT / 'static/fonts/Figtree/figtree-latin-wght-normal.woff2'

BG      = (18, 19, 28)      # sits calmly on GitHub light and dark alike
LABEL   = (150, 152, 168)
RADIUS  = 26
SHADOW  = (0, 0, 0, 130)


def rounded(im, radius):
    mask = Image.new('L', im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, im.width - 1, im.height - 1], radius, fill=255)
    out = Image.new('RGBA', im.size, (0, 0, 0, 0))
    out.paste(im, (0, 0), mask)
    return out


def drop(canvas, tile, x, y):
    """Paste with a soft shadow so the tiles read as objects, not as flat crops."""
    pad = 26
    sh = Image.new('RGBA', (tile.width + pad * 2, tile.height + pad * 2), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle(
        [pad, pad + 6, pad + tile.width, pad + tile.height + 6], RADIUS, fill=SHADOW)
    sh = sh.filter(ImageFilter.GaussianBlur(14))
    canvas.alpha_composite(sh, (x - pad, y - pad))
    canvas.alpha_composite(tile, (x, y))


def build(items, cols, out_name, tile_w, label_size, gutter):
    tiles, labels = [], []
    for name, label in items:
        im = Image.open(DOCS / 'screenshots' / name).convert('RGB')
        h = round(im.height * tile_w / im.width)
        tiles.append(rounded(im.resize((tile_w, h), Image.LANCZOS), RADIUS))
        labels.append(label)

    tile_h = tiles[0].height
    rows = (len(tiles) + cols - 1) // cols
    lab_h = label_size + 18
    W = cols * tile_w + (cols + 1) * gutter
    H = rows * (tile_h + lab_h) + (rows + 1) * gutter

    canvas = Image.new('RGBA', (W, H), BG + (255,))
    d = ImageDraw.Draw(canvas)
    f = ImageFont.truetype(str(FONT), label_size)
    f.set_variation_by_axes([600])

    for i, (tile, label) in enumerate(zip(tiles, labels)):
        r, c = divmod(i, cols)
        x = gutter + c * (tile_w + gutter)
        y = gutter + r * (tile_h + lab_h + gutter)
        drop(canvas, tile, x, y)
        tw = d.textlength(label, font=f)
        d.text((x + (tile_w - tw) / 2, y + tile_h + 14), label, font=f, fill=LABEL)

    canvas.convert('RGB').save(DOCS / out_name, optimize=True)
    print(f"  {out_name:22} {W}x{H}  ratio {W/H:.2f}")


# Four across rather than two-by-two. A 2x2 of portrait phones renders about
# 740px tall on a phone; this is 200px and each screen still reads.
build(
    [('home.png', 'Home'), ('categories.png', 'Categories'),
     ('peek.png', 'Long press'), ('player.png', 'Player')],
    cols=4, out_name='screens.png', tile_w=440, label_size=34, gutter=40)
