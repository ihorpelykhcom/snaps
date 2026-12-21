import { useEffect, useState } from 'react'
import {
  AppWindow,
  AtSign,
  Camera,
  Globe,
  Pin,
  Play,
  X,
} from 'lucide-react'
import {
  PLATFORM_RATIO_GROUPS,
  STANDARD_RATIOS,
  type PlatformRatioGroup,
} from '@/data/presets'
import type { CanvasSizeConfig } from '@/types/editor'

interface CanvasSizePopoverProps {
  canvasSize: CanvasSizeConfig
  onSelect: (size: CanvasSizeConfig) => void
  onClose: () => void
}

function PlatformIcon({
  id,
  className = 'h-4 w-4',
}: {
  id: PlatformRatioGroup['id']
  className?: string
}) {
  switch (id) {
    case 'instagram':
      return <Camera className={`${className} text-pink-500`} />
    case 'twitter':
      return <AtSign className={`${className} text-sky-400`} />
    case 'youtube':
      return <Play className={`${className} text-red-500`} />
    case 'pinterest':
      return <Pin className={`${className} text-rose-500`} />
    case 'dribbble':
      return <Globe className={`${className} text-pink-400`} />
    case 'appstore':
      return <AppWindow className={`${className} text-blue-500`} />
  }
}

function getPreviewBoxSize(width: number, height: number): { w: number; h: number } {
  const maxW = 74
  const maxH = 74
  const r = width / height
  if (r >= 1) {
    const w = maxW
    const h = Math.max(22, Math.round(w / r))
    return { w, h }
  }
  const h = maxH
  const w = Math.max(28, Math.round(h * r))
  return { w, h }
}

export function CanvasSizePopover({
  canvasSize,
  onSelect,
  onClose,
}: CanvasSizePopoverProps) {
  const [customW, setCustomW] = useState(String(canvasSize.width))
  const [customH, setCustomH] = useState(String(canvasSize.height))

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const applyCustomSize = (closeAfter = false) => {
    const w = Math.max(200, Math.min(8000, Number.parseInt(customW, 10) || canvasSize.width))
    const h = Math.max(200, Math.min(8000, Number.parseInt(customH, 10) || canvasSize.height))
    setCustomW(String(w))
    setCustomH(String(h))
    if (w !== canvasSize.width || h !== canvasSize.height) {
      onSelect({
        id: `custom-${w}x${h}`,
        label: `${w}×${h}`,
        width: w,
        height: h,
      })
    }
    if (closeAfter) onClose()
  }

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />

      <div className="absolute bottom-16 left-1/2 z-50 flex max-h-[68vh] w-[320px] -translate-x-1/2 flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#141416] shadow-[0_24px_80px_rgba(0,0,0,0.8)]">
        {/* Sticky Custom Width × Height Bar */}
        <div className="flex items-center gap-2 border-b border-white/[0.08] p-3">
          <input
            type="number"
            aria-label="Canvas width"
            min={200}
            max={8000}
            value={customW}
            onChange={(e) => setCustomW(e.target.value)}
            onBlur={() => applyCustomSize(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') applyCustomSize(true)
            }}
            className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-2.5 py-2 text-center text-sm font-medium text-neutral-100 outline-none focus:border-white/35 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <X className="h-3.5 w-3.5 shrink-0 text-neutral-500" />
          <input
            type="number"
            aria-label="Canvas height"
            min={200}
            max={8000}
            value={customH}
            onChange={(e) => setCustomH(e.target.value)}
            onBlur={() => applyCustomSize(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') applyCustomSize(true)
            }}
            className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-2.5 py-2 text-center text-sm font-medium text-neutral-100 outline-none focus:border-white/35 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
        </div>

        {/* Scrollable Ratios & Platform Presets */}
        <div className="flex-1 space-y-5 overflow-y-auto p-3.5">
          {/* Standard 3x3 Visual Aspect Ratio Grid */}
          <div className="grid grid-cols-3 gap-x-2 gap-y-4">
            {STANDARD_RATIOS.map((item) => {
              const active = canvasSize.id === item.id
              const { w, h } = getPreviewBoxSize(item.width, item.height)
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item)
                    onClose()
                  }}
                  className="group flex flex-col items-center justify-end gap-2"
                >
                  <div className="flex h-[76px] w-full items-center justify-center">
                    <div
                      className={`rounded-xl border transition-colors ${
                        active
                          ? 'border-white bg-white/[0.1] ring-1 ring-white/40'
                          : 'border-white/12 bg-white/[0.05] group-hover:border-white/30 group-hover:bg-white/[0.09]'
                      }`}
                      style={{ width: `${w}px`, height: `${h}px` }}
                    />
                  </div>
                  <span
                    className={`text-[11px] font-medium ${
                      active ? 'text-white' : 'text-neutral-400 group-hover:text-neutral-200'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Platform Preset Sections */}
          {PLATFORM_RATIO_GROUPS.map((group) => (
            <div key={group.id} className="border-t border-white/[0.07] pt-4">
              <div className="mb-3 flex items-center gap-2">
                <PlatformIcon id={group.id} className="h-4 w-4" />
                <span className="text-sm font-semibold tracking-tight text-neutral-100">
                  {group.name}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-x-2 gap-y-4">
                {group.items.map((item) => {
                  const active = canvasSize.id === item.id
                  const { w, h } = getPreviewBoxSize(item.width, item.height)
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelect(item)
                        onClose()
                      }}
                      className="group flex flex-col items-center justify-end gap-1.5"
                    >
                      <div className="flex h-[76px] w-full items-center justify-center">
                        <div
                          className={`flex items-center justify-center rounded-xl border transition-colors ${
                            active
                              ? 'border-white bg-white/[0.1] ring-1 ring-white/40'
                              : 'border-white/12 bg-white/[0.05] group-hover:border-white/30 group-hover:bg-white/[0.09]'
                          }`}
                          style={{ width: `${w}px`, height: `${h}px` }}
                        >
                          <PlatformIcon id={group.id} className="h-4 w-4" />
                        </div>
                      </div>
                      <div className="text-center leading-tight">
                        <div
                          className={`max-w-[92px] truncate text-[11px] font-medium ${
                            active
                              ? 'text-white'
                              : 'text-neutral-200 group-hover:text-white'
                          }`}
                        >
                          {item.label}
                        </div>
                        <div className="mt-0.5 text-[10px] text-neutral-500">
                          {item.ratioText}
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
