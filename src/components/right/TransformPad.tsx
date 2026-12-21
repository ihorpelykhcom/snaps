import { useRef, useState } from 'react'
import { Globe, RotateCcw, SlidersHorizontal, ZoomIn } from 'lucide-react'
import { SceneCanvas } from '@/components/canvas/CanvasStage'
import type { EditorState, TransformConfig } from '@/types/editor'
import { ScrubSlider } from './ScrubSlider'

interface TransformPadProps {
  state: EditorState
  onUpdateTransform: (patch: Partial<TransformConfig>) => void
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

export function TransformPad({ state, onUpdateTransform }: TransformPadProps) {
  const [mode, setMode] = useState<'zoom' | 'tilt'>('zoom')
  const [showSliders, setShowSliders] = useState(false)
  const padRef = useRef<HTMLDivElement>(null)

  const { zoom, offsetX, offsetY, tiltX, tiltY, tiltZ } = state.transform

  const isZoomModified = zoom !== 100 || offsetX !== 0 || offsetY !== 0
  const isTiltModified = tiltX !== 0 || tiltY !== 0 || tiltZ !== 0

  const handlePadPointer = (clientX: number, clientY: number) => {
    const el = padRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const nx = clamp((clientX - rect.left) / rect.width, 0, 1) // 0..1
    const ny = clamp((clientY - rect.top) / rect.height, 0, 1) // 0..1

    if (mode === 'zoom') {
      const nextX = Math.round((nx - 0.5) * 70) // -35..35
      const nextY = Math.round((ny - 0.5) * 70) // -35..35
      onUpdateTransform({ offsetX: nextX, offsetY: nextY })
    } else {
      const nextTiltY = Math.round((nx - 0.5) * 50) // -25..25
      const nextTiltX = Math.round((0.5 - ny) * 50) // -25..25
      onUpdateTransform({ tiltX: nextTiltX, tiltY: nextTiltY })
    }
  }

  const handleResetCurrent = () => {
    if (mode === 'zoom') {
      onUpdateTransform({ zoom: 100, offsetX: 0, offsetY: 0 })
    } else {
      onUpdateTransform({ tiltX: 0, tiltY: 0, tiltZ: 0 })
    }
  }

  // Handle dot position inside the pad (percentage)
  const handleLeftPct =
    mode === 'zoom'
      ? clamp(50 + (offsetX / 70) * 100, 10, 90)
      : clamp(50 + (tiltY / 50) * 100, 10, 90)

  const handleTopPct =
    mode === 'zoom'
      ? clamp(50 + (offsetY / 70) * 100, 10, 90)
      : clamp(50 - (tiltX / 50) * 100, 10, 90)

  return (
    <div className="space-y-2.5">
      {/* Top Pill Switcher + Fine-Tune Toggle */}
      <div className="flex items-center gap-1.5">
        <div className="flex flex-1 items-center gap-1 rounded-full border border-white/[0.07] bg-white/[0.03] p-1">
          <button
            type="button"
            onClick={() => setMode('zoom')}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-medium transition-colors ${
              mode === 'zoom'
                ? 'bg-white/[0.12] text-white'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <ZoomIn className="h-3.5 w-3.5" />
            <span>Zoom</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('tilt')}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-medium transition-colors ${
              mode === 'tilt'
                ? 'bg-white/[0.12] text-white'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            <span>Tilt</span>
          </button>
        </div>

        <button
          type="button"
          title="Toggle numeric sliders"
          onClick={() => setShowSliders((v) => !v)}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
            showSliders
              ? 'border-white/30 bg-white/[0.14] text-white'
              : 'border-white/[0.07] bg-white/[0.04] text-neutral-400 hover:bg-white/[0.09] hover:text-white'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Interactive 2D Preview Drag Pad */}
      <div
        ref={padRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          handlePadPointer(e.clientX, e.clientY)
        }}
        onPointerMove={(e) => {
          if (e.buttons !== 1) return
          handlePadPointer(e.clientX, e.clientY)
        }}
        onDoubleClick={handleResetCurrent}
        title={
          mode === 'zoom'
            ? 'Drag to move position · Double-click to reset'
            : 'Drag to tilt in 3D · Double-click to reset'
        }
        className="relative aspect-[3/2] w-full cursor-grab overflow-hidden rounded-2xl border border-white/[0.09] bg-neutral-900 active:cursor-grabbing"
      >
        {/* Live mini-scene preview */}
        <div className="pointer-events-none h-full w-full">
          <SceneCanvas state={state} />
        </div>

        {/* Subtle inner frame vignette like Shots.so */}
        <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/10" />

        {/* Subtle center crosshair dot */}
        <div className="pointer-events-none absolute top-1/2 left-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/35" />

        {/* Translucent circular drag handle */}
        <div
          className="pointer-events-none absolute h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/60 bg-white/75 shadow-[0_4px_16px_rgba(0,0,0,0.45)] backdrop-blur-sm"
          style={{
            left: `${handleLeftPct}%`,
            top: `${handleTopPct}%`,
          }}
        />

        {/* Bottom-left circular Reset button */}
        <button
          type="button"
          title={mode === 'zoom' ? 'Reset position & zoom' : 'Reset 3D tilt'}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            handleResetCurrent()
          }}
          className={`absolute bottom-2 left-2 z-20 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 backdrop-blur-md transition-colors ${
            (mode === 'zoom' ? isZoomModified : isTiltModified)
              ? 'bg-black/60 text-white hover:bg-black/80'
              : 'bg-black/35 text-white/60 hover:bg-black/60 hover:text-white'
          }`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Primary Sleek Scrubber Bar */}
      {mode === 'zoom' ? (
        <ScrubSlider
          label="Zoom"
          value={zoom}
          min={50}
          max={145}
          suffix="%"
          onChange={(v) => onUpdateTransform({ zoom: v })}
        />
      ) : (
        <ScrubSlider
          label="Rotate"
          value={tiltZ}
          min={-15}
          max={15}
          suffix="°"
          onChange={(v) => onUpdateTransform({ tiltZ: v })}
        />
      )}

      {/* Optional Fine-Tune Numeric Sliders */}
      {showSliders && (
        <div className="space-y-1.5 pt-0.5">
          {mode === 'zoom' ? (
            <>
              <ScrubSlider
                label="Pos X"
                value={offsetX}
                min={-35}
                max={35}
                suffix="%"
                onChange={(v) => onUpdateTransform({ offsetX: v })}
              />
              <ScrubSlider
                label="Pos Y"
                value={offsetY}
                min={-35}
                max={35}
                suffix="%"
                onChange={(v) => onUpdateTransform({ offsetY: v })}
              />
            </>
          ) : (
            <>
              <ScrubSlider
                label="Tilt X"
                value={tiltX}
                min={-25}
                max={25}
                suffix="°"
                onChange={(v) => onUpdateTransform({ tiltX: v })}
              />
              <ScrubSlider
                label="Tilt Y"
                value={tiltY}
                min={-25}
                max={25}
                suffix="°"
                onChange={(v) => onUpdateTransform({ tiltY: v })}
              />
            </>
          )}
        </div>
      )}
    </div>
  )
}
