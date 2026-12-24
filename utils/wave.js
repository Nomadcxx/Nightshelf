/**
 * The progress wave: a sine that is drawn in at both ends, so it starts and
 * stops on the centre line instead of being cut off mid-swing.
 */
const TAPER = 14

export function wavePath({ from = 0, to, y, amplitude, wavelength, phase = 0 }) {
  if (!(to > from)) return `M${from} ${y}`
  // Twelve points a cycle is round at any stroke width used here.
  const step = wavelength / 12
  const taper = Math.min(TAPER, (to - from) / 2)
  let d = ''
  for (let x = from; x < to; x += step) {
    const fade = Math.min(1, (x - from) / taper, (to - x) / taper)
    const height = Math.sin(((x - from) / wavelength) * 2 * Math.PI + phase) * amplitude * fade
    d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${(y + height).toFixed(1)}`
  }
  return `${d}L${to.toFixed(1)} ${y}`
}

export const clampFraction = (value) => Math.min(1, Math.max(0, Number(value) || 0))
