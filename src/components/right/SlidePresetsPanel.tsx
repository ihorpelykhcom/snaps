import { Grid2x2, Shuffle, Sparkles } from 'lucide-react'
import { SceneCanvas } from '@/components/canvas/CanvasStage'
import type { BackgroundConfig, EditorState } from '@/types/editor'
import { buildMagicPresets } from '@/utils/extractColors'

const CURATED_MAGIC_PREVIEW_IDS = ['magic-8', 'magic-4', 'magic-11', 'magic-12']

interface SlidePresetsPanelProps {
  state: EditorState
  onUpdateBackground: (patch: Partial<BackgroundConfig>) => void
  onShuffleBackground: () => void
}

export function SlidePresetsPanel({
  state,
  onUpdateBackground,
  onShuffleBackground,
}: SlidePresetsPanelProps) {
  const hasImage = state.devices.some((d) => Boolean(d.imageUrl))
  const isTransparent = state.background.kind === 'transparent'

  if (!hasImage) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-3 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-neutral-500">
          <Sparkles className="h-4 w-4" />
        </div>
        <p className="mt-3 text-xs font-medium text-neutral-300">No screenshot yet</p>
        <p className="mt-1 text-[11px] leading-relaxed text-neutral-500">
          Add a screenshot to unlock live Magic background previews.
        </p>
      </div>
    )
  }

  if (isTransparent) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-3 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-neutral-500">
          <Grid2x2 className="h-4 w-4" />
        </div>
        <p className="mt-3 text-xs font-medium text-neutral-300">Transparent canvas</p>
        <p className="mt-1 text-[11px] leading-relaxed text-neutral-500">
          Exported PNG/WebP will have a clean alpha background.
        </p>
        <button
          type="button"
          onClick={() => onUpdateBackground({ kind: 'magic' })}
          className="mt-4 flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-3 py-1.5 text-[11px] font-medium text-neutral-200 transition-colors hover:bg-white/[0.12]"
        >
          <Sparkles className="h-3.5 w-3.5 text-neutral-200" />
          <span>Switch to Magic</span>
        </button>
      </div>
    )
  }

  const allMagicPresets = buildMagicPresets(state.background.magicColors)
  const curatedBackgrounds = CURATED_MAGIC_PREVIEW_IDS.map(
    (id) => allMagicPresets.find((p) => p.id === id) ?? allMagicPresets[0],
  )

  return (
    <div className="flex h-full flex-col justify-between gap-2.5">
      <div className="space-y-2.5">
        {curatedBackgrounds.map((preset) => {
          const isSelected = state.background.magicPresetId === preset.id
          return (
            <button
              key={preset.id}
              type="button"
              title={preset.name}
              onClick={() =>
                onUpdateBackground({
                  kind: 'magic',
                  magicPresetId: preset.id,
                })
              }
              className={`group relative block w-full overflow-hidden rounded-xl border transition-all ${
                isSelected
                  ? 'border-white/80 ring-1 ring-white/30'
                  : 'border-white/[0.08] hover:border-white/30'
              }`}
            >
              <div className="pointer-events-none aspect-[16/10] w-full">
                <SceneCanvas
                  state={{
                    ...state,
                    text: { ...state.text, enabled: false },
                  }}
                  backgroundOverride={{
                    kind: 'magic',
                    magicPresetId: preset.id,
                  }}
                />
              </div>
            </button>
          )
        })}
      </div>

      <button
        type="button"
        onClick={onShuffleBackground}
        className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] py-2.5 text-xs font-medium text-neutral-200 transition-colors hover:bg-white/[0.1]"
      >
        <Shuffle className="h-3.5 w-3.5" />
        <span>Shuffle</span>
      </button>
    </div>
  )
}
