import { useState } from 'react'
import { Check, Copy, Plus, RectangleHorizontal, X } from 'lucide-react'
import type { CanvasSizeConfig, EditorState } from '@/types/editor'
import { CanvasSizePopover } from './CanvasSizePopover'
import { SceneCanvas } from './canvas/CanvasStage'

interface BottomBarProps {
  state: EditorState
  slides: EditorState[]
  activeSlideIndex: number
  copiedFeedback: boolean
  isExporting: boolean
  onSelectSlide: (index: number) => void
  onAddSlide: () => void
  onDeleteSlide: (index: number) => void
  onSetCanvasSize: (size: CanvasSizeConfig) => void
  onCopyToClipboard: () => void
}

export function BottomBar({
  state,
  slides,
  activeSlideIndex,
  copiedFeedback,
  isExporting,
  onSelectSlide,
  onAddSlide,
  onDeleteSlide,
  onSetCanvasSize,
  onCopyToClipboard,
}: BottomBarProps) {
  const [ratioOpen, setRatioOpen] = useState(false)

  return (
    <div className="relative z-30 flex items-center justify-center pt-2 pb-1">
      {ratioOpen && (
        <CanvasSizePopover
          canvasSize={state.canvasSize}
          onSelect={onSetCanvasSize}
          onClose={() => setRatioOpen(false)}
        />
      )}

      {/* Floating Dock */}
      <div className="flex items-center gap-2 rounded-2xl border border-white/[0.09] bg-[#121215]/95 px-2.5 py-1.5 shadow-[0_12px_36px_rgba(0,0,0,0.6)] ring-1 ring-inset ring-white/[0.03] backdrop-blur-xl">
        {/* Aspect Ratio Button */}
        <button
          type="button"
          onClick={() => setRatioOpen((v) => !v)}
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-all duration-150 ease-out active:scale-[0.98] ${
            ratioOpen
              ? 'border-white/50 bg-white/[0.12] text-white'
              : 'border-white/[0.07] bg-white/[0.04] text-neutral-200 hover:border-white/15 hover:bg-white/[0.09]'
          }`}
        >
          <RectangleHorizontal className="h-3.5 w-3.5 text-neutral-400" />
          <span className="max-w-[96px] truncate">{state.canvasSize.label}</span>
        </button>

        {/* Multi-Slide Carousel Thumbnails */}
        <div className="flex items-center gap-1.5">
          {slides.map((slide, idx) => {
            const active = idx === activeSlideIndex
            return (
              <div
                key={idx}
                className={`group relative h-9 w-14 overflow-hidden rounded-lg border transition-all duration-150 ease-out ${
                  active
                    ? 'border-white/80 ring-1 ring-white/30'
                    : 'border-white/15 opacity-60 hover:border-white/35 hover:opacity-100'
                } bg-neutral-900`}
              >
                <button
                  type="button"
                  onClick={() => onSelectSlide(idx)}
                  className="pointer-events-auto h-full w-full"
                  title={`Slide ${idx + 1}`}
                >
                  <div className="pointer-events-none h-full w-full">
                    <SceneCanvas state={slide} />
                  </div>
                </button>
                {slides.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Delete slide ${idx + 1}`}
                    title="Delete slide"
                    onClick={(e) => {
                      e.stopPropagation()
                      onDeleteSlide(idx)
                    }}
                    className="absolute top-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-black/80 text-white opacity-0 transition-opacity duration-150 ease-out hover:bg-red-500 focus:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                )}
              </div>
            )
          })}

          {slides.length < 10 && (
            <button
              type="button"
              title="Add slide (keeps current style)"
              onClick={onAddSlide}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.04] text-neutral-300 transition-all duration-150 ease-out hover:border-white/20 hover:bg-white/[0.1] hover:text-white active:scale-95"
            >
              <Plus className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mx-0.5 h-5 w-px bg-white/[0.08]" />

        {/* Static Copy PNG Action */}
        <button
          type="button"
          disabled={isExporting}
          onClick={onCopyToClipboard}
          className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.07] px-3.5 py-2 text-xs font-medium text-neutral-100 transition-all duration-150 ease-out hover:bg-white/[0.14] active:scale-[0.98] disabled:opacity-50"
        >
          {copiedFeedback ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-emerald-300">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-neutral-300" />
              <span>Copy PNG</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}
