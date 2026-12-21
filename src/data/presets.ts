import { MOCKUP_CATALOG, type MockupModel, type MockupVariant } from '@/data/mockupCatalog'
import type { EditorState, ShadowPreset } from '@/types/editor'
import { DEFAULT_MAGIC_COLORS } from '@/utils/extractColors'
import { STANDARD_RATIOS } from './canvasRatios'

export {
  PLATFORM_RATIO_GROUPS,
  STANDARD_RATIOS,
  type PlatformRatioGroup,
  type RatioPreset,
} from './canvasRatios'

export const VIRTUAL_MODELS = [
  {
    id: 'virtual-browser',
    name: 'Browser Window',
    category: 'Frames',
    resolution: '1440 × 900',
    isPortrait: false,
    variants: [
      { id: 'dark', label: 'Dark' },
      { id: 'light', label: 'Light' },
    ],
  },
  {
    id: 'virtual-clean',
    name: 'Clean Frame',
    category: 'Frames',
    resolution: 'Auto',
    isPortrait: false,
    variants: [
      { id: 'rounded', label: 'Rounded' },
      { id: 'sharp', label: 'Sharp' },
    ],
  },
] as const

export function findCatalogModel(modelId: string): MockupModel | undefined {
  return MOCKUP_CATALOG.find((m) => m.id === modelId)
}

export function findCatalogVariant(
  modelId: string,
  variantId: string,
): MockupVariant | undefined {
  const model = findCatalogModel(modelId)
  if (!model) return undefined
  return model.variants.find((v) => v.id === variantId) ?? model.variants[0]
}

export function isModelPortrait(modelId: string): boolean {
  const model = findCatalogModel(modelId)
  return model ? model.isPortrait : false
}

export function getModelLabel(modelId: string): string {
  const cat = findCatalogModel(modelId)
  if (cat) return cat.name
  const virt = VIRTUAL_MODELS.find((v) => v.id === modelId)
  return virt?.name ?? 'Device'
}

export function formatLogicalResolution(model: MockupModel): string {
  const match = model.resolution.match(/(\d+)\s*[×x/]\s*(\d+)/)
  if (!match) return model.resolution
  const rawW = Number(match[1])
  const rawH = Number(match[2])
  const maxDim = Math.max(rawW, rawH)
  const cat = model.category.toLowerCase()

  let divisor = 1
  if ((cat === 'ios' || cat === 'android phone') && maxDim >= 1500) {
    divisor = 3
  } else if (maxDim >= 2000) {
    divisor = 2
  }

  if (divisor === 1) return `${rawW} / ${rawH}`
  // Subtract ~4px frame bleed before dividing by Retina DPR to get exact @1x CSS viewport size
  const w = Math.round((rawW - 4) / divisor)
  const h = Math.round((rawH - 4) / divisor)
  return `${w} / ${h}`
}

export function getModelResolution(modelId: string): string {
  const cat = findCatalogModel(modelId)
  if (cat) return formatLogicalResolution(cat)
  const virt = VIRTUAL_MODELS.find((v) => v.id === modelId)
  return virt?.resolution.replace(' × ', ' / ') ?? 'Auto'
}

export const SHADOW_OPTIONS: { id: ShadowPreset; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'spread', label: 'Spread' },
  { id: 'hug', label: 'Hug' },
  { id: 'adaptive', label: 'Soft' },
]

export interface FontPreset {
  id: string
  label: string
  fontFamily: string
  fontWeight: number
  fontStyle: 'normal' | 'italic'
  letterSpacing: string
}

export const FONT_PRESETS: FontPreset[] = [
  {
    id: 'sans-bold',
    label: 'Modern Sans',
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    fontWeight: 700,
    fontStyle: 'normal',
    letterSpacing: '-0.03em',
  },
  {
    id: 'serif-editorial',
    label: 'Editorial Serif',
    fontFamily: 'Georgia, "Times New Roman", serif',
    fontWeight: 400,
    fontStyle: 'normal',
    letterSpacing: '-0.01em',
  },
  {
    id: 'condensed-heavy',
    label: 'Impact Heavy',
    fontFamily: '"Arial Narrow", Impact, system-ui, sans-serif',
    fontWeight: 800,
    fontStyle: 'normal',
    letterSpacing: '-0.02em',
  },
  {
    id: 'serif-italic',
    label: 'Classic Italic',
    fontFamily: 'Georgia, "Times New Roman", serif',
    fontWeight: 400,
    fontStyle: 'italic',
    letterSpacing: '0em',
  },
  {
    id: 'mono-wide',
    label: 'Tech Mono',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontWeight: 600,
    fontStyle: 'normal',
    letterSpacing: '-0.02em',
  },
]

export const DEFAULT_LAPTOP_MODEL_ID = 'macbook-macbook-air-13'
export const DEFAULT_LAPTOP_VARIANT_ID = 'macbook-macbook-air-13-silver'
export const DEFAULT_PHONE_MODEL_ID = 'ios-iphone-16-pro'
export const DEFAULT_PHONE_VARIANT_ID = 'ios-iphone-16-pro-natural-titanium'
export const DEFAULT_TABLET_MODEL_ID = 'ipados-ipad-pro-11-m4-m5-portrait'
export const DEFAULT_TABLET_VARIANT_ID = 'ipados-ipad-pro-11-m4-m5-portrait-silver'

export function createDefaultState(): EditorState {
  return {
    canvasSize: STANDARD_RATIOS[1], // 3:2 (1920 x 1280)
    background: {
      kind: 'transparent',
      magicColors: [...DEFAULT_MAGIC_COLORS],
      magicPresetId: 'magic-8',
      padding: 48,
    },
    devices: [
      {
        id: 'device-1',
        modelId: DEFAULT_LAPTOP_MODEL_ID,
        variantId: DEFAULT_LAPTOP_VARIANT_ID,
        imageUrl: null,
        visible: true,
        shadow: 'spread',
        shadowOpacity: 40,
        borderRadius: 16,
      },
      {
        id: 'device-2',
        modelId: DEFAULT_PHONE_MODEL_ID,
        variantId: DEFAULT_PHONE_VARIANT_ID,
        imageUrl: null,
        visible: true,
        shadow: 'spread',
        shadowOpacity: 40,
        borderRadius: 16,
      },
    ],
    selectedDeviceId: 'device-1',
    layout: 'laptop-phone-overlap',
    transform: {
      zoom: 100,
      offsetX: 0,
      offsetY: 0,
      tiltX: 0,
      tiltY: 0,
      tiltZ: 0,
    },
    text: {
      enabled: false,
      visible: true,
      lines: [{ id: 'line-1', content: 'Text' }],
      size: 56,
      position: 'top',
      align: 'center',
      verticalAlign: 'center',
      color: '#ffffff',
      fontFamily: 'Inter',
      fontWeight: 700,
      fontStyle: 'normal',
    },
    callouts: [],
  }
}
