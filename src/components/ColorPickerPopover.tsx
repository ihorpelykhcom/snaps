import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Copy, Pipette } from 'lucide-react'

interface HSV {
  h: number
  s: number
  v: number
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim()
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0')
  const n = parseInt(full.slice(0, 6), 16)
  if (Number.isNaN(n)) return [255, 255, 255]
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((x) => clamp(Math.round(x), 0, 255).toString(16).padStart(2, '0'))
      .join('')
  )
}

function hexToHsv(hex: string): HSV {
  const [r0, g0, b0] = hexToRgb(hex)
  const r = r0 / 255
  const g = g0 / 255
  const b = b0 / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  let h = 0
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h = (h * 60 + 360) % 360
  }
  const s = max === 0 ? 0 : d / max
  return { h, s, v: max }
}

function hsvToHex({ h, s, v }: HSV): string {
  const c = v * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = v - c
  let r = 0, g = 0, b = 0
  if (h < 60) [r, g, b] = [c, x, 0]
  else if (h < 120) [r, g, b] = [x, c, 0]
  else if (h < 180) [r, g, b] = [0, c, x]
  else if (h < 240) [r, g, b] = [0, x, c]
  else if (h < 300) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255)
}

const QUICK_SWATCHES = ['#ffffff', '#e4e4e7', '#71717a', '#09090b', '#38bdf8', '#a78bfa', '#f472b6', '#fbbf24']

interface ColorPickerPopoverProps {
  value: string
  anchorRect: DOMRect
  onChange: (hex: string) => void
  onClose: () => void
}

export function ColorPickerPopover({ value, anchorRect, onChange, onClose }: ColorPickerPopoverProps) {
  const [hsv, setHsv] = useState<HSV>(() => hexToHsv(value))
  const [hexInput, setHexInput] = useState(value.toLowerCase())
  const [copied, setCopied] = useState(false)
  const fieldRef = useRef<HTMLDivElement>(null)
  const draggingRef = useRef(false)

  useEffect(() => {
    setHexInput(value.toLowerCase())
  }, [value])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const emitHsv = (next: HSV) => {
    setHsv(next)
    const hex = hsvToHex(next)
    setHexInput(hex)
    onChange(hex)
  }

  const updateFieldFromPointer = (clientX: number, clientY: number) => {
    const el = fieldRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const s = clamp((clientX - rect.left) / rect.width, 0, 1)
    const v = clamp(1 - (clientY - rect.top) / rect.height, 0, 1)
    emitHsv({ h: hsv.h, s, v })
  }

  const handleEyeDropper = async () => {
    const EyeDropperCtor = (window as unknown as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper
    if (!EyeDropperCtor) return
    try {
      const res = await new EyeDropperCtor().open()
      const hex = res.sRGBHex.toLowerCase()
      setHsv(hexToHsv(hex))
      setHexInput(hex)
      onChange(hex)
    } catch {
      // cancelled
    }
  }

  const handleHexChange = (raw: string) => {
    setHexInput(raw)
    const norm = raw.startsWith('#') ? raw : `#${raw}`
    if (/^#[0-9a-fA-F]{6}$/.test(norm)) {
      const hex = norm.toLowerCase()
      setHsv(hexToHsv(hex))
      onChange(hex)
    }
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value.toLowerCase())
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1400)
    } catch {
      // ignore
    }
  }

  const popW = 244
  const popH = 296
  const top = Math.min(Math.max(12, anchorRect.bottom + 8), window.innerHeight - popH - 12)
  const left = Math.min(Math.max(12, anchorRect.left), window.innerWidth - popW - 12)
  const hueColor = `hsl(${hsv.h}, 100%, 50%)`
  const hasEyeDropper = typeof window !== 'undefined' && 'EyeDropper' in window

  return createPortal(
    <>
      <div className="fixed inset-0 z-50" onClick={onClose} />
      <div
        role="dialog"
        aria-label="Color picker"
        onClick={(e) => e.stopPropagation()}
        style={{ top, left, width: popW }}
        className="fixed z-50 rounded-2xl border border-white/12 bg-[#141417]/95 p-3 shadow-[0_24px_64px_rgba(0,0,0,0.75)] ring-1 ring-inset ring-white/[0.04] backdrop-blur-xl"
      >
        {/* 2D Saturation / Brightness Field */}
        <div
          ref={fieldRef}
          onPointerDown={(e) => {
            draggingRef.current = true
            e.currentTarget.setPointerCapture(e.pointerId)
            updateFieldFromPointer(e.clientX, e.clientY)
          }}
          onPointerMove={(e) => {
            if (draggingRef.current) updateFieldFromPointer(e.clientX, e.clientY)
          }}
          onPointerUp={() => {
            draggingRef.current = false
          }}
          className="relative h-36 w-full cursor-crosshair overflow-hidden rounded-xl border border-white/10 touch-none"
          style={{
            background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${hueColor})`,
          }}
        >
          <div
            className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_1px_6px_rgba(0,0,0,0.7)]"
            style={{
              left: `${hsv.s * 100}%`,
              top: `${(1 - hsv.v) * 100}%`,
              backgroundColor: value,
            }}
          />
        </div>

        {/* Eyedropper + Preview + Hue Slider */}
        <div className="mt-3 flex items-center gap-2">
          {hasEyeDropper && (
            <button
              type="button"
              title="Pick color from screen"
              onClick={() => void handleEyeDropper()}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-neutral-300 transition-colors hover:bg-white/[0.12] hover:text-white"
            >
              <Pipette className="h-3.5 w-3.5" />
            </button>
          )}
          <div
            className="h-7 w-7 shrink-0 rounded-lg border border-white/15 shadow-inner"
            style={{ backgroundColor: value }}
          />
          <input
            type="range"
            min={0}
            max={360}
            value={Math.round(hsv.h)}
            aria-label="Hue"
            onChange={(e) => emitHsv({ h: Number(e.target.value), s: hsv.s, v: hsv.v })}
            className="h-2.5 flex-1 cursor-pointer appearance-none rounded-full"
            style={{
              background:
                'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
            }}
          />
        </div>

        {/* HEX Input + Copy */}
        <div className="mt-3 flex items-center gap-1.5">
          <input
            type="text"
            value={hexInput}
            aria-label="Hex color"
            onChange={(e) => handleHexChange(e.target.value)}
            className="h-8 min-w-0 flex-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 font-mono text-xs text-neutral-100 uppercase outline-none focus:border-white/35"
          />
          <button
            type="button"
            title="Copy HEX"
            onClick={() => void handleCopy()}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-neutral-300 transition-colors hover:bg-white/[0.12] hover:text-white"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        </div>

        {/* Quick Swatches */}
        <div className="mt-3 grid grid-cols-8 gap-1.5">
          {QUICK_SWATCHES.map((sw) => (
            <button
              key={sw}
              type="button"
              title={sw}
              onClick={() => {
                setHsv(hexToHsv(sw))
                setHexInput(sw)
                onChange(sw)
              }}
              className={`h-5 w-full rounded-md border transition-transform hover:scale-110 ${
                value.toLowerCase() === sw ? 'border-white ring-1 ring-white/40' : 'border-white/15'
              }`}
              style={{ backgroundColor: sw }}
            />
          ))}
        </div>
      </div>
    </>,
    document.body,
  )
}
