import { icons } from '@/assets/icons/material-symbols'

/** Draw a Material Symbol on a canvas, with (x, y) as its bottom left corner. */
export function drawIcon(ctx, name, color, size, x, y) {
  const scale = size / 960
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.fillStyle = color
  ctx.fill(new Path2D(icons[name].d))
  ctx.restore()
}
