import {
  DEFAULT_LAPTOP_MODEL_ID,
  DEFAULT_LAPTOP_VARIANT_ID,
  DEFAULT_PHONE_MODEL_ID,
  DEFAULT_PHONE_VARIANT_ID,
  DEFAULT_TABLET_MODEL_ID,
  DEFAULT_TABLET_VARIANT_ID,
  findCatalogModel,
  isModelPortrait,
  VIRTUAL_MODELS,
} from '@/data/presets'
import type { CalloutItem, CalloutKind, DeviceItem, EditorState } from '@/types/editor'
import { buildMagicPresets } from '@/utils/extractColors'

export function updateMagicColorInState(s: EditorState, index: number, color: string): EditorState {
  const nextColors = [...s.background.magicColors]
  nextColors[index] = color
  return {
    ...s,
    background: {
      ...s.background,
      kind: s.background.kind === 'transparent' ? 'magic' : s.background.kind,
      magicColors: nextColors,
    },
  }
}

export function updateDeviceInState(
  s: EditorState,
  id: string,
  patch: Partial<DeviceItem>,
): EditorState {
  return {
    ...s,
    devices: s.devices.map((d) => {
      if (d.id !== id) return d
      if (patch.modelId && patch.modelId !== d.modelId && !patch.variantId) {
        const cat = findCatalogModel(patch.modelId)
        const virt = VIRTUAL_MODELS.find((v) => v.id === patch.modelId)
        const firstVariantId = cat?.variants[0]?.id ?? virt?.variants[0]?.id ?? 'default'
        return { ...d, ...patch, variantId: firstVariantId }
      }
      return { ...d, ...patch }
    }),
  }
}

export function addDeviceToState(s: EditorState): EditorState {
  if (s.devices.length >= 3) return s
  const newId = `device-${Date.now()}`
  let modelId = DEFAULT_PHONE_MODEL_ID
  let variantId = DEFAULT_PHONE_VARIANT_ID

  if (s.devices.length === 1) {
    const firstIsPortrait = isModelPortrait(s.devices[0].modelId)
    modelId = firstIsPortrait ? DEFAULT_LAPTOP_MODEL_ID : DEFAULT_PHONE_MODEL_ID
    variantId = firstIsPortrait ? DEFAULT_LAPTOP_VARIANT_ID : DEFAULT_PHONE_VARIANT_ID
  } else if (s.devices.length === 2) {
    modelId = DEFAULT_TABLET_MODEL_ID
    variantId = DEFAULT_TABLET_VARIANT_ID
  }

  const newDevice: DeviceItem = {
    id: newId,
    modelId,
    variantId,
    imageUrl: null,
    visible: true,
    shadow: 'spread',
    shadowOpacity: 40,
    borderRadius: 16,
  }
  return {
    ...s,
    devices: [...s.devices, newDevice],
    selectedDeviceId: newId,
    layout: s.layout === 'single' ? 'laptop-phone-overlap' : s.layout,
  }
}

export function swapDevicesInState(s: EditorState): EditorState {
  if (s.devices.length < 2) return s
  return { ...s, devices: [...s.devices.slice(1), s.devices[0]] }
}

export function removeDeviceFromState(s: EditorState, id: string): EditorState {
  if (s.devices.length <= 1) {
    return {
      ...s,
      devices: s.devices.map((d) => (d.id === id ? { ...d, imageUrl: null } : d)),
    }
  }
  const remaining = s.devices.filter((d) => d.id !== id)
  return {
    ...s,
    devices: remaining,
    selectedDeviceId: remaining[0].id,
    layout: remaining.length === 1 ? 'single' : s.layout,
  }
}

export function addCalloutToState(s: EditorState, kind: CalloutKind, imageUrl?: string): EditorState {
  const item: CalloutItem = {
    id: `callout-${Date.now()}`,
    kind,
    x: kind === 'badge' ? 78 : kind === 'arrow' ? 35 : 14,
    y: kind === 'badge' ? 18 : kind === 'arrow' ? 40 : 14,
    text: kind === 'badge' ? 'New' : '',
    imageUrl: kind === 'logo' ? (imageUrl ?? null) : undefined,
    corner: kind === 'logo' ? 'top-left' : undefined,
    opacity: kind === 'logo' ? 100 : undefined,
    borderRadius: kind === 'logo' ? 12 : undefined,
    color: kind === 'badge' ? '#ffffff' : '#fbbf24',
    size: kind === 'logo' ? 64 : kind === 'arrow' ? 72 : 14,
    rotation: kind === 'arrow' ? -35 : 0,
  }
  return { ...s, callouts: [...(s.callouts ?? []), item] }
}

export function shuffleBackgroundInState(s: EditorState): EditorState {
  const presets = buildMagicPresets(s.background.magicColors)
  const others = presets.filter((p) => p.id !== s.background.magicPresetId)
  const picked = others[Math.floor(Math.random() * others.length)] ?? presets[0]
  return {
    ...s,
    background: {
      ...s.background,
      kind: 'magic',
      magicPresetId: picked.id,
    },
  }
}
