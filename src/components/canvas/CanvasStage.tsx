import { type CSSProperties, type RefObject, useEffect, useRef, useState } from 'react'
import type { BackgroundConfig, CalloutItem, EditorState, TextConfig } from '@/types/editor'
import { getMagicBackgroundCss } from '@/utils/extractColors'
import { loadGoogleFonts } from '@/utils/googleFonts'
import { CalloutLayer } from './CalloutLayer'
import { DeviceComposition } from './DeviceComposition'
import { computeSnapTarget, EdgeSnapPills, type SnapTarget } from './EdgeSnapPills'

interface SceneCanvasProps {
  state: EditorState
  backgroundOverride?: Partial<BackgroundConfig>
  interactive?: boolean
  canvasRef?: RefObject<HTMLDivElement | null>
  onSelectDevice?: (id: string) => void
  onUploadForDevice?: (id: string) => void
  onDropImageForDevice?: (id: string, file: File) => void
  onUpdateText?: (patch: Partial<TextConfig>) => void
  onSelectText?: () => void
  onUpdateCallout?: (id: string, patch: Partial<CalloutItem>) => void
  onSelectCallout?: () => void
}

const DESIGN_BASE = 1200

function getBackgroundStyle(bg: BackgroundConfig, hiRes: boolean, hasUploadedImage: boolean): CSSProperties {
  if (bg.kind === 'transparent' || !hasUploadedImage) {
    return { backgroundColor: 'transparent' }
  }
  return { background: getMagicBackgroundCss(bg.magicColors, bg.magicPresetId, hiRes, bg.magicVariant ?? 0) }
}

export function SceneCanvas({
  state,
  backgroundOverride,
  interactive = false,
  canvasRef,
  onSelectDevice,
  onUploadForDevice,
  onDropImageForDevice,
  onUpdateText,
  onSelectText,
  onUpdateCallout,
  onSelectCallout,
}: SceneCanvasProps) {
  const ratio = state.canvasSize
  const bg: BackgroundConfig = backgroundOverride
    ? { ...state.background, ...backgroundOverride }
    : state.background

  const outerRef = useRef<HTMLDivElement>(null)
  const localRootRef = useRef<HTMLDivElement>(null)
  const [containerWidth, setContainerWidth] = useState(0)
  const [dragState, setDragState] = useState<{
    x: number
    y: number
    snap: SnapTarget
  } | null>(null)

  useEffect(() => {
    const el = outerRef.current
    if (!el) return
    const update = () => {
      const w = el.getBoundingClientRect().width
      if (w > 0) setContainerWidth(w)
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Ensure active Google Font is loaded
  useEffect(() => {
    if (state.text.fontFamily) {
      loadGoogleFonts([state.text.fontFamily])
    }
  }, [state.text.fontFamily])

  const maxSide = Math.max(ratio.width, ratio.height, 1)
  const designWidth = Math.round((ratio.width / maxSide) * DESIGN_BASE)
  const displayScale = containerWidth > 0 ? containerWidth / designWidth : 1

  const visibleDevices = state.devices.filter((d) => d.visible)
  const hasUploadedImage = state.devices.some((d) => Boolean(d.imageUrl))
  const rawCanvasAspect = ratio.width / Math.max(1, ratio.height)

  const hasTilt =
    state.transform.tiltX !== 0 || state.transform.tiltY !== 0 || state.transform.tiltZ !== 0
  const hasMoveOrZoom =
    state.transform.offsetX !== 0 || state.transform.offsetY !== 0 || state.transform.zoom !== 100

  const transformParts: string[] = []
  if (state.transform.offsetX !== 0 || state.transform.offsetY !== 0) {
    transformParts.push(`translate(${state.transform.offsetX}%, ${state.transform.offsetY}%)`)
  }
  if (state.transform.zoom !== 100) {
    transformParts.push(`scale(${state.transform.zoom / 100})`)
  }
  if (hasTilt) {
    transformParts.push(
      `perspective(1200px) rotateX(${state.transform.tiltX}deg) rotateY(${state.transform.tiltY}deg) rotateZ(${state.transform.tiltZ}deg)`,
    )
  }

  // Only enable 3D composite layers when tilt is actually active — otherwise preserve-3d + perspective
  // forces Chromium to rasterize the nested screenshots into a blurry mipmap under displayScale.
  const transformStyle: CSSProperties =
    hasTilt || hasMoveOrZoom
      ? {
          transform: transformParts.join(' '),
          ...(hasTilt ? { transformStyle: 'preserve-3d' as const } : {}),
        }
      : {}

  const showText = state.text.enabled && state.text.visible && state.text.lines.length > 0
  const effectivePosition = dragState?.snap.position ?? state.text.position
  const effectiveAlign = dragState?.snap.align ?? state.text.align
  const effectiveVAlign = dragState?.snap.verticalAlign ?? state.text.verticalAlign
  const isHorizontalText = effectivePosition === 'left' || effectivePosition === 'right'

  const handleTextPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || !onUpdateText) return
    e.stopPropagation()
    onSelectText?.()

    const root = canvasRef?.current ?? localRootRef.current
    if (!root) return
    const rect = root.getBoundingClientRect()
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
    e.currentTarget.setPointerCapture(e.pointerId)
    setDragState({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      snap: computeSnapTarget(nx, ny),
    })
  }

  const handleTextPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState) return
    const root = canvasRef?.current ?? localRootRef.current
    if (!root) return
    const rect = root.getBoundingClientRect()
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
    setDragState({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      snap: computeSnapTarget(nx, ny),
    })
  }

  const handleTextPointerUp = () => {
    if (!dragState) return
    onUpdateText?.({
      position: dragState.snap.position,
      align: dragState.snap.align,
      verticalAlign: dragState.snap.verticalAlign,
    })
    setDragState(null)
  }

  const vAlignClass =
    effectiveVAlign === 'start'
      ? 'justify-start pt-4'
      : effectiveVAlign === 'end'
        ? 'justify-end pb-4'
        : 'justify-center'

  const alignItemsClass =
    effectiveAlign === 'left'
      ? 'items-start'
      : effectiveAlign === 'right'
        ? 'items-end'
        : 'items-center'

  const textStyle: CSSProperties = {
    textAlign: effectiveAlign,
    color: state.text.color,
    fontFamily: `"${state.text.fontFamily}", Inter, system-ui, sans-serif`,
    fontWeight: state.text.fontWeight,
    fontStyle: state.text.fontStyle,
    fontSize: `${Math.max(8, state.text.size * displayScale)}px`,
    lineHeight: 1.12,
  }

  const textBlock = showText ? (
    <div
      className={`z-20 flex shrink-0 flex-col ${
        isHorizontalText
          ? `h-full w-[30%] px-4 ${vAlignClass} ${alignItemsClass}`
          : `w-full px-6 ${alignItemsClass}`
      }`}
    >
      <div
        onPointerDown={handleTextPointerDown}
        onPointerMove={handleTextPointerMove}
        onPointerUp={handleTextPointerUp}
        onPointerCancel={handleTextPointerUp}
        className={`group relative max-w-full rounded-2xl px-4 py-2 transition-colors ${
          interactive
            ? 'cursor-grab border border-transparent hover:border-black/25 hover:bg-white/[0.04] active:cursor-grabbing'
            : ''
        } ${dragState ? 'w-full border border-black/25 opacity-35' : ''}`}
        style={textStyle}
      >
        {state.text.lines.map((line) => (
          <div key={line.id} className="break-words">
            {line.content || '\u00A0'}
          </div>
        ))}

        {interactive && !dragState && (
          <div className="pointer-events-none absolute -bottom-1 left-1/2 h-1.5 w-8 -translate-x-1/2 rounded-full bg-black/35 opacity-0 transition-opacity group-hover:opacity-100" />
        )}
      </div>
    </div>
  ) : null

  const stageAspect = showText
    ? isHorizontalText
      ? rawCanvasAspect * 0.78
      : rawCanvasAspect * 1.18
    : rawCanvasAspect

  const flexDirection =
    effectivePosition === 'top'
      ? 'flex-col'
      : effectivePosition === 'bottom'
        ? 'flex-col-reverse'
        : effectivePosition === 'left'
          ? 'flex-row'
          : 'flex-row-reverse'

  return (
    <div
      ref={outerRef}
      className="relative h-full w-full overflow-hidden"
      style={{ aspectRatio: `${ratio.width} / ${ratio.height}` }}
    >
      <div
        ref={canvasRef ?? localRootRef}
        className="relative flex h-full w-full items-center justify-center overflow-hidden"
        style={getBackgroundStyle(bg, interactive, hasUploadedImage)}
      >
        {/* Scene Content */}
        <div
          className={`relative flex h-full w-full items-center justify-center ${flexDirection}`}
          style={{
            gap: `${Math.round(16 * displayScale)}px`,
            padding: `${Math.round(bg.padding * 0.6 * displayScale)}px`,
          }}
        >
          {textBlock}
          <div className="flex w-full flex-1 items-center justify-center" style={transformStyle}>
            <DeviceComposition
              visibleDevices={visibleDevices}
              selectedDeviceId={state.selectedDeviceId}
              layout={state.layout}
              stageAspect={stageAspect}
              interactive={interactive}
              onSelectDevice={onSelectDevice}
              onUploadForDevice={onUploadForDevice}
              onDropImageForDevice={onDropImageForDevice}
            />
          </div>
        </div>

        <CalloutLayer
          callouts={state.callouts ?? []}
          interactive={interactive}
          scaleFactor={displayScale}
          rootRef={canvasRef ?? localRootRef}
          onUpdateCallout={onUpdateCallout}
          onSelectCallout={onSelectCallout}
        />

        {interactive && dragState && (
          <EdgeSnapPills dragState={dragState} text={state.text} textStyle={textStyle} />
        )}
      </div>
    </div>
  )
}
