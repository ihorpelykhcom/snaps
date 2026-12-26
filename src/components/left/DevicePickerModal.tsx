import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Laptop,
  LayoutGrid,
  Monitor,
  Smartphone,
  Square,
  Tablet,
} from 'lucide-react'
import { MOCKUP_CATALOG, type MockupModel } from '@/data/mockupCatalog'
import { formatLogicalResolution } from '@/data/presets'
import { resolveMockupUrl } from '@/utils/mockupUrl'
import { VirtualFrameCards } from './VirtualFrameCards'

type PickerCategory = 'all' | 'phone' | 'tablet' | 'laptop' | 'desktop' | 'frames'

interface DevicePickerModalProps {
  selectedModelId: string
  selectedVariantId: string
  onSelect: (modelId: string, variantId: string) => void
  onClose: () => void
}

const CATEGORY_TABS: {
  id: PickerCategory
  label: string
  icon: typeof LayoutGrid
  matches: (cat: string) => boolean
}[] = [
  { id: 'all', label: 'All', icon: LayoutGrid, matches: () => true },
  {
    id: 'phone',
    label: 'Phone',
    icon: Smartphone,
    matches: (c) => c === 'iOS' || c === 'Android Phone',
  },
  {
    id: 'tablet',
    label: 'Tablet',
    icon: Tablet,
    matches: (c) => c === 'iPadOS' || c === 'Android Tablet',
  },
  {
    id: 'laptop',
    label: 'Laptop',
    icon: Laptop,
    matches: (c) => c === 'MacBook' || c === 'Windows Laptop',
  },
  {
    id: 'desktop',
    label: 'Desktop',
    icon: Monitor,
    matches: (c) => c === 'Mac Desktop' || c === 'Windows Desktop',
  },
  {
    id: 'frames',
    label: 'Frames',
    icon: Square,
    matches: (c) => c === 'Frames',
  },
]

function detectInitialCategory(modelId: string): PickerCategory {
  if (modelId.startsWith('virtual-')) return 'frames'
  const found = MOCKUP_CATALOG.find((m) => m.id === modelId)
  if (!found) return 'laptop'
  const tab = CATEGORY_TABS.find((t) => t.id !== 'all' && t.matches(found.category))
  return tab?.id ?? 'all'
}

export function DevicePickerModal({
  selectedModelId,
  selectedVariantId,
  onSelect,
  onClose,
}: DevicePickerModalProps) {
  const [activeCategory, setActiveCategory] = useState<PickerCategory>(() =>
    detectInitialCategory(selectedModelId),
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const activeTabDef =
    CATEGORY_TABS.find((t) => t.id === activeCategory) ?? CATEGORY_TABS[0]

  const filteredModels: MockupModel[] = useMemo(() => {
    if (activeCategory === 'frames') return []
    return MOCKUP_CATALOG.filter((m) => activeTabDef.matches(m.category))
  }, [activeCategory, activeTabDef])

  const showVirtualFrames = activeCategory === 'all' || activeCategory === 'frames'

  return createPortal(
    <>
      {/* Click-outside backdrop */}
      <div className="fixed inset-0 z-40" onClick={onClose} />

      {/* Floating Picker Panel beside the left sidebar */}
      <div className="fixed top-3 left-[292px] z-50 flex max-h-[calc(100vh-24px)] w-[440px] flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#141416] shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
        {/* Category Pill Bar */}
        <div className="flex items-center gap-1.5 border-b border-white/[0.07] p-3">
          {CATEGORY_TABS.map(({ id, label, icon: Icon }) => {
            const active = activeCategory === id
            return (
              <button
                key={id}
                type="button"
                title={label}
                onClick={() => setActiveCategory(id)}
                className={`flex h-9 items-center justify-center gap-1.5 rounded-full border text-xs font-medium transition-all ${
                  active
                    ? 'border-white/15 bg-white/[0.14] px-3.5 text-white'
                    : 'w-9 border-white/[0.06] bg-white/[0.04] text-neutral-400 hover:bg-white/[0.09] hover:text-neutral-200'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {active && <span>{label}</span>}
              </button>
            )
          })}
        </div>

        {/* 2-Column Visual Device Grid */}
        <div className="grid flex-1 grid-cols-2 gap-3 overflow-y-auto p-3">
          {filteredModels.map((model) => {
            const isSelectedModel = model.id === selectedModelId
            const activeVariant =
              (isSelectedModel
                ? model.variants.find((v) => v.id === selectedVariantId)
                : undefined) ?? model.variants[0]

            const previewVariants = model.variants.slice(0, 3)
            const extraCount = model.variants.length - previewVariants.length

            return (
              <div
                key={model.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  onSelect(model.id, activeVariant.id)
                  onClose()
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelect(model.id, activeVariant.id)
                    onClose()
                  }
                }}
                className={`group flex cursor-pointer flex-col justify-between rounded-2xl border p-3.5 text-left transition-colors ${
                  isSelectedModel
                    ? 'border-white/75 bg-white/[0.06]'
                    : 'border-white/[0.07] bg-[#1a1a1d] hover:border-white/25 hover:bg-white/[0.04]'
                }`}
              >
                {/* Title & Resolution */}
                <div>
                  <div className="truncate text-[13px] font-semibold tracking-tight text-neutral-100">
                    {model.name}
                  </div>
                  <div className="mt-0.5 text-[11px] text-neutral-500">
                    {formatLogicalResolution(model)}
                  </div>
                </div>

                {/* Device Preview */}
                <div className="my-4 flex h-28 items-center justify-center">
                  <img
                    src={resolveMockupUrl(activeVariant.imageSrc)}
                    alt={model.name}
                    className="max-h-full max-w-full object-contain transition-transform duration-150 group-hover:scale-[1.03]"
                    loading="lazy"
                  />
                </div>

                {/* Variant Mini-Swatches */}
                <div className="flex items-center gap-1.5">
                  {previewVariants.map((variant) => {
                    const isVarSelected =
                      isSelectedModel && selectedVariantId === variant.id
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        title={variant.label}
                        onClick={(e) => {
                          e.stopPropagation()
                          onSelect(model.id, variant.id)
                          onClose()
                        }}
                        className={`flex h-8 w-10 items-center justify-center overflow-hidden rounded-lg border bg-neutral-900/90 p-1 transition-colors ${
                          isVarSelected
                            ? 'border-white/80'
                            : 'border-white/10 hover:border-white/40'
                        }`}
                      >
                        <img
                          src={resolveMockupUrl(variant.imageSrc)}
                          alt={variant.label}
                          className="h-full w-full object-contain"
                          loading="lazy"
                        />
                      </button>
                    )
                  })}

                  {extraCount > 0 && (
                    <span className="flex h-8 min-w-[34px] items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] px-1.5 text-[11px] font-medium text-neutral-400">
                      +{extraCount}
                    </span>
                  )}
                </div>
              </div>
            )
          })}

          {showVirtualFrames && (
            <VirtualFrameCards
              selectedModelId={selectedModelId}
              onSelect={onSelect}
              onClose={onClose}
            />
          )}
        </div>
      </div>
    </>,
    document.body,
  )
}
