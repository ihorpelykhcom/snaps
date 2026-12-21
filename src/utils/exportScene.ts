import type { ExportFormat } from '@/components/right/ExportPopover'
import type { EditorState } from '@/types/editor'

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), mime, quality))
}

async function blobUrlToDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url)
    const blob = await res.blob()
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(String(reader.result ?? ''))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

/**
 * Temporarily swaps any `blob:` <img src> inside `node` to inline `data:` URLs
 * so `html-to-image` never hits `blob:` fetch/cache bugs, then restores them.
 */
async function withInlinedBlobImages<T>(node: HTMLElement, fn: () => Promise<T>): Promise<T> {
  const imgs = Array.from(node.querySelectorAll('img')).filter((img) =>
    img.src.startsWith('blob:'),
  )
  const originals = new Map<HTMLImageElement, string>()

  await Promise.all(
    imgs.map(async (img) => {
      const orig = img.src
      const dataUrl = await blobUrlToDataUrl(orig)
      if (dataUrl && dataUrl.startsWith('data:')) {
        originals.set(img, orig)
        img.src = dataUrl
      }
    }),
  )

  try {
    return await fn()
  } finally {
    for (const [img, orig] of originals.entries()) {
      img.src = orig
    }
  }
}

export const MAX_EXPORT_DIMENSION = 8192

export interface SocialExportPreset {
  id: string
  label: string
  width: number
  height: number
}

export const SOCIAL_EXPORT_PRESETS: SocialExportPreset[] = [
  { id: 'twitter', label: 'X/Twitter', width: 1600, height: 900 },
  { id: 'instagram', label: 'Instagram', width: 1080, height: 1350 },
  { id: 'linkedin', label: 'LinkedIn', width: 1200, height: 627 },
  { id: 'square', label: 'Square', width: 1080, height: 1080 },
]

export function clampExportScale(width: number, height: number, requestedScale: number): number {
  const maxAxis = Math.max(1, width, height)
  const safeRequested = Math.max(0.25, requestedScale)
  if (maxAxis * safeRequested <= MAX_EXPORT_DIMENSION) {
    return safeRequested
  }
  return Math.max(0.25, MAX_EXPORT_DIMENSION / maxAxis)
}

export function resolveExportExtension(mimeType: string, requestedFormat: ExportFormat): ExportFormat {
  const normalized = mimeType.toLowerCase()
  if (normalized.includes('image/avif')) return 'avif'
  if (normalized.includes('image/webp')) return 'webp'
  if (normalized.includes('image/jpeg')) return 'jpeg'
  if (normalized.includes('image/svg')) return 'svg'
  if (normalized.includes('image/png')) return 'png'
  return requestedFormat
}

export interface RenderedExportResult {
  blob: Blob
  format: ExportFormat
  mimeType: string
  width: number
  height: number
}

export async function renderNodeToBlob(
  node: HTMLElement,
  state: Pick<EditorState, 'canvasSize' | 'background' | 'text'>,
  format: ExportFormat,
  scale: number,
): Promise<RenderedExportResult> {
  const { toCanvas, toSvg } = await import('html-to-image')
  const effectiveScale = clampExportScale(state.canvasSize.width, state.canvasSize.height, scale)
  const outWidth = Math.round(state.canvasSize.width * effectiveScale)
  const outHeight = Math.round(state.canvasSize.height * effectiveScale)

  const baseOptions = {
    canvasWidth: state.canvasSize.width,
    canvasHeight: state.canvasSize.height,
    pixelRatio: effectiveScale,
    // CRITICAL: cacheBust: true appends `?<ts>` which breaks `blob:` URLs!
    cacheBust: false,
    // Skip remote font inlining when no text is visible on the scene (faster & zero CORS errors)
    skipFonts: !(state.text?.enabled && state.text?.visible),
    backgroundColor:
      format === 'jpeg' && state.background.kind === 'transparent' ? '#09090b' : undefined,
  }

  return withInlinedBlobImages(node, async () => {
    if (format === 'svg') {
      let svgUrl: string
      try {
        svgUrl = await toSvg(node, baseOptions)
      } catch {
        svgUrl = await toSvg(node, { ...baseOptions, skipFonts: true })
      }
      const res = await fetch(svgUrl)
      const blob = await res.blob()
      return {
        blob,
        format: 'svg',
        mimeType: blob.type || 'image/svg+xml',
        width: outWidth,
        height: outHeight,
      }
    }

    let canvas: HTMLCanvasElement
    try {
      canvas = await toCanvas(node, baseOptions)
    } catch {
      canvas = await toCanvas(node, { ...baseOptions, skipFonts: true })
    }

    if (format === 'jpeg') {
      const blob = await canvasToBlob(canvas, 'image/jpeg', 0.94)
      if (!blob) throw new Error('JPEG export failed')
      return { blob, format: 'jpeg', mimeType: blob.type || 'image/jpeg', width: outWidth, height: outHeight }
    }

    if (format === 'webp' || format === 'avif') {
      const targetMime = format === 'avif' ? 'image/avif' : 'image/webp'
      const blob =
        (await canvasToBlob(canvas, targetMime, 0.92)) ??
        (await canvasToBlob(canvas, 'image/webp', 0.94)) ??
        (await canvasToBlob(canvas, 'image/png'))
      if (!blob) throw new Error('Image export failed')
      const actualFormat = resolveExportExtension(blob.type, format)
      return {
        blob,
        format: actualFormat,
        mimeType: blob.type || `image/${actualFormat}`,
        width: outWidth,
        height: outHeight,
      }
    }

    const pngBlob = await canvasToBlob(canvas, 'image/png')
    if (!pngBlob) throw new Error('PNG export failed')
    return { blob: pngBlob, format: 'png', mimeType: pngBlob.type || 'image/png', width: outWidth, height: outHeight }
  })
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.download = filename
  link.href = url
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

export async function copyNodePngToClipboard(
  node: HTMLElement,
  state: Pick<EditorState, 'canvasSize' | 'background' | 'text'>,
): Promise<void> {
  if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
    throw new Error('Clipboard API unavailable')
  }
  const blobPromise = renderNodeToBlob(node, state, 'png', 1).then((r) => r.blob)
  try {
    // Pass Promise<Blob> synchronously inside user gesture so Chrome/Safari keep activation
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blobPromise })])
  } catch {
    const blob = await blobPromise
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
  }
}

export async function createZipFromBlobs(
  entries: Array<{ name: string; blob: Blob }>,
): Promise<Blob> {
  const { default: JSZip } = await import('jszip')
  const zip = new JSZip()
  for (const entry of entries) {
    zip.file(entry.name, entry.blob)
  }
  return zip.generateAsync({ type: 'blob' })
}
