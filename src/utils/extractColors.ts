import { DEFAULT_MAGIC_COLORS } from './magicPresets'
import { chroma, hueDistanceRad, type Lab, labDistance, oklabToHex, rgbToOklab, shiftTone } from './oklab'

export { buildMagicPresets, DEFAULT_MAGIC_COLORS, getMagicBackgroundCss, type MagicPreset } from './magicPresets'

interface Cluster {
  lab: Lab
  share: number
}

function mulberry32(seed: number) {
  let t = seed
  return () => {
    t = (t + 0x6d2b79f5) | 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Picks a vivid representative color from a chromatic cluster (weighted by chroma^1.5)
 * so anti-aliased edge pixels don't wash out real brand/illustration colors.
 */
function pickVividCenter(members: Lab[]): Lab {
  let wSum = 0
  let L = 0
  let a = 0
  let b = 0
  for (const p of members) {
    const c = chroma(p)
    const w = 0.2 + c * c * 18
    wSum += w
    L += p[0] * w
    a += p[1] * w
    b += p[2] * w
  }
  return wSum > 0 ? [L / wSum, a / wSum, b / wSum] : members[0]
}

/** Deterministic k-means++ in OKLab. Returns clusters sorted by pixel share (largest first). */
function kMeans(
  pixels: Lab[],
  k: number,
  iterations = 12,
  mergeThreshold = 0.045,
  vividCenter = false,
): Cluster[] {
  if (pixels.length === 0) return []
  const rand = mulberry32(42)
  const centers: Lab[] = [pixels[Math.floor(rand() * pixels.length)]]
  const dist = new Float64Array(pixels.length)

  while (centers.length < k) {
    let total = 0
    for (let i = 0; i < pixels.length; i++) {
      let best = Infinity
      for (const c of centers) best = Math.min(best, labDistance(pixels[i], c) ** 2)
      dist[i] = best
      total += best
    }
    if (total === 0) break
    let target = rand() * total
    let idx = 0
    while (idx < pixels.length - 1 && (target -= dist[idx]) > 0) idx++
    centers.push(pixels[idx])
  }

  const assign = new Int32Array(pixels.length)
  for (let it = 0; it < iterations; it++) {
    const sums = centers.map(() => [0, 0, 0, 0])
    for (let i = 0; i < pixels.length; i++) {
      let best = 0
      let bestD = Infinity
      for (let c = 0; c < centers.length; c++) {
        const d = labDistance(pixels[i], centers[c])
        if (d < bestD) {
          bestD = d
          best = c
        }
      }
      assign[i] = best
      const s = sums[best]
      s[0] += pixels[i][0]
      s[1] += pixels[i][1]
      s[2] += pixels[i][2]
      s[3]++
    }
    for (let c = 0; c < centers.length; c++) {
      const s = sums[c]
      if (s[3] > 0) centers[c] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]
    }
  }

  const grouped: Lab[][] = centers.map(() => [])
  for (let i = 0; i < pixels.length; i++) grouped[assign[i]].push(pixels[i])

  const merged: Cluster[] = []
  centers
    .map((lab, i) => ({
      lab: vividCenter && grouped[i].length > 0 ? pickVividCenter(grouped[i]) : lab,
      share: grouped[i].length / pixels.length,
    }))
    .sort((a, b) => b.share - a.share)
    .forEach((cl) => {
      const twin = merged.find((m) => labDistance(m.lab, cl.lab) < mergeThreshold)
      if (twin) twin.share += cl.share
      else if (cl.share > 0) merged.push({ ...cl })
    })
  return merged.sort((a, b) => b.share - a.share)
}

function readPixels(img: HTMLImageElement): Lab[] {
  const maxSide = 140
  const scale = maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
  const w = Math.max(8, Math.round((img.naturalWidth || maxSide) * scale))
  const h = Math.max(8, Math.round((img.naturalHeight || maxSide) * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return []
  ctx.drawImage(img, 0, 0, w, h)
  const { data } = ctx.getImageData(0, 0, w, h)
  const out: Lab[] = []
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue
    out.push(rgbToOklab(data[i], data[i + 1], data[i + 2]))
  }
  return out
}

/**
 * Palette = 8 real colors from the screenshot:
 *  - [0] dominant: largest area surface (~50% of background)
 *  - [1..7] up to 7 vivid, distinct colors found on the site (buttons, illustrations, cards, dark inks)
 *    with zero artificial lightening so swatches match the exact UI colors!
 */
export function paletteFromPixels(pixels: Lab[]): string[] {
  const allClusters = kMeans(pixels, 6)
  if (allClusters.length === 0) return [...DEFAULT_MAGIC_COLORS]

  const dominant = allClusters[0].lab
  const chromaticPixels = pixels.filter((p) => chroma(p) >= 0.04)
  const chromaticRatio = chromaticPixels.length / Math.max(1, pixels.length)

  const accents: Lab[] = []
  // Include large neutral surface clusters (e.g. charcoal/silver interior photos on dark sites)
  const neutralCandidates = allClusters
    .slice(1)
    .filter((c) => c.share >= 0.06 && chroma(c.lab) < 0.045 && labDistance(c.lab, dominant) >= 0.14)

  if (chromaticRatio >= 0.004) {
    const chromaClusters = kMeans(chromaticPixels, 12, 12, 0.05, true)
      .map((c) => ({
        lab: c.lab,
        globalShare: c.share * chromaticRatio,
        score: Math.sqrt(c.share * chromaticRatio) * (0.25 + chroma(c.lab) * 4.5),
      }))
      .filter((c) => c.globalShare >= 0.0012)
      .sort((a, b) => b.score - a.score)

    // 1) Pick primary brand color (most prominent chromatic cluster)
    const first = chromaClusters.find((c) => labDistance(c.lab, dominant) >= 0.07)
    if (first) accents.push(first.lab)

    // If the site is mostly neutral + 1 brand color (e.g. dark/silver interior + red CTA),
    // promote prominent neutral tones before repeating similar chromatic hues
    for (const nc of neutralCandidates) {
      if (accents.length >= 3) break
      if (accents.some((a) => labDistance(a, nc.lab) < 0.12)) continue
      const hasDistinctChroma = chromaClusters.some(
        (c) =>
          c.globalShare >= 0.015 &&
          labDistance(c.lab, dominant) >= 0.1 &&
          accents.every((a) => hueDistanceRad(a, c.lab) >= 0.9),
      )
      if (!hasDistinctChroma) accents.push(nc.lab)
    }

    // 2) Pick remaining distinct colors, rewarding hue diversity
    while (accents.length < 7) {
      let bestCand: (typeof chromaClusters)[number] | null = null
      let bestScore = -1
      for (const c of chromaClusters) {
        if (labDistance(c.lab, dominant) < 0.07) continue
        if (accents.some((a) => labDistance(a, c.lab) < 0.075)) continue
        const minHueDist = accents.reduce((m, a) => Math.min(m, hueDistanceRad(a, c.lab)), Math.PI)
        const diversityBoost = 0.75 + (minHueDist / Math.PI) * 1.65
        const s = c.score * diversityBoost
        if (s > bestScore) {
          bestScore = s
          bestCand = c
        }
      }
      if (!bestCand) break
      accents.push(bestCand.lab)
    }
  }

  // Add distinct neutral/dark surface clusters if we still have < 7 accents
  for (const c of allClusters.slice(1)) {
    if (accents.length >= 7) break
    if (c.share < 0.01 || labDistance(c.lab, dominant) < 0.08) continue
    if (accents.some((a) => labDistance(a, c.lab) < 0.08)) continue
    accents.push(c.lab)
  }

  // Fill any remaining slots with harmonious shades of the strongest color (for monochrome sites)
  const toneSource = accents[0] ?? dominant
  const dir = toneSource[0] > 0.6 ? -1 : 1
  const fillers: Lab[] = [
    shiftTone(toneSource, dir * 0.14, 1.05),
    shiftTone(toneSource, dir * 0.28, 0.9),
    shiftTone(dominant, dir * 0.08, 1),
    shiftTone(dominant, dir * 0.18, 1),
    shiftTone(toneSource, -dir * 0.12, 0.95),
    shiftTone(dominant, dir * 0.26, 1),
    shiftTone(toneSource, dir * 0.36, 0.85),
  ]
  for (const f of fillers) {
    if (accents.length >= 7) break
    accents.push(f)
  }

  return [dominant, ...accents.slice(0, 7)].map(oklabToHex)
}

export async function extractColorsFromImage(imageUrl: string): Promise<string[]> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        resolve(paletteFromPixels(readPixels(img)))
      } catch {
        resolve([...DEFAULT_MAGIC_COLORS])
      }
    }
    img.onerror = () => resolve([...DEFAULT_MAGIC_COLORS])
    img.src = imageUrl
  })
}
