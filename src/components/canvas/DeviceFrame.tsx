import { useState } from 'react'
import { findCatalogModel, findCatalogVariant, getModelLabel } from '@/data/presets'
import type { DeviceItem, ImageFitMode, ShadowPreset } from '@/types/editor'
import { resolveMockupUrl } from '@/utils/mockupUrl'
import { VirtualDeviceFrame } from './VirtualDeviceFrame'

interface DeviceFrameProps {
  device: DeviceItem
  isSelected?: boolean
  interactive?: boolean
  onSelect?: () => void
  onUploadClick?: () => void
  onDropImage?: (file: File) => void
}

function getDropShadowFilter(shadow: ShadowPreset, opacity: number): string | undefined {
  if (shadow === 'none' || opacity <= 0) return undefined
  const a = Math.max(0, Math.min(1, opacity / 100))
  switch (shadow) {
    case 'spread':
      return `drop-shadow(0 30px 36px rgba(0,0,0,${(a * 0.9).toFixed(2)})) drop-shadow(0 10px 14px rgba(0,0,0,${(a * 0.55).toFixed(2)}))`
    case 'hug':
      return `drop-shadow(0 6px 8px rgba(0,0,0,${(a * 0.95).toFixed(2)})) drop-shadow(0 2px 3px rgba(0,0,0,${(a * 0.7).toFixed(2)}))`
    case 'adaptive':
      return `drop-shadow(0 42px 58px rgba(0,0,0,${(a * 0.78).toFixed(2)})) drop-shadow(0 16px 28px rgba(0,0,0,${(a * 0.4).toFixed(2)}))`
    default:
      return undefined
  }
}

function getBoxShadow(shadow: ShadowPreset, opacity: number): string {
  if (shadow === 'none' || opacity <= 0) return 'none'
  const a = Math.max(0, Math.min(1, opacity / 100))
  switch (shadow) {
    case 'spread':
      return `0 28px 65px -12px rgba(0,0,0,${(a * 0.85).toFixed(2)}), 0 12px 24px -8px rgba(0,0,0,${(a * 0.55).toFixed(2)})`
    case 'hug':
      return `0 8px 22px -2px rgba(0,0,0,${(a * 0.75).toFixed(2)}), 0 2px 6px rgba(0,0,0,${(a * 0.5).toFixed(2)})`
    case 'adaptive':
      return `0 36px 80px -10px rgba(0,0,0,${(a * 0.65).toFixed(2)})`
    default:
      return 'none'
  }
}

function ScreenContent({
  imageUrl,
  imageFit = 'cover-top',
  interactive,
  deviceLabel,
  onUploadClick,
}: {
  imageUrl: string | null
  imageFit?: ImageFitMode
  interactive: boolean
  deviceLabel: string
  onUploadClick?: () => void
}) {
  if (imageUrl) {
    const fitClass =
      imageFit === 'contain'
        ? 'object-contain object-center bg-neutral-950'
        : imageFit === 'cover-center'
          ? 'object-cover object-center'
          : 'object-cover object-top'
    return (
      <img
        src={imageUrl}
        alt={deviceLabel}
        className={`h-full w-full select-none ${fitClass}`}
        draggable={false}
      />
    )
  }

  return (
    <div
      onClick={(e) => {
        if (!interactive) return
        e.stopPropagation()
        onUploadClick?.()
      }}
      className={`group flex h-full w-full items-center justify-center bg-[#161616] select-none ${
        interactive ? 'cursor-pointer' : ''
      }`}
    >
      <img
        src="/empty-screen.webp"
        alt={deviceLabel}
        draggable={false}
        style={{
          maskImage: 'radial-gradient(closest-side, #000 68%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(closest-side, #000 68%, transparent 100%)',
        }}
        className={`h-[86%] w-[86%] object-contain ${
          interactive ? 'transition-transform duration-150 group-hover:scale-[1.03]' : ''
        }`}
      />
    </div>
  )
}

export function DeviceFrame({
  device,
  isSelected = false,
  interactive = false,
  onSelect,
  onUploadClick,
  onDropImage,
}: DeviceFrameProps) {
  const [isDragTarget, setIsDragTarget] = useState(false)

  if (!device.visible) return null

  const label = getModelLabel(device.modelId)
  const catalogModel = findCatalogModel(device.modelId)
  const catalogVariant = findCatalogVariant(device.modelId, device.variantId)

  const handleClick = interactive
    ? (e: React.MouseEvent) => {
        e.stopPropagation()
        onSelect?.()
      }
    : undefined

  const dragHandlers = interactive
    ? {
        onDragOver: (e: React.DragEvent) => {
          e.preventDefault()
          e.stopPropagation()
          setIsDragTarget(true)
        },
        onDragLeave: (e: React.DragEvent) => {
          e.stopPropagation()
          setIsDragTarget(false)
        },
        onDrop: (e: React.DragEvent) => {
          e.preventDefault()
          e.stopPropagation()
          setIsDragTarget(false)
          const file = e.dataTransfer.files?.[0]
          if (file && file.type.startsWith('image/')) {
            onDropImage?.(file)
          }
        },
      }
    : {}

  // Real PNG Device Frame from mockup-device-frames
  if (catalogModel && catalogVariant) {
    const { screen, width, height, imageSrc } = catalogVariant
    const isPhone =
      catalogModel.category === 'iOS' || catalogModel.category === 'Android Phone'
    const isTablet =
      catalogModel.category === 'iPadOS' || catalogModel.category === 'Android Tablet'

    const dropFilter = getDropShadowFilter(device.shadow, device.shadowOpacity)

    return (
      <div
        onClick={handleClick}
        {...dragHandlers}
        className={`relative w-full select-none ${interactive ? 'cursor-pointer' : ''}`}
        style={{
          aspectRatio: `${width} / ${height}`,
          filter: dropFilter,
        }}
      >
        {/* User Screenshot / Screen Layer positioned behind the PNG bezel */}
        <div
          className={`absolute overflow-hidden bg-neutral-950 ${
            isDragTarget ? 'ring-2 ring-white/60' : ''
          }`}
          style={{
            left: `${screen.left}%`,
            top: `${screen.top}%`,
            width: `${screen.width}%`,
            height: `${screen.height}%`,
            borderRadius: isPhone ? '11% / 5.5%' : isTablet ? '2.5%' : '1%',
          }}
        >
          <ScreenContent
            imageUrl={device.imageUrl}
            imageFit={device.imageFit}
            interactive={interactive}
            deviceLabel={label}
            onUploadClick={onUploadClick}
          />
        </div>

        {/* High-res PNG Device Frame overlaid on top */}
        <img
          src={resolveMockupUrl(imageSrc)}
          crossOrigin="anonymous"
          alt={`${catalogModel.name} ${catalogVariant.label}`}
          className="pointer-events-none relative z-10 h-full w-full select-none object-contain"
          draggable={false}
        />
      </div>
    )
  }

  const shadow = getBoxShadow(device.shadow, device.shadowOpacity)
  const wrapperClass = interactive
    ? `relative select-none ${
        isSelected ? 'ring-2 ring-white/60 ring-offset-2 ring-offset-transparent rounded-2xl' : ''
      }`
    : 'relative select-none'

  return (
    <VirtualDeviceFrame
      device={device}
      shadow={shadow}
      wrapperClass={wrapperClass}
      onClick={handleClick}
      renderScreen={(screenLabel) => (
        <ScreenContent
          imageUrl={device.imageUrl}
          imageFit={device.imageFit}
          interactive={interactive}
          deviceLabel={screenLabel}
          onUploadClick={onUploadClick}
        />
      )}
    />
  )
}
