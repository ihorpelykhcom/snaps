/** OKLab perceptual color space helpers (Björn Ottosson). */

export type Lab = [number, number, number]

const SRGB_TO_LINEAR = new Float32Array(256)
for (let i = 0; i < 256; i++) {
  const c = i / 255
  SRGB_TO_LINEAR[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

const LUT_SIZE = 4096
const LINEAR_TO_SRGB = new Uint8ClampedArray(LUT_SIZE + 1)
for (let i = 0; i <= LUT_SIZE; i++) {
  const c = i / LUT_SIZE
  const v = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055
  LINEAR_TO_SRGB[i] = Math.round(v * 255)
}

export function rgbToOklab(r: number, g: number, b: number): Lab {
  const lr = SRGB_TO_LINEAR[r | 0]
  const lg = SRGB_TO_LINEAR[g | 0]
  const lb = SRGB_TO_LINEAR[b | 0]
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

function linToByte(c: number): number {
  if (c <= 0) return 0
  if (c >= 1) return 255
  return LINEAR_TO_SRGB[(c * LUT_SIZE) | 0]
}

/** Writes sRGB bytes for an OKLab color into `out` at `offset` (gamut-clipped). */
export function oklabToRgbInto(L: number, a: number, b: number, out: Uint8ClampedArray, offset: number): void {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  out[offset] = linToByte(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s)
  out[offset + 1] = linToByte(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s)
  out[offset + 2] = linToByte(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)
}

export function oklabToHex(lab: Lab): string {
  const buf = new Uint8ClampedArray(3)
  oklabToRgbInto(lab[0], lab[1], lab[2], buf, 0)
  return `#${Array.from(buf, (v) => v.toString(16).padStart(2, '0')).join('')}`
}

export function hexToOklab(hex: string): Lab {
  const clean = hex.replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const num = Number.parseInt(full, 16)
  if (Number.isNaN(num)) return [0.5, 0, 0]
  return rgbToOklab((num >> 16) & 255, (num >> 8) & 255, num & 255)
}

export function labDistance(x: Lab, y: Lab): number {
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2])
}

export function chroma(lab: Lab): number {
  return Math.hypot(lab[1], lab[2])
}

export function hueDistanceRad(a: Lab, b: Lab): number {
  const ha = Math.atan2(a[2], a[1])
  const hb = Math.atan2(b[2], b[1])
  const diff = Math.abs(ha - hb)
  return diff > Math.PI ? Math.PI * 2 - diff : diff
}

/** Shift lightness (and optionally scale chroma) while keeping the hue. */
export function shiftTone(lab: Lab, dL: number, chromaScale = 1): Lab {
  const L = Math.max(0.04, Math.min(0.985, lab[0] + dL))
  return [L, lab[1] * chromaScale, lab[2] * chromaScale]
}
