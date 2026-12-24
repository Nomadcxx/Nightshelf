#!/usr/bin/env python3
"""
Draw the Nightshelf mark and wordmark everywhere they are used.

The mark is a moon setting behind the wave: the picture the player makes, with a
cover above, the dark deck below and the progress wave between them. This file is
the only place its shape and colours are defined.

Needs fontTools (with brotli), Pillow and rsvg-convert. After it, run
scripts/compose-fastlane.py to copy the store graphics across.
"""
import io
import math
import pathlib
import shutil
import subprocess

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
RES = ROOT / 'android/app/src/main/res'
BRANDING = ROOT / 'docs/branding'
FONT = ROOT / 'static/fonts/Figtree/figtree-latin-wght-normal.woff2'

FIELD, DECK, WAVE, MOON = '#363C74', '#15172A', '#B9A3FF', '#F4F1FB'
MUTED = '#C9CAE2'

# On Android's 108 unit icon canvas, of which launchers show the middle 72.
CX, CY, R = 54, 47, 20
EDGE, SWING, CYCLE, STROKE = 64, 4.5, 30, 6
START = -6


def edge(x):
    return EDGE + SWING * math.sin(2 * math.pi * (x - START) / CYCLE)


def line(points):
    return 'M' + 'L'.join(f'{x:.2f},{y:.2f}' for x, y in points)


def wave(a=START, b=114):
    steps = round((b - a) / (CYCLE / 16))
    return line((a + (b - a) * i / steps, edge(a + (b - a) * i / steps)) for i in range(steps + 1))


def moon():
    return f'M{CX - R},{CY}A{R},{R} 0 1 1 {CX + R},{CY}A{R},{R} 0 1 1 {CX - R},{CY}Z'


def moon_above(gap):
    """The visible part of the moon alone, for icons drawn in one colour."""
    xs = [CX - R * math.cos(math.pi * i / 80) for i in range(81)]
    half = [math.sqrt(max(0, R * R - (x - CX) ** 2)) for x in xs]
    top = [(x, CY - h) for x, h in zip(xs, half)]
    bottom = [(x, max(CY - h, min(CY + h, edge(x) - STROKE / 2 - gap))) for x, h in zip(xs, half)]
    return line(top + bottom[::-1]) + 'Z'


def mark():
    return (f'<rect width="108" height="108" fill="{FIELD}"/><path d="{moon()}" fill="{MOON}"/>'
            f'<path d="{wave()}V114H{START}Z" fill="{DECK}"/>'
            f'<path d="{wave()}" fill="none" stroke="{WAVE}" stroke-width="{STROKE}" stroke-linejoin="round"/>')


def svg(box, body, title=True):
    label = ' role="img" aria-label="Nightshelf"' if title else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}"{label}>{body}</svg>\n'


def render(source, width, height=None):
    args = ['rsvg-convert', '-w', str(width), '-h', str(height or width)]
    return Image.open(io.BytesIO(subprocess.run(args, input=source.encode(), capture_output=True, check=True).stdout))


# ---------------------------------------------------------------- lettering

def face(weight):
    font = TTFont(FONT)
    font.flavor = None
    plain = io.BytesIO()
    font.save(plain)
    plain.seek(0)
    return instancer.instantiateVariableFont(TTFont(plain), {'wght': weight})


def outline(font, text, x, y, size, tracking=0.0):
    """Path data for each letter, where each starts, and where the text ends."""
    glyphs, names, scale = font.getGlyphSet(), font.getBestCmap(), size / font['head'].unitsPerEm
    paths, starts = [], []
    for char in text:
        pen = SVGPathPen(glyphs, lambda v: f'{v:.2f}'.rstrip('0').rstrip('.'))
        name = names[ord(char)]
        glyphs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, x, y)))
        paths.append(pen.getCommands())
        starts.append(x)
        x += glyphs[name].width * scale + tracking * size
    return paths, starts, x - tracking * size


HEAVY, REGULAR = face(850), face(500)


def wordmark(x, y, size):
    """Letters as one path, and the moon that dots the i as (cx, cy, r)."""
    paths, starts, end = outline(HEAVY, 'N\u0131ghtshelf', x, y, size, -0.025)
    stem = HEAVY['hmtx'][HEAVY.getBestCmap()[0x131]][0] * size / HEAVY['head'].unitsPerEm
    return ''.join(paths), (starts[1] + stem / 2, y - size * 0.715, size * 0.086), end


def wordmark_svg(x, y, size, ink=MOON):
    letters, (cx, cy, r), end = wordmark(x, y, size)
    return f'<path d="{letters}" fill="{ink}"/><circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r:.2f}" fill="{WAVE}"/>', end


def banner(width, height, moon_x, text_x, size, tagline):
    """The mark opened out to a wide picture, with the name beside the moon."""
    y, swing, cycle, radius = height * 0.68, height * 0.034, height * 0.25, height * 0.235
    points = [(x, y + swing * math.sin(2 * math.pi * x / cycle)) for x in range(-20, width + 21, 4)]
    word, _ = wordmark_svg(text_x, height * 0.47, size)
    tag = ''.join(outline(REGULAR, tagline, text_x + size * 0.04, height * 0.89, height * 0.066)[0])
    return svg(f'0 0 {width} {height}',
               f'<rect width="{width}" height="{height}" fill="{FIELD}"/>'
               f'<circle cx="{moon_x}" cy="{y - radius * 0.86:.1f}" r="{radius:.1f}" fill="{MOON}"/>'
               f'<path d="{line(points)}V{height}H-20Z" fill="{DECK}"/>'
               f'<path d="{line(points)}" fill="none" stroke="{WAVE}" stroke-width="{height * 0.04:.1f}" stroke-linejoin="round"/>'
               f'{word}<path d="{tag}" fill="{MUTED}"/>')


# ------------------------------------------------------------------ android

def vector(comment, size, viewport, body):
    return (f'<!-- {comment} Generated by scripts/generate-logo.py. -->\n'
            '<vector xmlns:android="http://schemas.android.com/apk/res/android"\n'
            f'    android:width="{size}dp"\n    android:height="{size}dp"\n'
            f'    android:viewportWidth="{viewport}"\n    android:viewportHeight="{viewport}">\n{body}</vector>\n')


def fill(path, color):
    return f'    <path android:fillColor="{color}" android:pathData="{path}"/>\n'


def stroke(path, color, width=STROKE, cap='butt'):
    return (f'    <path android:strokeColor="{color}" android:strokeWidth="{width}" android:strokeLineCap="{cap}" '
            f'android:strokeLineJoin="round" android:pathData="{path}"/>\n')


def write(path, text):
    path.write_text(text)
    print(f'  {path.relative_to(ROOT)}')


def save(image, path, **options):
    image.save(path, optimize=True, **options)
    print(f'  {path.relative_to(ROOT)}  {image.width}x{image.height}')


def main():
    scene = fill(moon(), MOON) + fill(f'{wave()}V114H{START}Z', DECK) + stroke(wave(), WAVE)
    write(RES / 'drawable/ic_launcher_foreground.xml', vector('Launcher icon, over the nightshelf_icon_bg colour.', 108, 108, scene))
    write(RES / 'drawable/nightshelf_splash_mark.xml',
          vector('Splash screen. Android cuts it to a circle, so it carries its own background.', 108, 108, fill('M0,0H108V108H0Z', FIELD) + scene))
    single = fill(moon_above(2.5), '#FFFFFF')
    write(RES / 'drawable/icon_monochrome.xml', vector('Themed icon: one colour, so a gap parts the moon from the wave.', 108, 108, single + stroke(wave(), '#FFFFFF')))
    small = f'  <group android:translateX="-28" android:translateY="-23">\n{single}{stroke(wave(31, 77), "#FFFFFF", cap="round")}  </group>\n'
    write(RES / 'drawable/ic_notification.xml', vector('Status bar. Not masked, so it fills the box.', 24, 52, small))

    square = svg('18 18 72 72', mark())
    circle = svg('18 18 72 72', f'<clipPath id="c"><circle cx="54" cy="54" r="34.5"/></clipPath><g clip-path="url(#c)">{mark()}</g>')
    for density, size in dict(mdpi=48, hdpi=72, xhdpi=96, xxhdpi=144, xxxhdpi=192).items():
        for name in ('ic_launcher', 'ic_launcher_round'):
            save(render(circle, size), RES / f'mipmap-{density}/{name}.png')
    # Stands in for a cover in the notification, the widget and Android Auto.
    save(render(square, 512), RES / 'drawable/icon.png')

    write(ROOT / 'static/logo.svg', circle)
    render(circle, 256).save(ROOT / 'static/favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])

    write(BRANDING / 'nightshelf-mark.svg', square)
    word, end = wordmark_svg(0, 100, 100)
    write(BRANDING / 'nightshelf-wordmark.svg', svg(f'0 10 {end:.0f} 115', word))
    letters, (cx, cy, r), end = wordmark(0, 100, 100)
    write(ROOT / 'components/app/Wordmark.vue',
          '<!-- Generated by scripts/generate-logo.py. Set a height; the letters take the text colour. -->\n<template functional>\n'
          f'  <svg :class="[data.class, data.staticClass]" viewBox="4 20 {end - 4:.0f} 102" role="img" aria-label="Nightshelf">\n'
          f'    <path fill="currentColor" d="{letters}" />\n'
          f'    <circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r:.2f}" fill="rgb(var(--md-primary))" />\n  </svg>\n</template>\n')

    # Play masks the icon itself and rejects a transparent feature graphic.
    save(render(square, 512), ROOT / 'docs/play/icon-512.png')
    save(render(banner(1024, 500, 190, 370, 122, 'Built for listening in the dark'), 1024, 500).convert('RGB'), ROOT / 'docs/play/feature-graphic.png')
    save(render(banner(1840, 500, 420, 640, 176, 'A player for your own audiobook server'), 1840, 500).convert('RGB'), ROOT / 'docs/header.png')


if __name__ == '__main__':
    main()
