import { useState } from 'react'
import { Bookmark, Grid2x2, RefreshCw, Shuffle, Sparkles, Trash2 } from 'lucide-react'
import type { SavedPreset } from '@/hooks/useEditorState'
import type { BackgroundConfig } from '@/types/editor'
import { buildMagicPresets } from '@/utils/extractColors'

interface SlidePanelProps {
  background: BackgroundConfig
  hasUploadedImage: boolean
  savedPresets: SavedPreset[]
  onSavePreset: (name: string) => void
  onApplyPreset: (preset: SavedPreset) => void
  onDeletePreset: (id: string) => void
  onUpdateBackground: (patch: Partial<BackgroundConfig>) => void
  onUpdateMagicColor: (index: number, color: string) => void
  onReextractColors: () => void
}

export function SlidePanel({
  background,
  hasUploadedImage,
  savedPresets,
  onSavePreset,
  onApplyPreset,
  onDeletePreset,
  onUpdateBackground,
  onUpdateMagicColor,
  onReextractColors,
}: SlidePanelProps) {
  const [presetName, setPresetName] = useState('')
  const variant = ((background.magicVariant ?? 0) % 5 + 5) % 5
  const magicPresets = buildMagicPresets(background.magicColors, variant)
  const nextVariant = (variant + 1) % 5

  const handleSavePreset = () => {
    const trimmed = presetName.trim()
    if (!trimmed) return
    onSavePreset(trimmed)
    setPresetName('')
  }

  return (
    <div className="space-y-5">
      {/* Background Mode */}
      <div>
        <span className="mb-2 block text-xs font-medium text-neutral-400">Background</span>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onUpdateBackground({ kind: 'transparent' })}
            className={`flex flex-col items-center gap-1.5 rounded-xl border py-2.5 text-[11px] font-medium transition-colors ${
              background.kind === 'transparent'
                ? 'border-white/60 bg-white/[0.08] text-white'
                : 'border-white/[0.06] bg-white/[0.03] text-neutral-400 hover:bg-white/[0.06]'
            }`}
          >
            <Grid2x2 className="h-4 w-4" />
            <span>Transparent</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateBackground({ kind: 'magic' })}
            className={`flex flex-col items-center gap-1.5 rounded-xl border py-2.5 text-[11px] font-medium transition-colors ${
              background.kind === 'magic'
                ? 'border-white/60 bg-white/[0.08] text-white'
                : 'border-white/[0.06] bg-white/[0.03] text-neutral-400 hover:bg-white/[0.06]'
            }`}
          >
            <Sparkles className="h-4 w-4 text-pink-400" />
            <span>Magic</span>
          </button>
        </div>
      </div>

      {/* Magic Palette + Generated Gradients */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-medium text-neutral-300">
            <span>Magic</span>
            <Sparkles className="h-3.5 w-3.5 text-pink-400" />
          </span>

          {hasUploadedImage && (
            <button
              type="button"
              title="Extract colors from screenshot"
              onClick={onReextractColors}
              className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium text-neutral-400 transition-colors hover:bg-white/[0.07] hover:text-white"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Auto</span>
            </button>
          )}
        </div>

        {hasUploadedImage ? (
          <>
            {/* Editable 8-color palette capsule */}
            <div className="mb-3 flex h-6 overflow-hidden rounded-full border border-white/15 bg-white/[0.03] p-0.5">
              {background.magicColors.map((hex, index) => (
                <label
                  key={index}
                  title={`Color ${index + 1}: ${hex} (click to edit)`}
                  className="relative h-full flex-1 cursor-pointer transition-transform first:rounded-l-full last:rounded-r-full hover:z-10 hover:scale-y-110"
                  style={{ backgroundColor: hex }}
                >
                  <input
                    type="color"
                    value={hex}
                    onChange={(e) => onUpdateMagicColor(index, e.target.value)}
                    className="sr-only"
                  />
                </label>
              ))}
            </div>

            {/* 16 Magic backgrounds — hover any gradient card to rotate corners (5 variants) */}
            <div className="grid grid-cols-4 gap-2">
              {magicPresets.map((preset, index) => {
                const active =
                  background.kind === 'magic' && background.magicPresetId === preset.id
                const isGradient = index >= 4
                return (
                  <button
                    key={preset.id}
                    type="button"
                    title={
                      isGradient
                        ? `${preset.name} — click to ${active ? `rotate corners (${variant + 1}/5)` : 'apply'}`
                        : preset.name
                    }
                    onClick={() =>
                      onUpdateBackground({
                        kind: 'magic',
                        magicPresetId: preset.id,
                        magicVariant: active && isGradient ? nextVariant : variant,
                      })
                    }
                    className={`group relative flex h-10 items-center justify-center rounded-xl border transition-transform active:scale-95 ${
                      active
                        ? 'border-white ring-2 ring-white/30'
                        : 'border-white/10 hover:border-white/35'
                    }`}
                    style={{ background: preset.css }}
                  >
                    {isGradient && (
                      <Shuffle
                        className={`h-3.5 w-3.5 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] transition-opacity ${
                          active ? 'opacity-90 group-hover:opacity-100' : 'opacity-0 group-hover:opacity-90'
                        }`}
                      />
                    )}
                  </button>
                )
              })}
            </div>
          </>
        ) : (
          <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-3 py-5 text-center">
            <p className="text-[11px] leading-relaxed text-neutral-400">
              Upload or paste a screenshot (<kbd className="font-mono text-neutral-300">Ctrl+V</kbd>) to generate Magic gradients from your colors.
            </p>
          </div>
        )}
      </div>

      {/* Padding Slider */}
      <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2">
        <div className="mb-1.5 flex items-center justify-between text-[11px]">
          <span className="text-neutral-400">Padding</span>
          <span className="font-mono text-neutral-200">{background.padding}px</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={background.padding}
          onChange={(e) => onUpdateBackground({ padding: Number(e.target.value) })}
          className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-white"
        />
      </div>

      {/* Saved Presets */}
      <div className="space-y-2 border-t border-white/[0.06] pt-4">
        <span className="flex items-center gap-1.5 text-xs font-medium text-neutral-400">
          <Bookmark className="h-3.5 w-3.5" />
          <span>Saved presets</span>
        </span>
        <div className="flex gap-1.5">
          <input
            type="text"
            value={presetName}
            aria-label="Preset name"
            placeholder="Preset name..."
            onChange={(e) => setPresetName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSavePreset()
            }}
            className="min-w-0 flex-1 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 py-1.5 text-[11px] text-neutral-100 placeholder:text-neutral-500 focus:border-white/30 focus:outline-none"
          />
          <button
            type="button"
            disabled={!presetName.trim()}
            onClick={handleSavePreset}
            className="rounded-lg bg-white/[0.1] px-2.5 py-1.5 text-[11px] font-medium text-neutral-100 transition-colors hover:bg-white/[0.16] disabled:opacity-40"
          >
            Save
          </button>
        </div>
        {savedPresets.length > 0 && (
          <div className="space-y-1">
            {savedPresets.map((preset) => (
              <div
                key={preset.id}
                className="flex items-center gap-1 rounded-lg border border-white/[0.06] bg-white/[0.03] px-2 py-1"
              >
                <button
                  type="button"
                  onClick={() => onApplyPreset(preset)}
                  className="min-w-0 flex-1 truncate text-left text-[11px] text-neutral-200 hover:text-white"
                >
                  {preset.name}
                </button>
                <button
                  type="button"
                  aria-label={`Delete preset ${preset.name}`}
                  onClick={() => onDeletePreset(preset.id)}
                  className="rounded p-1 text-neutral-500 hover:bg-white/[0.08] hover:text-red-400"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
