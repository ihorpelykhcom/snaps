import type { CSSProperties, MouseEvent, ReactNode } from 'react'
import type { DeviceItem } from '@/types/editor'

interface VirtualDeviceFrameProps {
  device: DeviceItem
  shadow: string
  wrapperClass: string
  onClick?: (e: MouseEvent) => void
  renderScreen: (label: string) => ReactNode
}

export function VirtualDeviceFrame({
  device,
  shadow,
  wrapperClass,
  onClick,
  renderScreen,
}: VirtualDeviceFrameProps) {
  if (device.modelId === 'virtual-browser') {
    const isLight = device.variantId === 'light'
    return (
      <div
        onClick={onClick}
        className={`${wrapperClass} w-full overflow-hidden`}
        style={{
          borderRadius: `${device.borderRadius}px`,
          boxShadow: shadow,
          border: isLight ? '1px solid rgba(0,0,0,0.12)' : '1px solid rgba(255,255,255,0.12)',
        }}
      >
        <div
          className={`flex items-center gap-2 px-3.5 py-2.5 ${
            isLight
              ? 'border-b border-black/10 bg-neutral-100 text-neutral-500'
              : 'border-b border-white/10 bg-neutral-900 text-neutral-400'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </div>
          <div
            className={`mx-auto flex h-5 w-1/2 max-w-[220px] items-center justify-center rounded-md text-[10px] ${
              isLight ? 'bg-black/[0.05]' : 'bg-white/[0.06]'
            }`}
          >
            snaps.ihorpelykh.com
          </div>
          <div className="w-10" />
        </div>
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-neutral-950">
          {renderScreen('Browser Window')}
        </div>
      </div>
    )
  }

  const cleanStyle: CSSProperties = {
    borderRadius: device.variantId === 'sharp' ? '0px' : `${device.borderRadius}px`,
    boxShadow: shadow,
    border: '1px solid rgba(255,255,255,0.12)',
  }

  return (
    <div onClick={onClick} className={`${wrapperClass} w-full overflow-hidden`} style={cleanStyle}>
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-neutral-950">
        {renderScreen('Screenshot')}
      </div>
    </div>
  )
}
