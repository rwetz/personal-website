// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Personal Website                    ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
export const SIZE = 256 // Distance field resolution.
const FINE = SIZE * 2 // Measured at twice that, then averaged down so slanted faces stay flat.

// One dimension of Felzenszwalb and Huttenlocher's exact squared distance transform.
function transform(grid, offset, stride, f, v, z) {
  v[0] = 0
  z[0] = -1e20
  z[1] = 1e20
  f[0] = grid[offset]
  for (let q = 1, k = 0, s; q < FINE; q++) {
    f[q] = grid[offset + q * stride]
    do {
      const r = v[k]
      s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2
    } while (s <= z[k] && --k > -1)
    v[++k] = q
    z[k] = s
    z[k + 1] = 1e20
  }
  for (let q = 0, k = 0; q < FINE; q++) {
    while (z[k + 1] < q) k++
    grid[offset + q * stride] = f[v[k]] + (q - v[k]) ** 2
  }
}

// Signed distance to a 1024-unit SVG path, in mark units where the artboard spans -1 to 1.
export function distanceField(path) {
  const canvas = typeof OffscreenCanvas === 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(FINE, FINE)
  canvas.width = canvas.height = FINE
  const context = canvas.getContext('2d', { willReadFrequently: true })
  context.scale(FINE / 1024, FINE / 1024)
  context.fill(new Path2D(path), 'evenodd')
  const { data } = context.getImageData(0, 0, FINE, FINE)
  const outer = new Float64Array(FINE * FINE)
  const inner = new Float64Array(FINE * FINE)
  for (let i = 0; i < outer.length; i++) {
    const alpha = data[i * 4 + 3] / 255
    const edge = .5 - alpha
    outer[i] = alpha === 1 ? 0 : alpha === 0 ? 1e20 : Math.max(0, edge) ** 2
    inner[i] = alpha === 1 ? 1e20 : alpha === 0 ? 0 : Math.max(0, -edge) ** 2
  }
  const scratch = [new Float64Array(FINE), new Uint16Array(FINE), new Float64Array(FINE + 1)]
  for (const grid of [outer, inner]) {
    for (let x = 0; x < FINE; x++) transform(grid, x, FINE, ...scratch)
    for (let y = 0; y < FINE; y++) transform(grid, y * FINE, 1, ...scratch)
  }
  const distance = (x, y) => {
    const i = Math.min(FINE - 1, Math.max(0, y)) * FINE + Math.min(FINE - 1, Math.max(0, x))
    return Math.sqrt(outer[i]) - Math.sqrt(inner[i])
  }
  // A 1-3-3-1 kernel centred on each coarse texel.
  const kernel = [1, 3, 3, 1]
  return Float32Array.from({ length: SIZE * SIZE }, (_, i) => {
    const x = i % SIZE * 2 - 1
    const y = Math.floor(i / SIZE) * 2 - 1
    let sum = 0
    for (let row = 0; row < 4; row++) for (let column = 0; column < 4; column++) sum += kernel[row] * kernel[column] * distance(x + column, y + row)
    return sum / 64 / (FINE / 2)
  })
}
