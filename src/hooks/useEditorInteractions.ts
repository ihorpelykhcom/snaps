import { type RefObject, useCallback, useEffect, useRef, useState } from 'react'
import type { ExportFormat } from '@/components/right/ExportPopover'
import type { CanvasSizeConfig, CompositionLayout, DeviceItem, EditorState, LeftTab } from '@/types/editor'
import {
  copyNodePngToClipboard,
  createZipFromBlobs,
  renderNodeToBlob,
  SOCIAL_EXPORT_PRESETS,
  triggerBlobDownload,
} from '@/utils/exportScene'
import { makeSlideImageKey, saveImageBlob } from '@/utils/imageStore'
import { detectDeviceForImage } from '@/utils/smartDetect'
import { useEditorShortcuts } from './useEditorShortcuts'
import { getSlideStorageId } from './workspaceStorage'

interface UseEditorInteractionsParams {
  isEditorView: boolean
  state: EditorState
  slides: EditorState[]
  activeSlideIndex: number
  canvasRef: RefObject<HTMLDivElement | null>
  viewportRef: RefObject<HTMLDivElement | null>
  selectSlide: (index: number) => void
  selectDevice: (id: string) => void
  updateDevice: (id: string, patch: Partial<DeviceItem>) => void
  setDevicesBatch: (devices: DeviceItem[], layout: CompositionLayout) => void
  setCanvasSize: (size: CanvasSizeConfig) => void
  shuffleBackground: () => void
  showToast: (message: string) => void
  onToggleLeft: () => void
  onToggleRight: () => void
  onToggleShortcuts: () => void
  onTabChange?: (tab: LeftTab) => void
}

export function useEditorInteractions({
  isEditorView,
  state,
  slides,
  activeSlideIndex,
  canvasRef,
  viewportRef,
  selectSlide,
  selectDevice,
  updateDevice,
  setDevicesBatch,
  setCanvasSize,
  shuffleBackground,
  showToast,
  onToggleLeft,
  onToggleRight,
  onToggleShortcuts,
  onTabChange,
}: UseEditorInteractionsParams) {
  const uploadInputRef = useRef<HTMLInputElement>(null)
  const uploadTargetIdRef = useRef<string | null>(null)
  const createdObjectUrlsRef = useRef<Set<string>>(new Set())
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 })
  const [isExporting, setIsExporting] = useState(false)
  const [copiedFeedback, setCopiedFeedback] = useState(false)
  const [isDraggingOver, setIsDraggingOver] = useState(false)

  const trackObjectUrl = useCallback((file: File): string => {
    const url = URL.createObjectURL(file)
    createdObjectUrlsRef.current.add(url)
    return url
  }, [])

  const revokeIfUnused = useCallback(
    (url: string | null | undefined, excludingDeviceId?: string) => {
      if (!url || !url.startsWith('blob:') || !createdObjectUrlsRef.current.has(url)) return
      const stillReferenced = slides.some((sl) =>
        sl.devices.some((d) => d.id !== excludingDeviceId && d.imageUrl === url),
      )
      if (!stillReferenced) {
        URL.revokeObjectURL(url)
        createdObjectUrlsRef.current.delete(url)
      }
    },
    [slides],
  )

  useEffect(() => {
    const urls = createdObjectUrlsRef.current
    return () => {
      for (const u of urls) {
        URL.revokeObjectURL(u)
      }
      urls.clear()
    }
  }, [])

  useEffect(() => {
    if (!isEditorView) return
    const el = viewportRef.current
    if (!el) return
    const update = () => {
      const rect = el.getBoundingClientRect()
      setViewportSize({ w: rect.width, h: rect.height })
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [isEditorView, viewportRef])

  const applyImageWithSmartDetect = useCallback(
    async (deviceId: string, url: string, sourceLabel: string, sourceBlob?: Blob) => {
      if (sourceBlob) {
        const key = makeSlideImageKey(getSlideStorageId(activeSlideIndex), deviceId)
        void saveImageBlob(key, sourceBlob)
      }
      const targetDev = state.devices.find((d) => d.id === deviceId)
      const prevUrl = targetDev?.imageUrl
      const shouldAutoSwitch = targetDev && !targetDev.imageUrl && state.devices.length === 1
      if (shouldAutoSwitch) {
        const detected = await detectDeviceForImage(url)
        if (detected && detected.modelId !== targetDev.modelId) {
          updateDevice(deviceId, {
            imageUrl: url,
            modelId: detected.modelId,
            variantId: detected.variantId,
          })
          showToast(`Auto-detected ${detected.label}`)
          return
        }
      }
      updateDevice(deviceId, { imageUrl: url })
      if (prevUrl && prevUrl !== url) {
        revokeIfUnused(prevUrl, deviceId)
      }
      showToast(sourceLabel)
    },
    [activeSlideIndex, state.devices, updateDevice, showToast, revokeIfUnused],
  )

  useEffect(() => {
    if (!isEditorView) return
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items
      if (!items) return
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile()
          if (!file) continue
          const targetId = state.selectedDeviceId || state.devices[0]?.id
          if (targetId) {
            void applyImageWithSmartDetect(targetId, trackObjectUrl(file), 'Image pasted', file)
          }
          e.preventDefault()
          break
        }
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [isEditorView, state.selectedDeviceId, state.devices, applyImageWithSmartDetect, trackObjectUrl])

  const handleUploadForDevice = useCallback((deviceId: string) => {
    uploadTargetIdRef.current = deviceId
    uploadInputRef.current?.click()
  }, [])

  const handleDropImageForDevice = useCallback(
    (deviceId: string, file: File) => {
      selectDevice(deviceId)
      void applyImageWithSmartDetect(deviceId, trackObjectUrl(file), 'Image dropped onto device', file)
    },
    [selectDevice, applyImageWithSmartDetect, trackObjectUrl],
  )

  const handleHiddenFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    const targetId = uploadTargetIdRef.current ?? state.selectedDeviceId
    if (file && targetId) {
      void applyImageWithSmartDetect(targetId, trackObjectUrl(file), 'Image loaded', file)
    }
    e.target.value = ''
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setIsDraggingOver(false)
    const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/'))
    if (files.length === 0) return

    if (files.length >= 2) {
      const detectedList = await Promise.all(
        files.slice(0, 3).map(async (f) => {
          const url = trackObjectUrl(f)
          return { file: f, url, match: await detectDeviceForImage(url) }
        }),
      )
      const rank = { laptop: 0, phone: 1, tablet: 2 }
      detectedList.sort(
        (a, b) => (rank[a.match?.kind ?? 'laptop'] ?? 0) - (rank[b.match?.kind ?? 'laptop'] ?? 0),
      )
      const slideKey = getSlideStorageId(activeSlideIndex)
      const newDevices: DeviceItem[] = detectedList.map((entry, idx) => {
        const id = `device-${Date.now()}-${idx}`
        void saveImageBlob(makeSlideImageKey(slideKey, id), entry.file)
        return {
          id,
          modelId: entry.match?.modelId ?? 'macbook-macbook-air-13',
          variantId: entry.match?.variantId ?? 'macbook-macbook-air-13-silver',
          imageUrl: entry.url,
          visible: true,
          shadow: 'spread',
          shadowOpacity: 40,
          borderRadius: 16,
        }
      })
      setDevicesBatch(newDevices, 'laptop-phone-overlap')
      showToast(`Auto-arranged ${newDevices.length} devices`)
      return
    }
    const targetId = state.selectedDeviceId || state.devices[0]?.id
    if (targetId) void applyImageWithSmartDetect(targetId, trackObjectUrl(files[0]), 'Image dropped', files[0])
  }

  const handleExportDownload = useCallback(
    async (format: ExportFormat, scale: number) => {
      if (!canvasRef.current) return
      setIsExporting(true)
      try {
        const result = await renderNodeToBlob(canvasRef.current, state, format, scale)
        triggerBlobDownload(result.blob, `snaps-${Date.now()}.${result.format}`)
        const fallbackNote = result.format !== format ? ` (fallback from ${format.toUpperCase()})` : ''
        showToast(`Saved ${result.width}×${result.height} ${result.format.toUpperCase()}${fallbackNote}`)
      } catch (err) {
        console.error('[snaps] export failed:', err)
        showToast('Export failed — try PNG format')
      } finally {
        setIsExporting(false)
      }
    },
    [canvasRef, state, showToast],
  )

  const handleExportAllZip = useCallback(
    async (format: ExportFormat, scale: number) => {
      if (!canvasRef.current || slides.length === 0) return
      setIsExporting(true)
      const originalIndex = activeSlideIndex
      try {
        const entries: Array<{ name: string; blob: Blob }> = []
        for (let i = 0; i < slides.length; i++) {
          selectSlide(i)
          await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))
          const result = await renderNodeToBlob(canvasRef.current, slides[i], format, scale)
          entries.push({ name: `slide-${i + 1}.${result.format}`, blob: result.blob })
        }
        selectSlide(originalIndex)
        triggerBlobDownload(await createZipFromBlobs(entries), `snaps-slides-${Date.now()}.zip`)
        showToast(`Downloaded ${slides.length} slides (.ZIP)`)
      } catch (err) {
        console.error('[snaps] ZIP export failed:', err)
        selectSlide(originalIndex)
        showToast('ZIP export failed')
      } finally {
        setIsExporting(false)
      }
    },
    [canvasRef, slides, activeSlideIndex, selectSlide, showToast],
  )

  const handleExportSocialPack = useCallback(
    async (format: ExportFormat) => {
      if (!canvasRef.current) return
      setIsExporting(true)
      const originalSize = state.canvasSize
      const exportFmt: ExportFormat = format === 'svg' ? 'png' : format
      try {
        const entries: Array<{ name: string; blob: Blob }> = []
        for (const preset of SOCIAL_EXPORT_PRESETS) {
          setCanvasSize({ id: preset.id, label: preset.label, width: preset.width, height: preset.height })
          await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))
          const result = await renderNodeToBlob(
            canvasRef.current,
            { ...state, canvasSize: preset },
            exportFmt,
            1,
          )
          entries.push({
            name: `snaps-${preset.id}-${preset.width}x${preset.height}.${result.format}`,
            blob: result.blob,
          })
        }
        setCanvasSize(originalSize)
        triggerBlobDownload(await createZipFromBlobs(entries), `snaps-social-pack-${Date.now()}.zip`)
        showToast(`Downloaded ${SOCIAL_EXPORT_PRESETS.length} social sizes (.ZIP)`)
      } catch (err) {
        console.error('[snaps] social pack export failed:', err)
        setCanvasSize(originalSize)
        showToast('Social pack export failed')
      } finally {
        setIsExporting(false)
      }
    },
    [canvasRef, state, setCanvasSize, showToast],
  )

  const handleCopyToClipboard = useCallback(async () => {
    if (!canvasRef.current) return
    setIsExporting(true)
    try {
      await copyNodePngToClipboard(canvasRef.current, state)
      setCopiedFeedback(true)
      showToast(`Copied ${state.canvasSize.width}×${state.canvasSize.height} PNG`)
      window.setTimeout(() => setCopiedFeedback(false), 1800)
    } catch (err) {
      console.error('[snaps] clipboard copy failed:', err)
      showToast('Clipboard blocked — use Export → Download')
    } finally {
      setIsExporting(false)
    }
  }, [canvasRef, state, showToast])

  useEditorShortcuts({
    isEditorView,
    onExportPng: () => void handleExportDownload('png', 2),
    onCopyPng: () => void handleCopyToClipboard(),
    onShuffleBackground: shuffleBackground,
    onToggleLeft,
    onToggleRight,
    onToggleShortcuts,
    onTabChange,
  })

  return {
    uploadInputRef, viewportSize, isExporting, copiedFeedback, isDraggingOver, setIsDraggingOver,
    handleUploadForDevice, handleDropImageForDevice, handleHiddenFileChange, handleDrop,
    handleExportDownload, handleExportAllZip, handleExportSocialPack, handleCopyToClipboard,
  }
}
