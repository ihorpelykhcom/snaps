import type { ReactNode } from 'react'
import type { CompositionLayout, DeviceItem } from '@/types/editor'
import { fitWidthPct, getBaseTargetHeight, getDeviceMetrics } from '@/utils/deviceLayout'

interface TrioCompositionProps {
  trio: [DeviceItem, DeviceItem, DeviceItem]
  layout: CompositionLayout
  stageAspect: number
  renderFrame: (dev: DeviceItem) => ReactNode
}

export function TrioComposition({
  trio,
  layout,
  stageAspect,
  renderFrame,
}: TrioCompositionProps) {
  const metrics = trio.map(getDeviceMetrics)

  if (layout === 'laptop-phone-side') {
    const gapPct = 2.8
    const rawWidths = metrics.map((m) =>
      fitWidthPct(getBaseTargetHeight(m.rank, 3), m.aspect, stageAspect, 56),
    )
    const total = rawWidths[0] + rawWidths[1] + rawWidths[2] + gapPct * 2
    const scale =
      total > 94 ? (94 - gapPct * 2) / (rawWidths[0] + rawWidths[1] + rawWidths[2]) : 1

    return (
      <div
        className="relative flex w-full items-end justify-center"
        style={{ gap: `${gapPct}%` }}
      >
        {trio.map((dev, idx) => (
          <div
            key={dev.id}
            className="shrink-0"
            style={{ width: `${(rawWidths[idx] * scale).toFixed(2)}%` }}
          >
            {renderFrame(dev)}
          </div>
        ))}
      </div>
    )
  }

  let heroIdx = 0
  for (let i = 1; i < 3; i++) {
    if (
      metrics[i].rank > metrics[heroIdx].rank ||
      (metrics[i].rank === metrics[heroIdx].rank && metrics[i].aspect > metrics[heroIdx].aspect)
    ) {
      heroIdx = i
    }
  }
  const backdrop = trio[heroIdx]
  const backdropM = metrics[heroIdx]
  const otherIndices = [0, 1, 2].filter((i) => i !== heroIdx)
  const frontA = trio[otherIndices[0]]
  const frontAM = metrics[otherIndices[0]]
  const frontB = trio[otherIndices[1]]
  const frontBM = metrics[otherIndices[1]]

  const allSameRank = metrics[0].rank === metrics[1].rank && metrics[1].rank === metrics[2].rank
  if (allSameRank) {
    const centerW = fitWidthPct(80, backdropM.aspect, stageAspect, 46)
    const sideAW = fitWidthPct(72, frontAM.aspect, stageAspect, 38)
    const sideBW = fitWidthPct(72, frontBM.aspect, stageAspect, 38)
    const combined = sideAW + centerW + sideBW - 10
    const scale = combined > 92 ? 92 / combined : 1
    return (
      <div className="relative flex w-full items-end justify-center">
        <div className="z-10 shrink-0 -mr-[4%]" style={{ width: `${(sideAW * scale).toFixed(2)}%` }}>
          {renderFrame(frontA)}
        </div>
        <div className="z-20 shrink-0" style={{ width: `${(centerW * scale).toFixed(2)}%` }}>
          {renderFrame(backdrop)}
        </div>
        <div className="z-10 shrink-0 -ml-[4%]" style={{ width: `${(sideBW * scale).toFixed(2)}%` }}>
          {renderFrame(frontB)}
        </div>
      </div>
    )
  }

  const backdropW = fitWidthPct(82, backdropM.aspect, stageAspect, 74)
  const frontAW = fitWidthPct(
    frontAM.rank === 1 ? 58 : 66,
    frontAM.aspect,
    stageAspect,
    frontAM.isPortrait ? 24 : 36,
  )
  const frontBW = fitWidthPct(
    frontBM.rank === 1 ? 58 : 66,
    frontBM.aspect,
    stageAspect,
    frontBM.isPortrait ? 26 : 38,
  )

  if (layout === 'phone-laptop-overlap') {
    return (
      <div className="relative flex w-[92%] items-end justify-end">
        <div style={{ width: `${backdropW.toFixed(2)}%` }}>{renderFrame(backdrop)}</div>
        <div
          className="absolute bottom-[1%] left-[12%] z-20"
          style={{ width: `${frontBW.toFixed(2)}%` }}
        >
          {renderFrame(frontB)}
        </div>
        <div
          className="absolute bottom-[0%] left-[0%] z-30"
          style={{ width: `${frontAW.toFixed(2)}%` }}
        >
          {renderFrame(frontA)}
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex w-[92%] items-end justify-center">
      <div style={{ width: `${backdropW.toFixed(2)}%` }}>{renderFrame(backdrop)}</div>
      <div
        className="absolute bottom-[0%] left-[0%] z-20"
        style={{ width: `${frontBW.toFixed(2)}%` }}
      >
        {renderFrame(frontB)}
      </div>
      <div
        className="absolute right-[0%] bottom-[0%] z-30"
        style={{ width: `${frontAW.toFixed(2)}%` }}
      >
        {renderFrame(frontA)}
      </div>
    </div>
  )
}
