import { useState } from 'react'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { ColorPickerPopover } from '@/components/ColorPickerPopover'
import type { TextAlign, TextConfig, TextPosition } from '@/types/editor'

interface TextPanelProps {
  text: TextConfig
  onUpdateText: (patch: Partial<TextConfig>) => void
}

const POSITIONS: { id: TextPosition; label: string }[] = [
  { id: 'left', label: 'Left' },
  { id: 'top', label: 'Top' },
  { id: 'right', label: 'Right' },
  { id: 'bottom', label: 'Bottom' },
]

const ALIGNS: { id: TextAlign; icon: typeof AlignLeft }[] = [
  { id: 'left', icon: AlignLeft },
  { id: 'center', icon: AlignCenter },
  { id: 'right', icon: AlignRight },
]

const TEXT_COLORS = ['#ffffff', '#09090b', '#e4e4e7', '#f472b6', '#60a5fa', '#fbbf24']

export function TextPanel({ text, onUpdateText }: TextPanelProps) {
  const [pickerRect, setPickerRect] = useState<DOMRect | null>(null)
  const handleLineChange = (id: string, content: string) => {
    onUpdateText({
      enabled: true,
      lines: text.lines.map((l) => (l.id === id ? { ...l, content } : l)),
    })
  }

  const handleAddLine = () => {
    onUpdateText({
      enabled: true,
      visible: true,
      lines: [...text.lines, { id: `line-${Date.now()}`, content: 'Subtitle' }],
    })
  }

  const handleRemoveLine = (id: string) => {
    const next = text.lines.filter((l) => l.id !== id)
    if (next.length === 0) {
      onUpdateText({ enabled: false, lines: [{ id: 'line-1', content: 'Snaps Studio' }] })
    } else {
      onUpdateText({ lines: next })
    }
  }

  return (
    <div className="space-y-5">
      {/* Texts section */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-medium text-neutral-400">Texts</span>
          <button
            type="button"
            onClick={() => onUpdateText({ enabled: !text.enabled, visible: true })}
            className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors ${
              text.enabled
                ? 'bg-white text-neutral-950'
                : 'bg-white/[0.06] text-neutral-400 hover:text-white'
            }`}
          >
            {text.enabled ? 'On' : 'Off'}
          </button>
        </div>

        {/* Size slider */}
        <div className="mb-3 rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2">
          <div className="mb-1.5 flex items-center justify-between text-[11px]">
            <span className="text-neutral-400">Size</span>
            <span className="font-mono text-neutral-200">{text.size}px</span>
          </div>
          <input
            type="range"
            min={20}
            max={110}
            value={text.size}
            onChange={(e) =>
              onUpdateText({ enabled: true, size: Number(e.target.value) })
            }
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-white"
          />
        </div>

        {/* Text inputs */}
        <div className="space-y-2">
          {text.lines.map((line) => (
            <div key={line.id} className="relative flex items-center">
              <input
                type="text"
                value={line.content}
                placeholder="Enter text..."
                onFocus={() => {
                  if (!text.enabled) onUpdateText({ enabled: true, visible: true })
                }}
                onChange={(e) => handleLineChange(line.id, e.target.value)}
                className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 pr-8 text-xs text-neutral-100 placeholder-neutral-500 outline-none focus:border-white/35"
              />
              {text.lines.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveLine(line.id)}
                  className="absolute right-2 rounded p-1 text-neutral-500 hover:text-neutral-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}

          <button
            type="button"
            onClick={handleAddLine}
            className="flex w-full items-center gap-1.5 rounded-xl border border-dashed border-white/10 px-3 py-2 text-xs text-neutral-400 hover:border-white/25 hover:text-neutral-200"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New text</span>
          </button>
        </div>
      </div>

      {/* Color */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-medium text-neutral-400">Color</span>
          <button
            type="button"
            onClick={(e) => setPickerRect(e.currentTarget.getBoundingClientRect())}
            className="cursor-pointer text-[11px] text-neutral-400 transition-colors hover:text-white"
          >
            Custom
          </button>
          {pickerRect && (
            <ColorPickerPopover
              value={text.color}
              anchorRect={pickerRect}
              onChange={(hex) => onUpdateText({ enabled: true, color: hex })}
              onClose={() => setPickerRect(null)}
            />
          )}
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {TEXT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => onUpdateText({ enabled: true, color: c })}
              className={`h-7 rounded-lg border ${
                text.color === c ? 'border-white ring-2 ring-white/30' : 'border-white/15'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>

      {/* Position */}
      <div>
        <span className="mb-2 block text-xs font-medium text-neutral-400">Position</span>
        <div className="grid grid-cols-4 gap-1.5">
          {POSITIONS.map((pos) => {
            const active = text.position === pos.id
            return (
              <button
                key={pos.id}
                type="button"
                onClick={() => onUpdateText({ enabled: true, position: pos.id })}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2.5 text-[10px] font-medium transition-colors ${
                  active
                    ? 'border-white/70 bg-white/[0.08] text-white'
                    : 'border-white/[0.06] bg-white/[0.02] text-neutral-400 hover:bg-white/[0.05]'
                }`}
              >
                <span className="text-xs font-semibold">Aa</span>
                <span>{pos.label}</span>
              </button>
            )
          })}
        </div>

        {/* Alignment */}
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {ALIGNS.map(({ id, icon: Icon }) => {
            const active = text.align === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => onUpdateText({ enabled: true, align: id })}
                className={`flex items-center justify-center rounded-xl border py-2 transition-colors ${
                  active
                    ? 'border-white/50 bg-white/[0.08] text-white'
                    : 'border-white/[0.06] bg-white/[0.02] text-neutral-400 hover:bg-white/[0.05]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            )
          })}
        </div>
      </div>

      {/* Bottom Hide / Delete */}
      <div className="grid grid-cols-2 gap-2 border-t border-white/[0.06] pt-3">
        <button
          type="button"
          onClick={() => onUpdateText({ visible: !text.visible })}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] py-2 text-xs font-medium text-neutral-300 hover:bg-white/[0.07]"
        >
          {text.visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span>{text.visible ? 'Hide' : 'Show'}</span>
        </button>
        <button
          type="button"
          onClick={() =>
            onUpdateText({
              enabled: false,
              lines: [{ id: 'line-1', content: 'Snaps Studio' }],
            })
          }
          className="flex items-center justify-center gap-1.5 rounded-xl border border-red-500/20 bg-red-500/10 py-2 text-xs font-medium text-red-400 hover:bg-red-500/20"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Delete</span>
        </button>
      </div>
    </div>
  )
}
