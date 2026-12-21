import { findCatalogModel, findCatalogVariant } from '@/data/presets'
import type { DeviceItem } from '@/types/editor'

export type DeviceRank = 0 | 1 | 2 | 3

export interface DeviceMetrics {
  rank: DeviceRank
  aspect: number
  isPortrait: boolean
}

export function getDeviceMetrics(device: DeviceItem): DeviceMetrics {
  const model = findCatalogModel(device.modelId)
  const variant = findCatalogVariant(device.modelId, device.variantId)

  const aspect =
    variant && variant.height > 0
      ? variant.width / variant.height
      : model && model.height > 0
        ? model.width / model.height
        : 16 / 10

  const isPortrait = model ? model.isPortrait : aspect < 0.95
  const cat = (model?.category ?? '').toLowerCase()

  let rank: DeviceRank = 3
  if (cat.includes('watch')) {
    rank = 0
  } else if (cat.includes('phone') || cat === 'ios') {
    rank = 1
  } else if (cat.includes('tablet') || cat === 'ipados') {
    rank = 2
  } else {
    rank = 3
  }

  return { rank, aspect, isPortrait }
}

/**
 * Computes width in % of the canvas inner box so a device fits both
 * the target height % and the maximum width % without ever overflowing.
 */
export function fitWidthPct(
  targetHeightPct: number,
  deviceAspect: number,
  canvasAspect: number,
  maxWidthPct: number,
): number {
  const safeCanvasAspect = Math.max(0.25, canvasAspect)
  const safeDeviceAspect = Math.max(0.25, deviceAspect)
  const widthForTargetHeight = targetHeightPct * (safeDeviceAspect / safeCanvasAspect)
  return Math.max(8, Math.min(maxWidthPct, widthForTargetHeight))
}

export function getBaseTargetHeight(rank: DeviceRank, count: 1 | 2 | 3): number {
  if (count === 1) {
    if (rank === 0) return 62
    if (rank === 1) return 86
    if (rank === 2) return 86
    return 88
  }
  if (count === 2) {
    if (rank === 0) return 44
    if (rank === 1) return 66
    if (rank === 2) return 76
    return 84
  }
  // count === 3
  if (rank === 0) return 40
  if (rank === 1) return 60
  if (rank === 2) return 70
  return 80
}

/**
 * Picks the screenshot URL from the largest visible device (Desktop/Laptop > Tablet > Phone > Watch).
 */
export function pickPrimaryPaletteImageUrl(devices: DeviceItem[]): string | null {
  const candidates = devices.filter((d) => d.visible && Boolean(d.imageUrl))
  if (candidates.length === 0) return null

  let best = candidates[0]
  let bestMetrics = getDeviceMetrics(best)

  for (let i = 1; i < candidates.length; i++) {
    const m = getDeviceMetrics(candidates[i])
    if (m.rank > bestMetrics.rank || (m.rank === bestMetrics.rank && m.aspect > bestMetrics.aspect)) {
      best = candidates[i]
      bestMetrics = m
    }
  }
  return best.imageUrl
}
