import type { CompositionLayout, DeviceItem } from '@/types/editor'
import { fitWidthPct, getBaseTargetHeight, getDeviceMetrics } from '@/utils/deviceLayout'
import { DeviceFrame } from './DeviceFrame'
import { TrioComposition } from './TrioComposition'

interface DeviceCompositionProps {
  visibleDevices: DeviceItem[]
  selectedDeviceId: string
  layout: CompositionLayout
  stageAspect: number
  interactive: boolean
  onSelectDevice?: (id: string) => void
  onUploadForDevice?: (id: string) => void
  onDropImageForDevice?: (id: string, file: File) => void
}

export function DeviceComposition({
  visibleDevices,
  selectedDeviceId,
  layout,
  stageAspect,
  interactive,
  onSelectDevice,
  onUploadForDevice,
  onDropImageForDevice,
}: DeviceCompositionProps) {
  if (visibleDevices.length === 0) return null

  const isSingle = layout === 'single' || visibleDevices.length === 1
  const isTrio = !isSingle && visibleDevices.length >= 3
  const isDual = !isSingle && visibleDevices.length === 2

  const primaryDevice = isSingle
    ? (visibleDevices.find((d) => d.id === selectedDeviceId) ?? visibleDevices[0])
    : visibleDevices[0]
  const secondaryDevice = visibleDevices[1]
  const tertiaryDevice = visibleDevices[2]

  const renderFrame = (dev: DeviceItem) => (
    <DeviceFrame
      device={dev}
      isSelected={interactive && selectedDeviceId === dev.id}
      interactive={interactive}
      onSelect={() => onSelectDevice?.(dev.id)}
      onUploadClick={() => onUploadForDevice?.(dev.id)}
      onDropImage={(file) => onDropImageForDevice?.(dev.id, file)}
    />
  )

  if (isSingle && primaryDevice) {
    const m = getDeviceMetrics(primaryDevice)
    const targetH = getBaseTargetHeight(m.rank, 1)
    const maxW = m.rank === 0 ? 58 : m.isPortrait ? 78 : 88
    const widthPct = fitWidthPct(targetH, m.aspect, stageAspect, maxW)
    return (
      <div
        className="relative flex items-center justify-center"
        style={{ width: `${widthPct.toFixed(2)}%` }}
      >
        {renderFrame(primaryDevice)}
      </div>
    )
  }

  if (isTrio && primaryDevice && secondaryDevice && tertiaryDevice) {
    return (
      <TrioComposition
        trio={[primaryDevice, secondaryDevice, tertiaryDevice]}
        layout={layout}
        stageAspect={stageAspect}
        renderFrame={renderFrame}
      />
    )
  }

  if (isDual && primaryDevice && secondaryDevice) {
    const m1 = getDeviceMetrics(primaryDevice)
    const m2 = getDeviceMetrics(secondaryDevice)

    if (layout === 'laptop-phone-side') {
      const gapPct = 3.5
      const rawW1 = fitWidthPct(getBaseTargetHeight(m1.rank, 2), m1.aspect, stageAspect, 72)
      const rawW2 = fitWidthPct(getBaseTargetHeight(m2.rank, 2), m2.aspect, stageAspect, 72)
      const total = rawW1 + rawW2 + gapPct
      const scale = total > 92 ? (92 - gapPct) / (rawW1 + rawW2) : 1

      return (
        <div
          className="relative flex w-full items-end justify-center"
          style={{ gap: `${gapPct}%` }}
        >
          <div className="shrink-0" style={{ width: `${(rawW1 * scale).toFixed(2)}%` }}>
            {renderFrame(primaryDevice)}
          </div>
          <div className="shrink-0" style={{ width: `${(rawW2 * scale).toFixed(2)}%` }}>
            {renderFrame(secondaryDevice)}
          </div>
        </div>
      )
    }

    if (m1.rank === m2.rank) {
      const rawW1 = fitWidthPct(80, m1.aspect, stageAspect, 54)
      const rawW2 = fitWidthPct(80, m2.aspect, stageAspect, 54)
      const overlapPct = m1.isPortrait && m2.isPortrait ? 5 : 8
      const combined = rawW1 + rawW2 - overlapPct
      const scale = combined > 90 ? 90 / combined : 1
      const frontFirst = layout === 'phone-laptop-overlap'

      return (
        <div className="relative flex w-full items-end justify-center">
          <div
            className={frontFirst ? 'z-20 shrink-0' : 'z-10 shrink-0'}
            style={{ width: `${(rawW1 * scale).toFixed(2)}%` }}
          >
            {renderFrame(primaryDevice)}
          </div>
          <div
            className={frontFirst ? 'z-10 shrink-0' : 'z-20 shrink-0'}
            style={{
              width: `${(rawW2 * scale).toFixed(2)}%`,
              marginLeft: `-${overlapPct}%`,
            }}
          >
            {renderFrame(secondaryDevice)}
          </div>
        </div>
      )
    }

    const firstIsSmaller = m1.rank < m2.rank
    const backdrop = firstIsSmaller ? secondaryDevice : primaryDevice
    const backdropM = firstIsSmaller ? m2 : m1
    const front = firstIsSmaller ? primaryDevice : secondaryDevice
    const frontM = firstIsSmaller ? m1 : m2

    // Anchor front device directly to backdrop so overlap stays locked at any aspect ratio or with Text enabled
    const relFrontPct = frontM.rank === 0 ? 22 : frontM.rank === 1 ? 30 : 44
    const overhangPct = frontM.isPortrait ? 12 : 16
    const totalGroupWidthFactor = 1 + overhangPct / 100
    const backdropW = fitWidthPct(
      88,
      backdropM.aspect,
      stageAspect,
      86 / totalGroupWidthFactor,
    )
    const frontOnLeft = layout === 'phone-laptop-overlap' ? !firstIsSmaller : firstIsSmaller

    return (
      <div className="relative flex w-full items-end justify-center">
        <div
          className="relative"
          style={{
            width: `${backdropW.toFixed(2)}%`,
            transform: `translateX(${frontOnLeft ? overhangPct / 2 : -overhangPct / 2}%)`,
          }}
        >
          {renderFrame(backdrop)}
          <div
            className="absolute -bottom-[1.5%] z-20"
            style={{
              width: `${relFrontPct}%`,
              ...(frontOnLeft ? { left: `-${overhangPct}%` } : { right: `-${overhangPct}%` }),
            }}
          >
            {renderFrame(front)}
          </div>
        </div>
      </div>
    )
  }

  return null
}
