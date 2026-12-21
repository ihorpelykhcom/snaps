import path from 'node:path'
import sharp from 'sharp'
import { MOCKUP_CATALOG, type MockupModel, type MockupVariant } from '../src/data/mockupCatalog.ts'

export type HeadlessFormat = 'png' | 'jpeg' | 'webp' | 'avif'
export type HeadlessLayout = 'overlap-right' | 'side-by-side' | 'overlap-left' | 'single'
export type HeadlessMagicStyle = 'mesh' | 'dark' | 'soft' | 'diagonal'

export interface RenderDeviceInput {
  /** Local file path, data URL, base64 string, or raw Buffer */
  image: Buffer | string
  /** Catalog model ID or partial name (e.g. 'macbook-air-13', 'iphone-16-pro') */
  device?: string
  /** Variant ID or color label (e.g. 'silver', 'natural titanium') */
  variant?: string
  fit?: 'cover-top' | 'cover-center' | 'contain'
}

export type LogoPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

export interface RenderShotRequest {
  devices: RenderDeviceInput[]
  background?: 'transparent' | 'magic' | string
  magicStyle?: HeadlessMagicStyle
  magicColors?: string[]
  layout?: HeadlessLayout
  width?: number
  height?: number
  padding?: number
  shadow?: boolean
  text?: string
  textPosition?: 'top' | 'bottom'
  textColor?: string
  textSize?: number
  logo?: Buffer | string
  logoPosition?: LogoPosition
  logoSize?: number
  format?: HeadlessFormat
}

export interface RenderShotResult {
  buffer: Buffer
  width: number
  height: number
  format: HeadlessFormat
  mimeType: string
  palette: string[]
}

const PUBLIC_DIR = path.resolve(import.meta.dirname, '../public')

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  let h = 0
  let s = 0
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0)
    else if (max === gn) h = (bn - rn) / d + 2
    else h = (rn - gn) / d + 4
    h *= 60
  }
  return [h, s, l]
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = ((h % 360) + 360) % 360
  const sn = clamp(s, 0, 1)
  const ln = clamp(l, 0, 1)
  const c = (1 - Math.abs(2 * ln - 1)) * sn
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1))
  const m = ln - c / 2
  let r1 = 0
  let g1 = 0
  let b1 = 0
  if (hn < 60) [r1, g1, b1] = [c, x, 0]
  else if (hn < 120) [r1, g1, b1] = [x, c, 0]
  else if (hn < 180) [r1, g1, b1] = [0, c, x]
  else if (hn < 240) [r1, g1, b1] = [0, x, c]
  else if (hn < 300) [r1, g1, b1] = [x, 0, c]
  else [r1, g1, b1] = [c, 0, x]
  return [Math.round((r1 + m) * 255), Math.round((g1 + m) * 255), Math.round((b1 + m) * 255)]
}

function rgbToHex(r: number, g: number, b: number): string {
  const h = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0')
  return `#${h(r)}${h(g)}${h(b)}`
}

function hueDistance(h1: number, h2: number): number {
  const d = Math.abs(h1 - h2) % 360
  return d > 180 ? 360 - d : d
}

export async function extractPaletteFromBuffer(buf: Buffer): Promise<string[]> {
  try {
    const { data, info } = await sharp(buf)
      .resize(64, 64, { fit: 'cover' })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true })

    const surfaceBuckets = new Map<string, { r: number; g: number; b: number; count: number }>()
    const sectors = Array.from({ length: 18 }, () => ({
      weight: 0,
      hSin: 0,
      hCos: 0,
      sSum: 0,
      lSum: 0,
      count: 0,
    }))

    for (let i = 0; i < data.length; i += info.channels) {
      if (data[i + 3] < 200) continue
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]

      const skey = `${r >> 3}-${g >> 3}-${b >> 3}`
      const sb = surfaceBuckets.get(skey)
      if (sb) {
        sb.r += r
        sb.g += g
        sb.b += b
        sb.count++
      } else {
        surfaceBuckets.set(skey, { r, g, b, count: 1 })
      }

      const [h, s, l] = rgbToHsl(r, g, b)
      if (s < 0.1 || l < 0.06 || l > 0.94) continue

      const idx = Math.floor((((h % 360) + 360) % 360) / 20) % 18
      const w = 0.6 + s * 0.85
      const rad = (h * Math.PI) / 180
      const sec = sectors[idx]
      sec.weight += w
      sec.hSin += Math.sin(rad) * w
      sec.hCos += Math.cos(rad) * w
      sec.sSum += s * w
      sec.lSum += l * w
      sec.count++
    }

    let topSurface = { r: 255, g: 255, b: 255, count: 0 }
    for (const sb of surfaceBuckets.values()) {
      if (sb.count > topSurface.count) topSurface = sb
    }
    const siteBase =
      topSurface.count > 0
        ? rgbToHex(
            topSurface.r / topSurface.count,
            topSurface.g / topSurface.count,
            topSurface.b / topSurface.count,
          )
        : '#ffffff'

    const ranked = sectors
      .filter((s) => s.count >= 3 && s.weight > 0)
      .map((s) => ({
        h: ((Math.atan2(s.hSin, s.hCos) * 180) / Math.PI + 360) % 360,
        s: s.sSum / s.weight,
        l: s.lSum / s.weight,
        weight: s.weight,
      }))
      .sort((a, b) => b.weight - a.weight)

    const primary = ranked[0]
      ? { h: ranked[0].h, s: clamp(ranked[0].s, 0.24, 0.45), l: clamp(ranked[0].l, 0.38, 0.54) }
      : { h: 300, s: 0.3, l: 0.48 }

    const contrastCand = ranked.find((c) => hueDistance(c.h, primary.h) >= 70 && c.s >= 0.16)
    const contrast = contrastCand
      ? {
          h: contrastCand.h,
          s: clamp(contrastCand.s, 0.34, 0.52),
          l: clamp(contrastCand.l, 0.48, 0.6),
        }
      : { h: (primary.h + 135) % 360, s: 0.42, l: 0.56 }

    const softBrand = { h: primary.h, s: primary.s * 0.75, l: 0.74 }
    const lightBrand = { h: primary.h, s: primary.s * 0.6, l: 0.88 }

    return [
      siteBase,
      rgbToHex(...hslToRgb(primary.h, primary.s, primary.l)),
      rgbToHex(...hslToRgb(contrast.h, contrast.s, contrast.l)),
      rgbToHex(...hslToRgb(softBrand.h, softBrand.s, softBrand.l)),
      rgbToHex(...hslToRgb(lightBrand.h, lightBrand.s, lightBrand.l)),
    ]
  } catch {
    return ['#ffffff', '#7c4d7a', '#56b4ba', '#c5a8cf', '#e8dced']
  }
}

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
    MOCKUP_CATALOG.find(
      (m) => m.id.includes(q) || m.name.toLowerCase().includes(q),
    ) ??
    MOCKUP_CATALOG.find((m) => m.id === defaults[0]) ??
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

function loadImageInput(input: Buffer | string): Buffer {
  if (Buffer.isBuffer(input)) return input
  const trimmed = input.trim()
  if (trimmed.startsWith('data:')) {
    if (!/^data:image\/(png|jpe?g|webp|avif|gif);base64,/i.test(trimmed)) {
      throw new Error('Unsupported image data URL format (allowed: png, jpeg, webp, avif, gif)')
    }
    const base64 = trimmed.slice(trimmed.indexOf(',') + 1)
    return Buffer.from(base64, 'base64')
  }
  if (/^[A-Za-z0-9+/=\s]+$/.test(trimmed) && trimmed.length > 0) {
    return Buffer.from(trimmed, 'base64')
  }
  throw new Error('Invalid image input: provide a Buffer, base64 string, or data:image/...;base64,... URL')
}

export function buildMagicBackgroundSvg(
  width: number,
  height: number,
  palette: string[],
  style: HeadlessMagicStyle,
): Buffer {
  const siteBase = escapeXml(sanitizeColor(palette[0], '#ffffff'))
  const brand = escapeXml(sanitizeColor(palette[1], '#7c4d7a'))
  const contrast = escapeXml(sanitizeColor(palette[2], '#56b4ba'))
  const softBrand = escapeXml(sanitizeColor(palette[3], '#c5a8cf'))
  const lightBrand = escapeXml(sanitizeColor(palette[4], '#e8dced'))

  if (style === 'dark') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#060609"/>
          <stop offset="100%" stop-color="#0e0c14"/>
        </linearGradient>
        <radialGradient id="g1" cx="50%" cy="96%" r="65%">
          <stop offset="0%" stop-color="${brand}" stop-opacity="0.92"/>
          <stop offset="45%" stop-color="${contrast}" stop-opacity="0.4"/>
          <stop offset="100%" stop-color="${brand}" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="g2" cx="20%" cy="95%" r="50%">
          <stop offset="0%" stop-color="${contrast}" stop-opacity="0.65"/>
          <stop offset="100%" stop-color="${contrast}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#bg)"/>
      <rect width="100%" height="100%" fill="url(#g1)"/>
      <rect width="100%" height="100%" fill="url(#g2)"/>
    </svg>`
    return Buffer.from(svg)
  }

  if (style === 'diagonal') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <defs>
        <linearGradient id="diag" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${contrast}"/>
          <stop offset="48%" stop-color="${lightBrand}"/>
          <stop offset="100%" stop-color="${brand}"/>
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#diag)"/>
    </svg>`
    return Buffer.from(svg)
  }

  if (style === 'soft') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <defs>
        <linearGradient id="soft" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${siteBase}"/>
          <stop offset="100%" stop-color="${lightBrand}"/>
        </linearGradient>
        <radialGradient id="g1" cx="85%" cy="90%" r="68%">
          <stop offset="0%" stop-color="${softBrand}" stop-opacity="0.92"/>
          <stop offset="100%" stop-color="${softBrand}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#soft)"/>
      <rect width="100%" height="100%" fill="url(#g1)"/>
    </svg>`
    return Buffer.from(svg)
  }

  // Default: Signature 4-corner Shots.so Mesh
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs>
      <radialGradient id="tl" cx="8%" cy="8%" r="68%">
        <stop offset="0%" stop-color="${contrast}" stop-opacity="0.95"/>
        <stop offset="100%" stop-color="${contrast}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="tr" cx="96%" cy="10%" r="74%">
        <stop offset="0%" stop-color="${brand}" stop-opacity="0.96"/>
        <stop offset="100%" stop-color="${brand}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="bl" cx="10%" cy="94%" r="72%">
        <stop offset="0%" stop-color="${siteBase}" stop-opacity="1"/>
        <stop offset="40%" stop-color="${siteBase}" stop-opacity="0.85"/>
        <stop offset="100%" stop-color="${siteBase}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="br" cx="94%" cy="94%" r="70%">
        <stop offset="0%" stop-color="${softBrand}" stop-opacity="0.92"/>
        <stop offset="100%" stop-color="${softBrand}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="${lightBrand}"/>
    <rect width="100%" height="100%" fill="url(#tl)"/>
    <rect width="100%" height="100%" fill="url(#tr)"/>
    <rect width="100%" height="100%" fill="url(#bl)"/>
    <rect width="100%" height="100%" fill="url(#br)"/>
  </svg>`
  return Buffer.from(svg)
}

export function escapeXml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

async function renderSingleDeviceComposite(
  screenshotBuf: Buffer,
  variant: MockupVariant,
  targetWidth: number,
  fit: 'cover-top' | 'cover-center' | 'contain' = 'cover-top',
): Promise<{ buffer: Buffer; width: number; height: number }> {
  const frameRel = decodeURIComponent(variant.imageSrc).replace(/^\/+/, '')
  const framePath = path.join(PUBLIC_DIR, frameRel)
  const targetHeight = Math.max(1, Math.round((targetWidth * variant.height) / variant.width))

  const screenLeft = Math.round((variant.screen.left / 100) * targetWidth)
  const screenTop = Math.round((variant.screen.top / 100) * targetHeight)
  const screenW = Math.max(1, Math.round((variant.screen.width / 100) * targetWidth))
  const screenH = Math.max(1, Math.round((variant.screen.height / 100) * targetHeight))

  const resizedScreenshot = await sharp(screenshotBuf)
    .resize(screenW, screenH, {
      fit: fit === 'contain' ? 'contain' : 'cover',
      position: fit === 'cover-top' ? 'top' : 'centre',
      background: { r: 10, g: 10, b: 12, alpha: 1 },
    })
    .png()
    .toBuffer()

  const resizedFrame = await sharp(framePath)
    .resize(targetWidth, targetHeight, { fit: 'fill' })
    .png()
    .toBuffer()

  const combined = await sharp({
    create: {
      width: targetWidth,
      height: targetHeight,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([
      { input: resizedScreenshot, left: screenLeft, top: screenTop },
      { input: resizedFrame, left: 0, top: 0 },
    ])
    .png()
    .toBuffer()

  return { buffer: combined, width: targetWidth, height: targetHeight }
}

export async function renderShot(req: RenderShotRequest): Promise<RenderShotResult> {
  if (!req.devices || req.devices.length === 0) {
    throw new Error('At least one device with an image is required')
  }

  const width = clamp(Math.round(req.width ?? 1920), 320, 6000)
  const height = clamp(Math.round(req.height ?? 1280), 320, 6000)
  const padding = clamp(Math.round(req.padding ?? 72), 0, 300)
  const format: HeadlessFormat = req.format ?? 'png'
  const layout: HeadlessLayout =
    req.devices.length === 1 ? 'single' : (req.layout ?? 'overlap-right')

  const deviceInputs = req.devices.slice(0, 3).map((d, i) => {
    const imgBuf = loadImageInput(d.image)
    const { model, variant } = resolveModelAndVariant(d.device, d.variant, i)
    return { imgBuf, model, variant, fit: d.fit ?? 'cover-top' as const }
  })

  const palette =
    req.magicColors && req.magicColors.length >= 5
      ? req.magicColors.map((c) => sanitizeColor(c, '#7c4d7a'))
      : await extractPaletteFromBuffer(deviceInputs[0].imgBuf)

  // Base Canvas
  let canvas: sharp.Sharp
  const bgMode = req.background ?? 'magic'
  if (bgMode === 'transparent') {
    canvas = sharp({
      create: {
        width,
        height,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
  } else if (bgMode === 'magic') {
    const svg = buildMagicBackgroundSvg(width, height, palette, req.magicStyle ?? 'mesh')
    canvas = sharp(svg).resize(width, height)
  } else {
    // Solid CSS/hex color
    if (!isSafeCssColor(bgMode)) {
      throw new Error('Invalid background color')
    }
    canvas = sharp({
      create: {
        width,
        height,
        channels: 4,
        background: bgMode.trim(),
      },
    })
  }

  const textReserved = req.text ? Math.round((req.textSize ?? 64) * 1.9) : 0
  const innerW = Math.max(200, width - padding * 2)
  const innerH = Math.max(200, height - padding * 2 - textReserved)
  const stageTop = padding + (req.text && req.textPosition !== 'bottom' ? textReserved : 0)

  const composites: sharp.OverlayOptions[] = []

  // Render devices according to layout & count
  if (layout === 'single' || deviceInputs.length === 1) {
    const d = deviceInputs[0]
    const maxW = d.model.isPortrait ? Math.round(innerW * 0.34) : Math.round(innerW * 0.86)
    const fitByH = Math.round((innerH * d.variant.width) / d.variant.height)
    const targetW = Math.min(maxW, fitByH)
    const rendered = await renderSingleDeviceComposite(d.imgBuf, d.variant, targetW, d.fit)
    composites.push({
      input: rendered.buffer,
      left: Math.round((width - rendered.width) / 2),
      top: Math.round(stageTop + (innerH - rendered.height) / 2),
    })
  } else if (deviceInputs.length === 2) {
    const [d1, d2] = deviceInputs
    const d1MaxW = Math.round(innerW * (layout === 'side-by-side' ? 0.68 : 0.78))
    const d1FitH = Math.round((innerH * d1.variant.width) / d1.variant.height)
    const d1W = Math.min(d1MaxW, d1FitH)
    const r1 = await renderSingleDeviceComposite(d1.imgBuf, d1.variant, d1W, d1.fit)

    const d2Scale = d2.model.isPortrait ? 0.28 : 0.48
    const d2W = Math.min(
      Math.round(r1.width * d2Scale),
      Math.round((innerH * 0.88 * d2.variant.width) / d2.variant.height),
    )
    const r2 = await renderSingleDeviceComposite(d2.imgBuf, d2.variant, d2W, d2.fit)

    const baselineY = Math.round(stageTop + (innerH + r1.height) / 2)

    if (layout === 'side-by-side') {
      const gap = Math.round(innerW * 0.04)
      const totalW = r1.width + gap + r2.width
      const startX = Math.round((width - totalW) / 2)
      composites.push(
        { input: r1.buffer, left: startX, top: baselineY - r1.height },
        { input: r2.buffer, left: startX + r1.width + gap, top: baselineY - r2.height },
      )
    } else if (layout === 'overlap-left') {
      const r1Left = Math.round((width - r1.width) / 2 + r2.width * 0.25)
      const r2Left = Math.max(padding, r1Left - Math.round(r2.width * 0.45))
      composites.push(
        { input: r1.buffer, left: r1Left, top: baselineY - r1.height },
        { input: r2.buffer, left: r2Left, top: baselineY - r2.height },
      )
    } else {
      // overlap-right
      const r1Left = Math.round((width - r1.width) / 2 - r2.width * 0.25)
      const r2Left = Math.min(width - padding - r2.width, r1Left + r1.width - Math.round(r2.width * 0.55))
      composites.push(
        { input: r1.buffer, left: r1Left, top: baselineY - r1.height },
        { input: r2.buffer, left: r2Left, top: baselineY - r2.height },
      )
    }
  } else {
    // 3 devices: Trio Showcase
    const [d1, d2, d3] = deviceInputs
    const d1W = Math.min(
      Math.round(innerW * 0.7),
      Math.round((innerH * d1.variant.width) / d1.variant.height),
    )
    const r1 = await renderSingleDeviceComposite(d1.imgBuf, d1.variant, d1W, d1.fit)
    const r3W = Math.round(r1.width * (d3.model.isPortrait ? 0.34 : 0.42))
    const r3 = await renderSingleDeviceComposite(d3.imgBuf, d3.variant, r3W, d3.fit)
    const r2W = Math.round(r1.width * (d2.model.isPortrait ? 0.26 : 0.36))
    const r2 = await renderSingleDeviceComposite(d2.imgBuf, d2.variant, r2W, d2.fit)

    const baselineY = Math.round(stageTop + (innerH + r1.height) / 2)
    const centerLeft = Math.round((width - r1.width) / 2)

    composites.push(
      { input: r1.buffer, left: centerLeft, top: baselineY - r1.height },
      { input: r3.buffer, left: Math.max(padding, centerLeft - Math.round(r3.width * 0.35)), top: baselineY - r3.height },
      { input: r2.buffer, left: Math.min(width - padding - r2.width, centerLeft + r1.width - Math.round(r2.width * 0.65)), top: baselineY - r2.height },
    )
  }

  // Optional SVG Text Overlay
  if (req.text && req.text.trim()) {
    const fontSize = clamp(Math.round(req.textSize ?? 64), 20, 180)
    const color = sanitizeColor(req.textColor, '#ffffff')
    const y =
      req.textPosition === 'bottom'
        ? height - padding - Math.round(fontSize * 0.35)
        : padding + Math.round(fontSize * 1.05)
    const textSvg = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
        <text x="50%" y="${y}" text-anchor="middle" fill="${escapeXml(color)}" font-family="Inter, system-ui, -apple-system, sans-serif" font-weight="700" font-size="${fontSize}">${escapeXml(req.text.trim())}</text>
      </svg>`,
    )
    composites.push({ input: textSvg, left: 0, top: 0 })
  }

  // Optional Logo Overlay
  if (req.logo) {
    const logoBuf = loadImageInput(req.logo)
    const targetLogoH = clamp(Math.round(req.logoSize ?? 64), 24, 240)
    const logoMeta = await sharp(logoBuf).metadata()
    const aspect = (logoMeta.width ?? targetLogoH) / Math.max(1, logoMeta.height ?? targetLogoH)
    const targetLogoW = Math.min(Math.round(width * 0.35), Math.max(1, Math.round(targetLogoH * aspect)))
    const resizedLogo = await sharp(logoBuf)
      .resize(targetLogoW, targetLogoH, { fit: 'inside' })
      .png()
      .toBuffer()
    const resizedMeta = await sharp(resizedLogo).metadata()
    const lw = resizedMeta.width ?? targetLogoW
    const lh = resizedMeta.height ?? targetLogoH
    const margin = Math.max(32, Math.round(padding * 0.65))
    const pos = req.logoPosition ?? 'top-left'
    const logoLeft = pos.endsWith('right') ? width - margin - lw : margin
    const logoTop = pos.startsWith('bottom') ? height - margin - lh : margin
    composites.push({ input: resizedLogo, left: logoLeft, top: logoTop })
  }

  let pipeline = canvas.composite(composites)
  let mimeType = 'image/png'
  if (format === 'jpeg') {
    pipeline = pipeline.flatten({ background: '#09090b' }).jpeg({ quality: 94 })
    mimeType = 'image/jpeg'
  } else if (format === 'webp') {
    pipeline = pipeline.webp({ quality: 94 })
    mimeType = 'image/webp'
  } else if (format === 'avif') {
    pipeline = pipeline.avif({ quality: 82 })
    mimeType = 'image/avif'
  } else {
    pipeline = pipeline.png()
  }

  const buffer = await pipeline.toBuffer()
  return { buffer, width, height, format, mimeType, palette }
}
