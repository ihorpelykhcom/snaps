import { useRef } from 'react'

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

interface ScrubSliderProps {
  label: string
  value: number
  min: number
  max: number
  suffix?: string
  onChange: (value: number) => void
}

export function ScrubSlider({
  label,
  value,
  min,
  max,
  suffix = '',
  onChange,
}: ScrubSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const pct = clamp(((value - min) / (max - min)) * 100, 0, 100)

  const updateFromClientX = (clientX: number) => {
    const el = trackRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const ratio = clamp((clientX - rect.left) / rect.width, 0, 1)
    onChange(Math.round(min + ratio * (max - min)))
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 1
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault()
      onChange(clamp(value - step, min, max))
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault()
      onChange(clamp(value + step, min, max))
    } else if (e.key === 'Home') {
      e.preventDefault()
      onChange(min)
    } else if (e.key === 'End') {
      e.preventDefault()
      onChange(max)
    }
  }

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      onKeyDown={handleKeyDown}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        updateFromClientX(e.clientX)
      }}
      onPointerMove={(e) => {
        if (e.buttons !== 1) return
        updateFromClientX(e.clientX)
      }}
      className="relative flex h-9 w-full cursor-ew-resize items-center justify-between overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.04] px-3 select-none focus:border-white/40 focus:outline-none focus:ring-1 focus:ring-white/30"
    >
      <div
        className="pointer-events-none absolute inset-y-0 left-0 bg-white/[0.09]"
        style={{ width: `${pct}%` }}
      />
      <div
        className="pointer-events-none absolute top-2 bottom-2 w-0.5 rounded-full bg-white/75"
        style={{ left: `calc(${pct}% - 1px)` }}
      />
      <span className="relative z-10 text-xs font-medium text-neutral-400">{label}</span>
      <span className="relative z-10 font-mono text-xs text-neutral-200">
        {value}
        {suffix}
      </span>
    </div>
  )
}
