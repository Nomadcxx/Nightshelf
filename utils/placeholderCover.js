import { coverScheme } from '@/utils/coverScheme'
import { THEMES } from '@/utils/themes'
import { wavePath } from '@/utils/wave'

const WIDTH = 480
const MARGIN = 40
/** Where the wave crosses, and how far up the author sits: between the wave and a card's progress bar. */
const EDGE = WIDTH * 0.67
const AUTHOR_RISE = 84
/** Fields for books with no artwork: far enough apart that neighbours on a shelf differ. */
const FIELDS = [
  [74, 88, 168],
  [122, 70, 150],
  [156, 58, 92],
  [158, 84, 48],
  [128, 108, 44],
  [54, 116, 82],
  [34, 114, 128],
  [96, 82, 156]
]
const KEEP = 200
const cache = new Map()

const css = (rgb) => `rgb(${rgb.join(' ')})`

export function fieldFor(title) {
  let hash = 0
  for (const char of title) hash = (hash * 31 + char.codePointAt(0)) >>> 0
  return FIELDS[hash % FIELDS.length]
}

/** Greedy lines for `text`, or null when a word or the whole does not fit. */
export function fitLines(measure, text, maxWidth, maxLines) {
  const lines = []
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (measure(word) > maxWidth) return null
    const joined = lines.length ? `${lines[lines.length - 1]} ${word}` : word
    if (lines.length && measure(joined) <= maxWidth) lines[lines.length - 1] = joined
    else lines.push(word)
    if (lines.length > maxLines) return null
  }
  return lines
}

function truncate(measure, text, maxWidth) {
  if (measure(text) <= maxWidth) return text
  let end = text.length
  while (end > 1 && measure(`${text.slice(0, end).trimEnd()}…`) > maxWidth) end--
  return `${text.slice(0, end).trimEnd()}…`
}

function draw(title, author, ratio) {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = Math.round(WIDTH * ratio)
  const ctx = canvas.getContext('2d')
  const field = fieldFor(title)
  const scheme = coverScheme({ field, accent: field }, THEMES.night.roles)
  // Rows and tiles crop tall covers to a square, so everything sits in the middle one.
  const square = (canvas.height - WIDTH) / 2
  const edge = square + EDGE

  ctx.fillStyle = css(scheme.field.surface)
  ctx.fillRect(0, 0, WIDTH, canvas.height)

  const wave = wavePath({ from: -40, to: WIDTH + 40, y: edge, amplitude: 13, wavelength: 96 })
  ctx.fillStyle = css(scheme.deck.surface)
  ctx.fill(new Path2D(`${wave}V${canvas.height}H-40Z`))
  ctx.strokeStyle = css(scheme.field.primary)
  ctx.lineWidth = 13
  ctx.lineJoin = 'round'
  ctx.stroke(new Path2D(wave))

  const width = WIDTH - MARGIN * 2
  const measure = (text) => ctx.measureText(text).width
  ctx.textBaseline = 'alphabetic'
  if (title) {
    let size = 76
    let lines = null
    for (; size >= 36; size -= 4) {
      ctx.font = `800 ${size}px Figtree, sans-serif`
      lines = fitLines(measure, title, width, Math.floor((EDGE - 70) / (size * 1.08)))
      if (lines) break
    }
    if (!lines) {
      size = 44
      ctx.font = `800 ${size}px Figtree, sans-serif`
      lines = [truncate(measure, title, width)]
    }
    ctx.fillStyle = css(scheme.field['on-surface'])
    lines.forEach((line, index) => ctx.fillText(line, MARGIN, edge - 44 - (lines.length - 1 - index) * size * 1.08))
  }
  if (author) {
    ctx.font = '600 30px Figtree, sans-serif'
    ctx.fillStyle = css(scheme.deck['on-surface-variant'])
    ctx.fillText(truncate(measure, author, width), MARGIN, square + WIDTH - AUTHOR_RISE)
  }
  return canvas.toDataURL('image/png')
}

/** An image url for a book with no artwork: its title and author, in the app's own style. */
export function placeholderCover({ title = '', author = '', ratio = 1 } = {}) {
  const key = `${ratio}|${title}|${author}`
  let url = cache.get(key)
  if (!url) {
    if (cache.size >= KEEP) cache.delete(cache.keys().next().value)
    url = draw(title || '', author || '', ratio)
    cache.set(key, url)
  }
  return url
}
