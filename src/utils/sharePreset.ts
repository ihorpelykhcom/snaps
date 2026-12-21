import type {
  BackgroundConfig,
  CanvasSizeConfig,
  CompositionLayout,
  DeviceItem,
  EditorState,
  TextConfig,
  TransformConfig,
} from '@/types/editor'

export const PRESET_HASH_PREFIX = '#preset='
const MAX_HASH_LENGTH = 16_384

export interface SharedDeviceStyle {
  modelId: string
  variantId: string
  imageFit?: DeviceItem['imageFit']
  visible: boolean
  shadow: DeviceItem['shadow']
  shadowOpacity: number
  borderRadius: number
}

export interface SharedPresetPayload {
  v: 1
  canvasSize: CanvasSizeConfig
  background: BackgroundConfig
  layout: CompositionLayout
  transform: TransformConfig
  text: TextConfig
  devices: SharedDeviceStyle[]
}

const VALID_LAYOUTS = new Set<CompositionLayout>([
  'laptop-phone-overlap',
  'laptop-phone-side',
  'phone-laptop-overlap',
  'single',
])

const VALID_SHADOWS = new Set<DeviceItem['shadow']>(['none', 'spread', 'hug', 'adaptive'])

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64UrlToBytes(b64url: string): Uint8Array | null {
  if (!/^[A-Za-z0-9\-_]+$/.test(b64url)) return null
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/')
  const padLen = (4 - (padded.length % 4)) % 4
  const binary = atob(padded + '='.repeat(padLen))
  const out = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i)
  }
  return out
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function extractShareablePreset(state: EditorState): SharedPresetPayload {
  return {
    v: 1,
    canvasSize: {
      id: state.canvasSize.id,
      label: state.canvasSize.label,
      width: state.canvasSize.width,
      height: state.canvasSize.height,
    },
    background: {
      kind: state.background.kind,
      magicColors: state.background.magicColors.slice(0, 8),
      magicPresetId: state.background.magicPresetId,
      magicVariant: state.background.magicVariant,
      padding: state.background.padding,
    },
    layout: state.layout,
    transform: { ...state.transform },
    text: {
      ...state.text,
      lines: state.text.lines.map((l) => ({ id: l.id, content: l.content })),
    },
    devices: state.devices.slice(0, 3).map((d) => ({
      modelId: d.modelId,
      variantId: d.variantId,
      imageFit: d.imageFit,
      visible: d.visible,
      shadow: d.shadow,
      shadowOpacity: d.shadowOpacity,
      borderRadius: d.borderRadius,
    })),
  }
}

export function encodePresetToHash(state: EditorState): string {
  const payload = extractShareablePreset(state)
  const json = JSON.stringify(payload)
  const bytes = new TextEncoder().encode(json)
  return `${PRESET_HASH_PREFIX}${bytesToBase64Url(bytes)}`
}

export function decodePresetFromHash(hash: string): SharedPresetPayload | null {
  try {
    if (!hash || hash.length > MAX_HASH_LENGTH) return null
    const normalized = hash.startsWith('#') ? hash : `#${hash}`
    if (!normalized.startsWith(PRESET_HASH_PREFIX)) return null
    const encoded = normalized.slice(PRESET_HASH_PREFIX.length)
    if (!encoded) return null

    const bytes = base64UrlToBytes(encoded)
    if (!bytes) return null

    const json = new TextDecoder().decode(bytes)
    const parsed: unknown = JSON.parse(json)
    if (!isObject(parsed) || parsed.v !== 1) return null

    const cs = parsed.canvasSize
    const bg = parsed.background
    const tf = parsed.transform
    const tx = parsed.text
    const devs = parsed.devices

    if (!isObject(cs) || typeof cs.id !== 'string' || typeof cs.label !== 'string') return null
    if (!isFiniteNumber(cs.width) || !isFiniteNumber(cs.height)) return null
    if (cs.width < 100 || cs.width > 8192 || cs.height < 100 || cs.height > 8192) return null

    if (!isObject(bg) || (bg.kind !== 'transparent' && bg.kind !== 'magic')) return null
    if (!Array.isArray(bg.magicColors) || bg.magicColors.length === 0) return null
    if (!bg.magicColors.every((c) => typeof c === 'string')) return null
    if (typeof bg.magicPresetId !== 'string' || !isFiniteNumber(bg.padding)) return null

    if (typeof parsed.layout !== 'string' || !VALID_LAYOUTS.has(parsed.layout as CompositionLayout)) {
      return null
    }

    if (
      !isObject(tf) ||
      !isFiniteNumber(tf.zoom) ||
      !isFiniteNumber(tf.offsetX) ||
      !isFiniteNumber(tf.offsetY) ||
      !isFiniteNumber(tf.tiltX) ||
      !isFiniteNumber(tf.tiltY) ||
      !isFiniteNumber(tf.tiltZ)
    ) {
      return null
    }

    if (!isObject(tx) || typeof tx.enabled !== 'boolean' || typeof tx.visible !== 'boolean') return null
    if (!Array.isArray(tx.lines)) return null
    const validLines = tx.lines.every(
      (l) => isObject(l) && typeof l.id === 'string' && typeof l.content === 'string',
    )
    if (!validLines) return null
    if (!isFiniteNumber(tx.size) || typeof tx.color !== 'string' || typeof tx.fontFamily !== 'string') {
      return null
    }

    if (!Array.isArray(devs) || devs.length === 0 || devs.length > 3) return null
    for (const d of devs) {
      if (!isObject(d)) return null
      if (typeof d.modelId !== 'string' || typeof d.variantId !== 'string') return null
      if (typeof d.visible !== 'boolean') return null
      if (typeof d.shadow !== 'string' || !VALID_SHADOWS.has(d.shadow as DeviceItem['shadow'])) return null
      if (!isFiniteNumber(d.shadowOpacity) || !isFiniteNumber(d.borderRadius)) return null
    }

    return parsed as unknown as SharedPresetPayload
  } catch {
    return null
  }
}

export function applySharedPreset(base: EditorState, preset: SharedPresetPayload): EditorState {
  const mergedDevices: DeviceItem[] = preset.devices.map((style, idx) => {
    const existing = base.devices[idx]
    return {
      id: existing?.id ?? `device-shared-${idx}`,
      modelId: style.modelId,
      variantId: style.variantId,
      imageUrl: existing?.imageUrl ?? null,
      imageFit: style.imageFit,
      visible: style.visible,
      shadow: style.shadow,
      shadowOpacity: style.shadowOpacity,
      borderRadius: style.borderRadius,
    }
  })

  return {
    ...base,
    canvasSize: { ...preset.canvasSize },
    background: {
      ...preset.background,
      magicColors: preset.background.magicColors.slice(0, 8),
    },
    layout: preset.layout,
    transform: { ...preset.transform },
    text: {
      ...preset.text,
      lines: preset.text.lines.map((l) => ({ ...l })),
    },
    devices: mergedDevices,
    selectedDeviceId: mergedDevices[0]?.id ?? base.selectedDeviceId,
  }
}

export function buildSharePresetUrl(state: EditorState, baseUrl?: string): string {
  const base = (baseUrl ?? window.location.href).split('#')[0]
  return `${base}${encodePresetToHash(state)}`
}
