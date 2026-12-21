import { type Lab, oklabToRgbInto } from './oklab'

export interface MeshPoint {
  x: number // 0..1
  y: number // 0..1
  lab: Lab
  sigma: number // spread (0..1 of canvas)
  strength: number // relative pull
}

const cache = new Map<string, string>()
const MAX_CACHE = 160

/**
 * Renders a true mesh gradient: every pixel is a Gaussian-weighted blend of the
 * mesh points, mixed in OKLab (no muddy grays like CSS sRGB layering), with
 * subtle dithering to kill 8-bit banding. Returns a CSS `background` value.
 */
export function renderMeshCss(key: string, points: MeshPoint[], width: number, height: number): string {
  const cacheKey = `${key}|${width}x${height}`
  const hit = cache.get(cacheKey)
  if (hit) return hit
  if (typeof document === 'undefined' || points.length === 0) return '#18181b'

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return '#18181b'

  const img = ctx.createImageData(width, height)
  const data = img.data
  const n = points.length
  const px = points.map((p) => p.x)
  const py = points.map((p) => p.y)
  const inv = points.map((p) => 1 / (2 * p.sigma * p.sigma))
  const st = points.map((p) => p.strength)
  const L = points.map((p) => p.lab[0])
  const A = points.map((p) => p.lab[1])
  const B = points.map((p) => p.lab[2])

  let seed = 1337
  const noise = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff
    return seed / 0x7fffffff - 0.5
  }

  for (let yy = 0; yy < height; yy++) {
    const v = (yy + 0.5) / height
    for (let xx = 0; xx < width; xx++) {
      const u = (xx + 0.5) / width
      let wSum = 0
      let l = 0
      let a = 0
      let b = 0
      for (let i = 0; i < n; i++) {
        const dx = u - px[i]
        const dy = v - py[i]
        const w = st[i] * Math.exp(-(dx * dx + dy * dy) * inv[i])
        wSum += w
        l += L[i] * w
        a += A[i] * w
        b += B[i] * w
      }
      const o = (yy * width + xx) * 4
      if (wSum <= 1e-12) {
        oklabToRgbInto(L[0], A[0], B[0], data, o)
      } else {
        oklabToRgbInto(l / wSum, a / wSum, b / wSum, data, o)
      }
      const d = noise() * 1.6
      data[o] += d
      data[o + 1] += d
      data[o + 2] += d
      data[o + 3] = 255
    }
  }

  ctx.putImageData(img, 0, 0)
  let url = canvas.toDataURL('image/webp', 0.94)
  if (!url.startsWith('data:image/webp')) url = canvas.toDataURL('image/png')
  const css = `url("${url}") center / 100% 100% no-repeat`

  if (cache.size >= MAX_CACHE) {
    const first = cache.keys().next().value
    if (first) cache.delete(first)
  }
  cache.set(cacheKey, css)
  return css
}
