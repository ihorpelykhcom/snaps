import { useState } from 'react'
import { Check, Copy, Maximize2, Upload } from 'lucide-react'
import { SceneCanvas } from '@/components/canvas/CanvasStage'
import type {
  BackgroundConfig,
  CompositionLayout,
  EditorState,
  LeftTab,
  TextConfig,
  TransformConfig,
} from '@/types/editor'
import { ExportPopover, type ExportFormat } from './ExportPopover'
import { FontPickerPanel } from './FontPickerPanel'
import {
  isTransformMatch,
  MULTI_LAYOUT_PRESETS,
  SINGLE_LAYOUT_PRESETS,
} from './layoutPresets'
import { SlidePresetsPanel } from './SlidePresetsPanel'
import { TransformPad } from './TransformPad'

export type { ExportFormat }

interface RightSidebarProps {
  activeTab: LeftTab
  state: EditorState
  slideCount: number
  isExporting: boolean
  copiedFeedback: boolean
  onUpdateBackground: (patch: Partial<BackgroundConfig>) => void
  onShuffleBackground: () => void
  onUpdateTransform: (patch: Partial<TransformConfig>) => void
  onSetLayout: (layout: CompositionLayout) => void
  onUpdateText: (patch: Partial<TextConfig>) => void
  onExportDownload: (format: ExportFormat, scale: number) => void
  onExportAllZip: (format: ExportFormat, scale: number) => void
  onExportSocialPack: (format: ExportFormat) => void
  onCopyToClipboard: () => void
}

export function RightSidebar({
  activeTab,
  state,
  slideCount,
  isExporting,
  copiedFeedback,
  onUpdateBackground,
  onShuffleBackground,
  onUpdateTransform,
  onSetLayout,
  onUpdateText,
  onExportDownload,
  onExportAllZip,
  onExportSocialPack,
  onCopyToClipboard,
}: RightSidebarProps) {
  const [exportOpen, setExportOpen] = useState(false)
  const [exportFormat, setExportFormat] = useState<ExportFormat>('png')
  const [exportScale, setExportScale] = useState<number>(2)

  const visibleCount = state.devices.filter((d) => d.visible).length
  const layoutPresets = visibleCount <= 1 ? SINGLE_LAYOUT_PRESETS : MULTI_LAYOUT_PRESETS

  const handleResetTransform = () => {
    onUpdateTransform({
      zoom: 100,
      offsetX: 0,
      offsetY: 0,
      tiltX: 0,
      tiltY: 0,
      tiltZ: 0,
    })
  }

  return (
    <aside className="relative flex h-full w-[268px] shrink-0 flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111114] shadow-[0_12px_40px_rgba(0,0,0,0.5)] ring-1 ring-inset ring-white/[0.03]">
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-3.5 py-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Copy PNG to clipboard"
            title="Copy PNG to clipboard"
            onClick={onCopyToClipboard}
            disabled={isExporting}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition-all duration-150 ease-out hover:bg-white/[0.08] hover:text-white active:scale-95 disabled:opacity-50"
          >
            {copiedFeedback ? (
              <Check className="h-4 w-4 text-emerald-400" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            aria-label="Reset zoom and position"
            title="Reset zoom & position"
            onClick={handleResetTransform}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition-all duration-150 ease-out hover:bg-white/[0.08] hover:text-white active:scale-95"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setExportOpen((v) => !v)}
          className="flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-950 shadow-xs transition-all duration-150 ease-out hover:bg-neutral-200 active:scale-[0.98]"
        >
          <Upload className="h-3.5 w-3.5" />
          <span>Export</span>
        </button>
      </div>

      {exportOpen && (
        <ExportPopover
          canvasSize={state.canvasSize}
          slideCount={slideCount}
          isExporting={isExporting}
          exportFormat={exportFormat}
          exportScale={exportScale}
          onChangeFormat={setExportFormat}
          onChangeScale={setExportScale}
          onExportDownload={onExportDownload}
          onExportAllZip={onExportAllZip}
          onExportSocialPack={onExportSocialPack}
          onCopyToClipboard={onCopyToClipboard}
          onClose={() => setExportOpen(false)}
        />
      )}

      <div className="flex-1 overflow-y-auto px-3 py-3">
        {activeTab === 'slide' && (
          <SlidePresetsPanel
            state={state}
            onUpdateBackground={onUpdateBackground}
            onShuffleBackground={onShuffleBackground}
          />
        )}

        {activeTab === 'mockup' && (
          <div className="space-y-5">
            <TransformPad state={state} onUpdateTransform={onUpdateTransform} />

            <div>
              <span className="mb-2 block text-xs font-medium text-neutral-400">Layouts</span>
              <div className="space-y-2">
                {layoutPresets.map((preset) => {
                  const active =
                    (visibleCount <= 1 || state.layout === preset.layout) &&
                    isTransformMatch(state.transform, preset.transform)
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        if (visibleCount > 1) onSetLayout(preset.layout)
                        onUpdateTransform(preset.transform)
                      }}
                      title={preset.label}
                      className={`group relative flex w-full flex-col overflow-hidden rounded-xl border transition-all ${
                        active
                          ? 'border-white/75 ring-1 ring-white/25'
                          : 'border-white/[0.08] hover:border-white/30'
                      }`}
                    >
                      <div className="pointer-events-none aspect-[16/10] w-full overflow-hidden bg-neutral-950/70">
                        <SceneCanvas
                          state={{
                            ...state,
                            layout: visibleCount <= 1 ? 'single' : preset.layout,
                            transform: preset.transform,
                            text: { ...state.text, enabled: false },
                          }}
                        />
                      </div>
                      <span className="pointer-events-none absolute right-2 bottom-1.5 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-neutral-200 opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100">
                        {preset.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'callout' && (
          <div className="space-y-3">
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3 text-xs leading-relaxed text-neutral-400">
              <p className="font-medium text-neutral-200">Callouts &amp; Logos</p>
              <p className="mt-1">
                Add a <strong className="text-neutral-200">Badge</strong>,{' '}
                <strong className="text-neutral-200">Arrow</strong>, or your own{' '}
                <strong className="text-neutral-200">Logo</strong> on the left, then drag it
                anywhere on the canvas.
              </p>
            </div>
            <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-neutral-900">
              <div className="pointer-events-none aspect-[3/2] w-full">
                <SceneCanvas state={state} />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'text' && (
          <FontPickerPanel text={state.text} onUpdateText={onUpdateText} />
        )}
      </div>
    </aside>
  )
}
