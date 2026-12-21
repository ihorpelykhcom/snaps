import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { BottomBar } from '@/components/BottomBar'
import { SceneCanvas } from '@/components/canvas/CanvasStage'
import { LeftSidebar } from '@/components/left/LeftSidebar'
import { MobileGate } from '@/components/MobileGate'
import { RightSidebar } from '@/components/right/RightSidebar'
import { ShortcutsModal } from '@/components/ShortcutsModal'
import { TopBar } from '@/components/TopBar'
import { useAppRoute } from '@/hooks/useAppRoute'
import { useEditorInteractions } from '@/hooks/useEditorInteractions'
import { useEditorState } from '@/hooks/useEditorState'
import type { LeftTab } from '@/types/editor'
import { pickPrimaryPaletteImageUrl } from '@/utils/deviceLayout'
import { buildSharePresetUrl } from '@/utils/sharePreset'

const DocsPage = lazy(() =>
  import('@/features/docs/DocsPage').then((m) => ({ default: m.DocsPage })),
)

export function App() {
  const { route, navigate } = useAppRoute()
  const editor = useEditorState(route.isDemo)

  const [activeTab, setActiveTab] = useState<LeftTab>('slide')
  const [leftOpen, setLeftOpen] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 960 : true))
  const [rightOpen, setRightOpen] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 1200 : true))
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const showToast = useCallback((message: string) => setToast(message), [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2200)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    let prevW = window.innerWidth
    const onResize = () => {
      const w = window.innerWidth
      if (prevW >= 1200 && w < 1200) setRightOpen(false)
      else if (prevW < 1200 && w >= 1200) setRightOpen(true)
      if (prevW >= 960 && w < 960) setLeftOpen(false)
      else if (prevW < 960 && w >= 960) setLeftOpen(true)
      prevW = w
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const canvasRef = useRef<HTMLDivElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const dragDepthRef = useRef(0)

  const ui = useEditorInteractions({
    isEditorView: route.view === 'editor',
    state: editor.state,
    slides: editor.slides,
    activeSlideIndex: editor.activeSlideIndex,
    canvasRef,
    viewportRef,
    selectSlide: editor.selectSlide,
    selectDevice: editor.selectDevice,
    updateDevice: editor.updateDevice,
    setDevicesBatch: editor.setDevicesBatch,
    setCanvasSize: editor.setCanvasSize,
    shuffleBackground: editor.shuffleBackground,
    showToast,
    onToggleLeft: useCallback(() => setLeftOpen((v) => !v), []),
    onToggleRight: useCallback(() => setRightOpen((v) => !v), []),
    onToggleShortcuts: useCallback(() => setShortcutsOpen((v) => !v), []),
    onTabChange: setActiveTab,
  })

  const handleCopyShareLink = useCallback(async () => {
    try {
      const shareUrl = buildSharePresetUrl(editor.state)
      window.history.replaceState(null, '', shareUrl)
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl)
        showToast('Shareable preset link copied')
      } else {
        showToast('Preset URL updated in address bar')
      }
    } catch {
      showToast('Could not copy share link')
    }
  }, [editor.state, showToast])

  if (route.view === 'docs') {
    return (
      <Suspense
        fallback={
          <div className="flex h-screen w-screen items-center justify-center bg-[#09090b] text-xs text-neutral-500">
            Loading documentation...
          </div>
        }
      >
        <DocsPage
          slug={route.slug}
          onSelectSlug={(slug) => navigate(`/docs/${slug}`)}
          onBackToEditor={() => navigate('/')}
        />
      </Suspense>
    )
  }

  const ratio = editor.state.canvasSize
  const availW = Math.max(0, ui.viewportSize.w - 32)
  const availH = Math.max(0, ui.viewportSize.h - 32)
  const targetRatio = ratio.width / ratio.height
  const fittedWidth =
    availW > 0 && availH > 0 ? Math.floor(Math.min(availW, availH * targetRatio)) : undefined
  const fittedHeight =
    fittedWidth !== undefined ? Math.floor(fittedWidth / targetRatio) : undefined

  return (
    <div className="flex h-screen w-screen gap-2.5 overflow-hidden bg-[#08080a] p-2.5 text-neutral-100 select-none">
      <MobileGate
        onOpenDocs={() => navigate('/docs/overview')}
        onCopyShareLink={() => void handleCopyShareLink()}
      />

      <input
        ref={ui.uploadInputRef}
        type="file"
        accept="image/*,.avif,.webp,.heic,.heif,.svg,.bmp,.gif,.tiff"
        onChange={ui.handleHiddenFileChange}
        className="hidden"
      />

      {leftOpen && (
        <LeftSidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          state={editor.state}
          slideCount={editor.slides.length}
          savedPresets={editor.savedPresets}
          onSavePreset={(name) => {
            editor.saveCurrentAsPreset(name)
            showToast(`Saved preset "${name}"`)
          }}
          onApplyPreset={(preset) => {
            editor.applySavedPreset(preset)
            showToast(`Applied preset "${preset.name}"`)
          }}
          onDeletePreset={editor.deleteSavedPreset}
          onResetShot={editor.resetShot}
          onUpdateBackground={editor.updateBackground}
          onUpdateMagicColor={editor.updateMagicColor}
          onReextractColors={() => {
            const primaryUrl = pickPrimaryPaletteImageUrl(editor.state.devices)
            if (primaryUrl) {
              void editor.extractPaletteFromUrl(primaryUrl)
              showToast('Palette updated from primary device')
            }
          }}
          onSelectDevice={(id) => {
            editor.selectDevice(id)
            setActiveTab('mockup')
          }}
          onUpdateDevice={editor.updateDevice}
          onAddDevice={editor.addDevice}
          onSwapDevices={editor.swapDevices}
          onRemoveDevice={editor.removeDevice}
          onUpdateText={editor.updateText}
          onAddCallout={editor.addCallout}
          onUpdateCallout={editor.updateCallout}
          onRemoveCallout={editor.removeCallout}
        />
      )}

      <main
        onDragEnter={(e) => {
          e.preventDefault()
          dragDepthRef.current += 1
          if (dragDepthRef.current === 1) ui.setIsDraggingOver(true)
        }}
        onDragOver={(e) => {
          e.preventDefault()
        }}
        onDragLeave={() => {
          dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
          if (dragDepthRef.current === 0) ui.setIsDraggingOver(false)
        }}
        onDrop={(e) => {
          dragDepthRef.current = 0
          void ui.handleDrop(e)
        }}
        className="relative flex flex-1 flex-col overflow-hidden"
      >
        <TopBar
          leftOpen={leftOpen}
          rightOpen={rightOpen}
          isDemo={route.isDemo}
          canUndo={editor.canUndo}
          canRedo={editor.canRedo}
          toast={toast}
          onToggleLeft={() => setLeftOpen((v) => !v)}
          onToggleRight={() => setRightOpen((v) => !v)}
          onOpenDocs={() => navigate('/docs/overview')}
          onOpenDemo={() => {
            editor.loadDemoShowcase()
            navigate('/demo')
            showToast('Loaded interactive demo showcase')
          }}
          onCopyShareLink={() => void handleCopyShareLink()}
          onUndo={editor.undo}
          onRedo={editor.redo}
          onOpenShortcuts={() => setShortcutsOpen(true)}
        />

        <div
          ref={viewportRef}
          className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-2"
        >
          <div
            className={`relative overflow-hidden rounded-2xl border transition-colors ${
              ui.isDraggingOver
                ? 'border-blue-400 ring-2 ring-blue-500/30'
                : 'border-white/[0.08]'
            } ${editor.state.background.kind === 'transparent' ? 'bg-checkerboard' : ''}`}
            style={
              fittedWidth && fittedHeight
                ? { width: `${fittedWidth}px`, height: `${fittedHeight}px` }
                : { aspectRatio: `${ratio.width} / ${ratio.height}`, width: '100%' }
            }
          >
            <SceneCanvas
              state={editor.state}
              interactive
              canvasRef={canvasRef}
              onSelectDevice={(id) => {
                editor.selectDevice(id)
                setActiveTab('mockup')
              }}
              onUploadForDevice={ui.handleUploadForDevice}
              onDropImageForDevice={ui.handleDropImageForDevice}
              onUpdateText={editor.updateText}
              onSelectText={() => setActiveTab('text')}
              onUpdateCallout={editor.updateCallout}
              onSelectCallout={() => setActiveTab('callout')}
            />
          </div>

          {ui.isDraggingOver && (
            <div className="pointer-events-none absolute inset-4 flex items-center justify-center rounded-2xl border-2 border-dashed border-blue-400/70 bg-blue-950/30 backdrop-blur-[2px]">
              <span className="rounded-xl bg-neutral-950/90 px-4 py-2 text-sm font-medium text-blue-200">
                Drop image onto a device
              </span>
            </div>
          )}
        </div>

        <BottomBar
          state={editor.state}
          slides={editor.slides}
          activeSlideIndex={editor.activeSlideIndex}
          copiedFeedback={ui.copiedFeedback}
          isExporting={ui.isExporting}
          onSelectSlide={editor.selectSlide}
          onAddSlide={editor.addSlide}
          onDeleteSlide={editor.deleteSlide}
          onSetCanvasSize={editor.setCanvasSize}
          onCopyToClipboard={ui.handleCopyToClipboard}
        />
      </main>

      {rightOpen && (
        <RightSidebar
          activeTab={activeTab}
          state={editor.state}
          slideCount={editor.slides.length}
          isExporting={ui.isExporting}
          copiedFeedback={ui.copiedFeedback}
          onUpdateBackground={editor.updateBackground}
          onShuffleBackground={editor.shuffleBackground}
          onUpdateTransform={editor.updateTransform}
          onSetLayout={editor.setLayout}
          onUpdateText={editor.updateText}
          onExportDownload={ui.handleExportDownload}
          onExportAllZip={ui.handleExportAllZip}
          onExportSocialPack={ui.handleExportSocialPack}
          onCopyToClipboard={ui.handleCopyToClipboard}
        />
      )}

      {shortcutsOpen && <ShortcutsModal onClose={() => setShortcutsOpen(false)} />}
    </div>
  )
}

export default App
