import { renderMeshCss, type MeshPoint } from './meshGradient'
import { hexToOklab, type Lab, oklabToHex, shiftTone } from './oklab'

export interface MagicPreset {
  id: string
  name: string
  css: string
}

/** 8 extracted colors: [dominant, accent1..accent7] */
export const DEFAULT_MAGIC_COLORS = [
  '#faf7fb',
  '#4d224c',
  '#d26487',
  '#cbb9c9',
  '#129dab',
  '#d97a1f',
  '#1d0d1c',
  '#8eb749',
]

type Token = 'D' | 'A' | 'B' | 'C' | 'E' | 'Dl' | 'Dd' | 'Al' | 'Ad'
/** [x, y, token, sigma, strength] — D (dominant) is always weighted to cover ~50% */
type Spot = [number, number, Token, number, number]

interface Layout {
  id: string
  name: string
  solid?: Token
  spots?: Spot[]
}

const LAYOUTS: Layout[] = [
  { id: 'magic-0', name: 'Dominant', solid: 'D' },
  { id: 'magic-1', name: 'Soft Tone', solid: 'Dl' },
  { id: 'magic-2', name: 'Deep Accent', solid: 'Ad' },
  { id: 'magic-3', name: 'Accent', solid: 'A' },
  {
    id: 'magic-4', name: 'Horizon',
    spots: [[0.5, 0.05, 'D', 0.55, 1.6], [0.2, 0.35, 'D', 0.4, 0.8], [0.55, 1, 'A', 0.38, 1], [0.05, 1, 'B', 0.34, 0.8], [1, 0.95, 'C', 0.32, 0.7]],
  },
  {
    id: 'magic-5', name: 'Aurora',
    spots: [[0.5, 0.15, 'D', 0.55, 1.7], [0.15, 0.9, 'B', 0.36, 1], [0.85, 0.9, 'A', 0.36, 1], [0.5, 1, 'C', 0.3, 0.7]],
  },
  {
    id: 'magic-6', name: 'Eclipse',
    spots: [[0.5, 0.35, 'D', 0.6, 1.8], [0.5, 1.05, 'A', 0.36, 1.1], [0.15, 1, 'Ad', 0.3, 0.6], [0.85, 1, 'B', 0.3, 0.6]],
  },
  {
    id: 'magic-7', name: 'Mist',
    spots: [[0.45, 0.55, 'D', 0.62, 1.9], [0.95, 0.05, 'A', 0.36, 0.9], [0.05, 0.95, 'B', 0.34, 0.8], [1, 1, 'C', 0.28, 0.5]],
  },
  {
    id: 'magic-8', name: 'Signature Mesh',
    spots: [
      [0.02, 0.98, 'D', 0.44, 1.45],
      [0.32, 0.72, 'D', 0.28, 0.65],
      [0.02, 0.02, 'C', 0.4, 1.35],
      [0.98, 0.02, 'A', 0.4, 1.35],
      [0.98, 0.98, 'B', 0.4, 1.35],
    ],
  },
  {
    id: 'magic-9', name: 'Glow',
    spots: [[0.1, 0.1, 'D', 0.6, 1.8], [0.4, 0.45, 'Dl', 0.35, 0.6], [0.95, 0.95, 'A', 0.4, 1], [0.95, 0.3, 'C', 0.3, 0.6]],
  },
  {
    id: 'magic-10', name: 'Dual',
    spots: [[0.5, 0.5, 'D', 0.5, 1.7], [1, 0, 'A', 0.42, 1], [0, 1, 'B', 0.42, 1], [0, 0, 'Dl', 0.3, 0.5], [1, 1, 'C', 0.3, 0.6]],
  },
  {
    id: 'magic-11', name: 'Velvet',
    spots: [[0.5, 1, 'D', 0.58, 1.7], [0, 0, 'A', 0.4, 1], [1, 0, 'B', 0.4, 1], [0.5, 0.05, 'C', 0.28, 0.6]],
  },
  {
    id: 'magic-12', name: 'Diagonal',
    spots: [[0.5, 0.5, 'D', 0.45, 1.5], [0.2, 0.8, 'D', 0.35, 0.7], [0.8, 0.2, 'D', 0.35, 0.7], [0, 0, 'A', 0.36, 1], [1, 1, 'B', 0.36, 1]],
  },
  {
    id: 'magic-13', name: 'Split',
    spots: [[0.05, 0.5, 'D', 0.5, 1.8], [1, 0.05, 'A', 0.38, 1], [1, 0.95, 'C', 0.38, 0.9], [0.75, 0.5, 'B', 0.28, 0.6]],
  },
  {
    id: 'magic-14', name: 'Fade',
    spots: [[0, 0, 'D', 0.6, 1.8], [0.5, 0.5, 'Dl', 0.35, 0.6], [1, 1, 'A', 0.45, 1.1], [0.7, 1, 'Ad', 0.3, 0.5]],
  },
  {
    id: 'magic-15', name: 'Bands',
    spots: [[0.5, 0.5, 'D', 0.42, 1.6], [0.1, 0.5, 'D', 0.32, 0.6], [0.9, 0.5, 'D', 0.32, 0.6], [0.5, -0.05, 'A', 0.34, 1], [0.5, 1.05, 'B', 0.34, 1]],
  },
]

// 5 corner-rotation transforms (rotates the actual corners on canvas + swaps accents)
function transformSpot(x: number, y: number, variant: number): [number, number] {
  switch (((variant % 5) + 5) % 5) {
    case 1:
      return [y, 1 - x]
    case 2:
      return [1 - x, 1 - y]
    case 3:
      return [1 - y, x]
    case 4:
      return [1 - x, y]
    default:
      return [x, y]
  }
}

function resolveTokens(colors: string[]): Record<Token, Lab> {
  const get = (i: number) => hexToOklab(colors[i] ?? DEFAULT_MAGIC_COLORS[i % DEFAULT_MAGIC_COLORS.length])
  const D = get(0)
  const boostForBackdrop = (lab: Lab): Lab => {
    const cBoost = 1.18
    const L = D[0] > 0.72 && lab[0] < 0.48 ? Math.min(0.58, lab[0] + 0.14) : lab[0]
    return [L, lab[1] * cBoost, lab[2] * cBoost]
  }
  const A = boostForBackdrop(get(1))
  const B = boostForBackdrop(get(2))
  const C = boostForBackdrop(get(3))
  const E = boostForBackdrop(get(4))
  const dir = D[0] > 0.6 ? -1 : 1
  return {
    D,
    A,
    B,
    C,
    E,
    Dl: shiftTone(D, dir * 0.07),
    Dd: shiftTone(D, dir * 0.18),
    Al: shiftTone(A, 0.14, 0.85),
    Ad: shiftTone(A, -0.14, 1.05),
  }
}

function layoutCss(
  layout: Layout,
  colors: string[],
  tokens: Record<Token, Lab>,
  w: number,
  h: number,
  variant: number,
): string {
  if (layout.solid) return oklabToHex(tokens[layout.solid])
  const points: MeshPoint[] = (layout.spots ?? []).map(([x, y, t, sigma, strength]) => {
    const [tx, ty] = transformSpot(x, y, variant)
    return { x: tx, y: ty, lab: tokens[t], sigma, strength }
  })
  return renderMeshCss(`${layout.id}|v${variant}|${colors.join(',')}`, points, w, h)
}

/** Low-res previews for preset pickers & thumbnails (fast, cached). */
export function buildMagicPresets(colors: string[], variant = 0): MagicPreset[] {
  const v = ((variant % 5) + 5) % 5
  const tokens = resolveTokens(colors)
  return LAYOUTS.map((l) => ({ id: l.id, name: l.name, css: layoutCss(l, colors, tokens, 192, 128, v) }))
}

/** High-res background for the main canvas & export (cached). */
export function getMagicBackgroundCss(colors: string[], presetId: string, hiRes = true, variant = 0): string {
  const v = ((variant % 5) + 5) % 5
  const layout = LAYOUTS.find((l) => l.id === presetId) ?? LAYOUTS[8]
  const tokens = resolveTokens(colors)
  return hiRes
    ? layoutCss(layout, colors, tokens, 960, 640, v)
    : layoutCss(layout, colors, tokens, 192, 128, v)
}
