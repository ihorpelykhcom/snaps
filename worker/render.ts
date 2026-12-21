import { MOCKUP_CATALOG, type MockupModel, type MockupVariant } from '../src/data/mockupCatalog.ts'
import { sanitizeHeadingText, type TierLimits, type WorkerEnv } from './guard.ts'

export function resolveModelAndVariant(
  deviceQuery?: string,
  variantQuery?: string,
  fallbackIndex = 0,
): { model: MockupModel; variant: MockupVariant } {
  const defaults = [
    'macbook-macbook-air-13',
    'ios-iphone-16-pro',
    'ipados-ipad-pro-11-m4-m5-portrait',
  ]
  const q = (deviceQuery || defaults[fallbackIndex] || defaults[0]).toLowerCase().trim()

  const model =
    MOCKUP_CATALOG.find((m) => m.id === q) ??
    MOCKUP_CATALOG.find((m) => m.name.toLowerCase() === q) ??
    MOCKUP_CATALOG.find((m) => m.id.includes(q) || m.name.toLowerCase().includes(q)) ??
    MOCKUP_CATALOG.find((m) => m.id === defaults[fallbackIndex]) ??
    MOCKUP_CATALOG[0]

  const vq = variantQuery?.toLowerCase().trim()
  const variant = vq
    ? (model.variants.find((v) => v.id === vq) ??
      model.variants.find((v) => v.label.toLowerCase() === vq) ??
      model.variants.find((v) => v.label.toLowerCase().includes(vq)) ??
      model.variants[0])
    : model.variants[0]

  return { model, variant }
}

export function arrayBufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

const SAFE_CSS_COLOR =
  /^(#[0-9a-fA-F]{3,4}|#[0-9a-fA-F]{6}|#[0-9a-fA-F]{8}|(?:rgba?|hsla?)\(\s*[\d.]+%?(?:\s*,\s*[\d.]+%?){2,3}\s*\)|transparent|[a-zA-Z]{3,20})$/

export function isSafeCssColor(color: string): boolean {
  return SAFE_CSS_COLOR.test(color.trim())
}

export function sanitizeColor(color: string | undefined, fallback: string): string {
  if (!color) return fallback
  const trimmed = color.trim()
  return isSafeCssColor(trimmed) ? trimmed : fallback
}

function escapeXml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

export function parseSize(sizeStr?: string | null): { width?: number; height?: number } {
  if (!sizeStr) return {}
  const match = sizeStr.trim().match(/^(\d{3,4})[x×:](\d{3,4})$/i)
  if (!match) return {}
  return { width: Number(match[1]), height: Number(match[2]) }
}

export interface DeviceSlotInput {
  imageDataUrl: string
  device?: string
  variant?: string
}

export type EdgeLayout = 'overlap-right' | 'overlap-left' | 'side-by-side' | 'single'

export interface EdgeRenderParams {
  devices: DeviceSlotInput[]
  layout?: EdgeLayout
  background?: string
  colors?: string[]
  magicVariant?: number
  width?: number
  height?: number
  padding?: number
  text?: string
  textPosition?: 'top' | 'bottom'
  textColor?: string
  fontFamily?: string
  logoDataUrl?: string
  logoPosition?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
  logoSize?: number
}

interface PlacedDevice {
  x: number
  y: number
  w: number
  h: number
  imageDataUrl: string
  frameDataUrl: string
  model: MockupModel
  variant: MockupVariant
}

async function loadFrameDataUrl(env: WorkerEnv, origin: string, imageSrc: string): Promise<string> {
  const res = await env.ASSETS.fetch(new URL(imageSrc, origin).toString())
  if (!res.ok) throw new Error(`Failed to load device frame: ${imageSrc}`)
  return `data:image/png;base64,${arrayBufferToBase64(await res.arrayBuffer())}`
}

function buildMagicBgMarkup(colors?: string[], magicVariant = 0): string {
  const palette = colors && colors.length >= 2
    ? colors.map((c) => sanitizeColor(c, '#50184a'))
    : ['#faf7fb', '#50184a', '#3da7b5', '#d97a1f']
  const d = palette[0]
  const a = palette[1] ?? d
  const b = palette[2] ?? a
  const c = palette[3] ?? b

  const corners: [string, string, string, string][] = [
    ['8%', '92%', d, '62%'],
    ['8%', '8%', c, '58%'],
    ['92%', '8%', a, '62%'],
    ['92%', '92%', b, '58%'],
  ]
  const v = ((magicVariant % 5) + 5) % 5
  const rotated = corners.map((_, i) => corners[(i + v) % corners.length])
  // Keep positional coordinates fixed while rotating the colors assigned to each corner
  const coords: [string, string, string][] = [
    ['8%', '92%', '68%'],
    ['8%', '8%', '64%'],
    ['92%', '8%', '68%'],
    ['92%', '92%', '64%'],
  ]

  const defs = coords
    .map(([cx, cy, r], i) => {
      const col = escapeXml(rotated[i][2])
      return `
        <radialGradient id="mc${i}" cx="${cx}" cy="${cy}" r="${r}">
          <stop offset="0%" stop-color="${col}" stop-opacity="0.98"/>
          <stop offset="45%" stop-color="${col}" stop-opacity="0.58"/>
          <stop offset="100%" stop-color="${col}" stop-opacity="0"/>
        </radialGradient>`
    })
    .join('')

  return `
      <defs>${defs}</defs>
      <rect width="100%" height="100%" fill="${escapeXml(d)}"/>
      <rect width="100%" height="100%" fill="url(#mc1)"/>
      <rect width="100%" height="100%" fill="url(#mc2)"/>
      <rect width="100%" height="100%" fill="url(#mc3)"/>
      <rect width="100%" height="100%" fill="url(#mc0)"/>`
}

const fontCssCache = new Map<string, string>()

async function loadEmbeddedFontCss(fontFamily?: string): Promise<string> {
  const family = fontFamily?.trim()
  if (!family || /^(inter|system-ui|sans-serif)$/i.test(family)) return ''
  const key = family.toLowerCase()
  const cached = fontCssCache.get(key)
  if (cached !== undefined) return cached

  try {
    const url = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, '+')}:wght@400;700;800`
    const cssRes = await fetch(url)
    const fallbackUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, '+')}`
    const cssText = cssRes.ok ? await cssRes.text() : await (await fetch(fallbackUrl)).text()
    const match = cssText.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.ttf)\)/)
    if (!match) {
      fontCssCache.set(key, '')
      return ''
    }
    const fontRes = await fetch(match[1])
    if (!fontRes.ok) {
      fontCssCache.set(key, '')
      return ''
    }
    const b64 = arrayBufferToBase64(await fontRes.arrayBuffer())
    const style = `<style>@font-face{font-family:'${escapeXml(family)}';font-style:normal;src:url('data:font/ttf;base64,${b64}') format('truetype');}</style>`
    fontCssCache.set(key, style)
    return style
  } catch {
    fontCssCache.set(key, '')
    return ''
  }
}

function renderPlacedDevice(d: PlacedDevice, index: number): string {
  const scrX = Math.round(d.x + (d.variant.screen.left / 100) * d.w)
  const scrY = Math.round(d.y + (d.variant.screen.top / 100) * d.h)
  const scrW = Math.round((d.variant.screen.width / 100) * d.w)
  const scrH = Math.round((d.variant.screen.height / 100) * d.h)
  const rx = d.model.isPortrait ? Math.round(d.w * 0.085) : Math.round(d.w * 0.012)

  return `
    <g filter="url(#dev-shadow)">
      <clipPath id="sc-${index}"><rect x="${scrX}" y="${scrY}" width="${scrW}" height="${scrH}" rx="${rx}"/></clipPath>
      <image href="${d.imageDataUrl}" x="${scrX}" y="${scrY}" width="${scrW}" height="${scrH}" preserveAspectRatio="xMidYMin slice" clip-path="url(#sc-${index})"/>
      <image href="${d.frameDataUrl}" x="${d.x}" y="${d.y}" width="${d.w}" height="${d.h}" preserveAspectRatio="xMidYMid meet"/>
    </g>`
}

export async function renderEdgeSvgMockup(
  env: WorkerEnv,
  origin: string,
  params: EdgeRenderParams,
  limits: TierLimits,
): Promise<{ svg: string; width: number; height: number; models: string[] }> {
  const slots = params.devices.slice(0, 3)
  if (slots.length === 0) throw new Error('At least one device image is required')

  const width = Math.max(320, Math.min(limits.maxWidth, Math.round(params.width ?? 1920)))
  const height = Math.max(320, Math.min(limits.maxHeight, Math.round(params.height ?? 1280)))
  const padding = Math.max(0, Math.min(260, Math.round(params.padding ?? 72)))
  const heading = sanitizeHeadingText(params.text)
  const layout: EdgeLayout =
    slots.length === 1 ? 'single' : (params.layout ?? 'overlap-right')

  const resolved = await Promise.all(
    slots.map(async (slot, idx) => {
      const { model, variant } = resolveModelAndVariant(slot.device, slot.variant, idx)
      const frameDataUrl = await loadFrameDataUrl(env, origin, variant.imageSrc)
      return { ...slot, model, variant, frameDataUrl }
    }),
  )

  const textReserved = heading ? Math.round(height * 0.13) : 0
  const innerW = Math.max(200, width - padding * 2)
  const innerH = Math.max(200, height - padding * 2 - textReserved)
  const stageTop = padding + (heading && params.textPosition !== 'bottom' ? textReserved : 0)

  const placed: PlacedDevice[] = []

  if (resolved.length === 1 || layout === 'single') {
    const item = resolved[0]
    const maxW = item.model.isPortrait ? Math.round(innerW * 0.38) : Math.round(innerW * 0.88)
    const devW = Math.min(maxW, Math.round((innerH * item.variant.width) / item.variant.height))
    const devH = Math.round((devW * item.variant.height) / item.variant.width)
    placed.push({
      x: Math.round((width - devW) / 2),
      y: Math.round(stageTop + (innerH - devH) / 2),
      w: devW,
      h: devH,
      ...item,
    })
  } else if (layout === 'side-by-side') {
    const gap = Math.round(innerW * 0.03)
    const count = resolved.length
    const slotW = Math.floor((innerW - gap * (count - 1)) / count)
    const items = resolved.map((item) => {
      const w = Math.min(slotW, Math.round((innerH * 0.92 * item.variant.width) / item.variant.height))
      const h = Math.round((w * item.variant.height) / item.variant.width)
      return { ...item, w, h }
    })
    const totalW = items.reduce((s, d) => s + d.w, 0) + gap * (count - 1)
    const maxH = Math.max(...items.map((d) => d.h))
    let curX = Math.round((width - totalW) / 2)
    const bottomY = Math.round(stageTop + (innerH + maxH) / 2)
    for (const d of items) {
      placed.push({ x: curX, y: bottomY - d.h, ...d })
      curX += d.w + gap
    }
  } else {
    // Overlap composition (MacBook + iPhone, or 3 devices): matches studio layout
    const primary = resolved[0]
    const pMaxW = primary.model.isPortrait ? Math.round(innerW * 0.42) : Math.round(innerW * 0.78)
    const pW = Math.min(pMaxW, Math.round((innerH * 0.96 * primary.variant.width) / primary.variant.height))
    const pH = Math.round((pW * primary.variant.height) / primary.variant.width)

    const secondary = resolved[1]
    const sMaxH = Math.round(pH * (secondary.model.isPortrait ? 0.84 : 0.78))
    const sW = Math.round((sMaxH * secondary.variant.width) / secondary.variant.height)
    const sH = sMaxH

    const overlap = Math.round(sW * 0.36)
    const leftExtra = resolved[2] ? Math.round(sW * 0.65) : 0
    const groupW = pW + sW - overlap + leftExtra
    const scaleDown = groupW > innerW ? innerW / groupW : 1

    const fpW = Math.round(pW * scaleDown)
    const fpH = Math.round(pH * scaleDown)
    const fsW = Math.round(sW * scaleDown)
    const fsH = Math.round(sH * scaleDown)
    const fOverlap = Math.round(overlap * scaleDown)
    const fGroupW = fpW + fsW - fOverlap + Math.round(leftExtra * scaleDown)

    const groupLeft = Math.round((width - fGroupW) / 2) + Math.round(leftExtra * scaleDown)
    const bottomY = Math.round(stageTop + (innerH + Math.max(fpH, fsH)) / 2)

    const pX = layout === 'overlap-left' ? groupLeft + fsW - fOverlap : groupLeft
    const sX = layout === 'overlap-left' ? groupLeft : groupLeft + fpW - fOverlap

    placed.push({ x: pX, y: bottomY - fpH, w: fpW, h: fpH, ...primary })
    placed.push({ x: sX, y: bottomY - fsH, w: fsW, h: fsH, ...secondary })

    if (resolved[2]) {
      const third = resolved[2]
      const tH = Math.round(fpH * 0.78)
      const tW = Math.round((tH * third.variant.width) / third.variant.height)
      const tX = Math.max(padding, pX - Math.round(tW * 0.65))
      placed.push({ x: tX, y: bottomY - tH, w: tW, h: tH, ...third })
    }
  }

  const bgMode = params.background ?? 'magic'
  const bgMarkup =
    bgMode === 'magic'
      ? buildMagicBgMarkup(params.colors, params.magicVariant ?? 0)
      : bgMode !== 'transparent'
        ? `<rect width="100%" height="100%" fill="${escapeXml(sanitizeColor(bgMode, '#18181b'))}"/>`
        : ''

  let logoMarkup = ''
  if (params.logoDataUrl) {
    const lh = Math.max(24, Math.min(200, Math.round(params.logoSize ?? 64)))
    const lw = lh * 3
    const m = Math.max(32, Math.round(padding * 0.65))
    const pos = params.logoPosition ?? 'top-left'
    const lx = pos.endsWith('right') ? width - m - lw : m
    const ly = pos.startsWith('bottom') ? height - m - lh : m
    const align = pos.endsWith('right') ? 'xMaxYMid meet' : 'xMinYMid meet'
    logoMarkup = `<image href="${params.logoDataUrl}" x="${lx}" y="${ly}" width="${lw}" height="${lh}" preserveAspectRatio="${align}"/>`
  }

  let textMarkup = ''
  let fontStyleMarkup = ''
  if (heading) {
    fontStyleMarkup = await loadEmbeddedFontCss(params.fontFamily)
    const fontSize = Math.round(Math.min(84, Math.max(36, height * 0.056)))
    const ty =
      params.textPosition === 'bottom'
        ? height - padding - Math.round(fontSize * 0.25)
        : padding + Math.round(fontSize * 0.92)
    const ff = escapeXml(params.fontFamily || 'Inter, system-ui, -apple-system, sans-serif')
    textMarkup = `<text x="50%" y="${ty}" text-anchor="middle" fill="${escapeXml(sanitizeColor(params.textColor, '#ffffff'))}" font-family="'${ff}', Inter, system-ui, sans-serif" font-weight="700" font-size="${fontSize}" letter-spacing="-0.01em">${escapeXml(heading)}</text>`
  }

  const shadowDef = `
    <filter id="dev-shadow" x="-15%" y="-15%" width="130%" height="140%">
      <feDropShadow dx="0" dy="24" stdDeviation="22" flood-color="#000000" flood-opacity="0.42"/>
    </filter>`

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    ${fontStyleMarkup}
    <defs>${shadowDef}</defs>
    ${bgMarkup}
    ${placed.map((d, i) => renderPlacedDevice(d, i)).join('')}
    ${logoMarkup}
    ${textMarkup}
  </svg>`

  return { svg, width, height, models: placed.map((d) => d.model.id) }
}
