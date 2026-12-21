import http from 'node:http'
import { MOCKUP_CATALOG, MOCKUP_CATEGORIES } from '../src/data/mockupCatalog.ts'
import {
  extractPaletteFromBuffer,
  renderShot,
  type HeadlessFormat,
  type HeadlessLayout,
  type HeadlessMagicStyle,
  type LogoPosition,
  type RenderDeviceInput,
  type RenderShotRequest,
} from './render.ts'

const PORT = Number(process.env.SNAPS_PORT || process.env.PORT || 3456)
const MAX_BODY_BYTES = 10 * 1024 * 1024 // 10 MB
const RATE_LIMIT_WINDOW_MS = 60_000
const RATE_LIMIT_WRITE_MAX = 60
const RATE_LIMIT_READ_MAX = 120
const MAX_RATE_BUCKETS = 2000

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
}

const rateBuckets = new Map<string, number[]>()

function checkLocalRateLimit(key: string, maxRequests: number): boolean {
  const now = Date.now()
  const cutoff = now - RATE_LIMIT_WINDOW_MS
  if (rateBuckets.size >= MAX_RATE_BUCKETS) {
    for (const [k, ts] of rateBuckets) {
      const fresh = ts.filter((t) => t > cutoff)
      if (fresh.length === 0) rateBuckets.delete(k)
      else rateBuckets.set(k, fresh)
    }
    if (rateBuckets.size >= MAX_RATE_BUCKETS) {
      const oldestKey = rateBuckets.keys().next().value
      if (oldestKey !== undefined) rateBuckets.delete(oldestKey)
    }
  }
  const existing = (rateBuckets.get(key) ?? []).filter((t) => t > cutoff)
  if (existing.length >= maxRequests) {
    rateBuckets.set(key, existing)
    return false
  }
  existing.push(now)
  rateBuckets.set(key, existing)
  return true
}

function getClientKey(req: http.IncomingMessage): string {
  const fwd = req.headers['x-forwarded-for']
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim()
  return req.socket.remoteAddress || 'unknown'
}

class PayloadTooLargeError extends Error {
  constructor(message = 'Request body exceeds 10 MB limit') {
    super(message)
    this.name = 'PayloadTooLargeError'
  }
}

function sendJson(res: http.ServerResponse, status: number, data: unknown) {
  const body = JSON.stringify(data, null, 2)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    ...SECURITY_HEADERS,
  })
  res.end(body)
}

async function readBodyBuffer(req: http.IncomingMessage): Promise<Buffer> {
  const contentLen = Number(req.headers['content-length'] ?? '0')
  if (Number.isFinite(contentLen) && contentLen > MAX_BODY_BYTES) {
    throw new PayloadTooLargeError()
  }
  const chunks: Buffer[] = []
  let total = 0
  for await (const chunk of req) {
    const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk
    total += buf.length
    if (total > MAX_BODY_BYTES) {
      throw new PayloadTooLargeError()
    }
    chunks.push(buf)
  }
  return Buffer.concat(chunks)
}

function parseSize(sizeStr?: string | null): { width?: number; height?: number } {
  if (!sizeStr) return {}
  const match = sizeStr.trim().match(/^(\d{3,4})[x×:](\d{3,4})$/i)
  if (!match) return {}
  return { width: Number(match[1]), height: Number(match[2]) }
}

function buildOpenApiSpec(origin: string) {
  return {
    openapi: '3.0.3',
    info: {
      title: 'Snaps Mockup API',
      version: '1.0.0',
      description: 'Headless device mockup renderer for static screenshots (curl, CLI, MCP).',
    },
    servers: [{ url: origin }],
    paths: {
      '/health': {
        get: { summary: 'Health check', responses: { '200': { description: 'OK' } } },
      },
      '/v1/devices': {
        get: {
          summary: 'List all available device models and color variants',
          parameters: [
            { name: 'category', in: 'query', schema: { type: 'string' } },
            { name: 'q', in: 'query', schema: { type: 'string' } },
          ],
          responses: { '200': { description: 'Device catalog JSON' } },
        },
      },
      '/v1/render': {
        post: {
          summary: 'Render a static mockup image (PNG / JPEG / WebP)',
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  required: ['image'],
                  properties: {
                    image: { type: 'string', format: 'binary' },
                    device: { type: 'string', example: 'macbook-air-13' },
                    variant: { type: 'string', example: 'silver' },
                    image2: { type: 'string', format: 'binary' },
                    device2: { type: 'string', example: 'iphone-16-pro' },
                    variant2: { type: 'string', example: 'natural titanium' },
                    image3: { type: 'string', format: 'binary' },
                    device3: { type: 'string', example: 'ipad-pro-11' },
                    background: { type: 'string', example: 'magic' },
                    magicStyle: { type: 'string', enum: ['mesh', 'dark', 'soft', 'diagonal'] },
                    layout: {
                      type: 'string',
                      enum: ['overlap-right', 'side-by-side', 'overlap-left', 'single'],
                    },
                    size: { type: 'string', example: '1920x1280' },
                    width: { type: 'integer', example: 1920 },
                    height: { type: 'integer', example: 1280 },
                    padding: { type: 'integer', example: 72 },
                    text: { type: 'string' },
                    textPosition: { type: 'string', enum: ['top', 'bottom'] },
                    textColor: { type: 'string', example: '#ffffff' },
                    logo: { type: 'string', format: 'binary' },
                    logoPosition: {
                      type: 'string',
                      enum: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
                    },
                    logoSize: { type: 'integer', example: 64 },
                    format: { type: 'string', enum: ['png', 'jpeg', 'webp', 'avif'] },
                  },
                },
              },
              'application/json': {
                schema: { type: 'object' },
              },
            },
          },
          responses: {
            '200': {
              description: 'Rendered image binary',
              content: { 'image/png': {}, 'image/jpeg': {}, 'image/webp': {}, 'image/avif': {} },
            },
          },
        },
      },
    },
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? `localhost:${PORT}`}`)

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      ...SECURITY_HEADERS,
    })
    res.end()
    return
  }

  try {
    const clientIp = getClientKey(req)
    const isWriteRoute = req.method === 'POST'
    if (!checkLocalRateLimit(`${isWriteRoute ? 'w' : 'r'}:${clientIp}`, isWriteRoute ? RATE_LIMIT_WRITE_MAX : RATE_LIMIT_READ_MAX)) {
      sendJson(res, 429, { error: 'Too many requests' })
      return
    }

    if (req.method === 'GET' && url.pathname === '/health') {
      sendJson(res, 200, {
        ok: true,
        service: 'snaps-api',
        models: MOCKUP_CATALOG.length,
        categories: MOCKUP_CATEGORIES,
      })
      return
    }

    if (req.method === 'GET' && url.pathname === '/v1/openapi.json') {
      sendJson(res, 200, buildOpenApiSpec(url.origin))
      return
    }

    if (req.method === 'GET' && url.pathname === '/v1/devices') {
      const cat = url.searchParams.get('category')?.toLowerCase().trim()
      const q = url.searchParams.get('q')?.toLowerCase().trim()
      const items = MOCKUP_CATALOG.filter((m) => {
        if (cat && m.category.toLowerCase() !== cat) return false
        if (q && !m.name.toLowerCase().includes(q) && !m.id.toLowerCase().includes(q)) return false
        return true
      }).map((m) => ({
        id: m.id,
        name: m.name,
        category: m.category,
        resolution: m.resolution,
        isPortrait: m.isPortrait,
        variants: m.variants.map((v) => ({ id: v.id, label: v.label })),
      }))
      sendJson(res, 200, { total: items.length, categories: MOCKUP_CATEGORIES, devices: items })
      return
    }

    if (req.method === 'POST' && url.pathname === '/v1/render') {
      const contentType = req.headers['content-type'] ?? ''
      const rawBody = await readBodyBuffer(req)
      let renderReq: RenderShotRequest

      if (contentType.includes('multipart/form-data')) {
        const webReq = new Request(url.toString(), {
          method: 'POST',
          headers: { 'content-type': contentType },
          body: new Uint8Array(rawBody),
        })
        const form = await webReq.formData()

        const devices: RenderDeviceInput[] = []
        const slots = [
          { img: 'image', dev: 'device', var: 'variant', fit: 'fit' },
          { img: 'image2', dev: 'device2', var: 'variant2', fit: 'fit2' },
          { img: 'image3', dev: 'device3', var: 'variant3', fit: 'fit3' },
        ]
        for (const s of slots) {
          const entry = form.get(s.img)
          if (entry && typeof entry !== 'string') {
            const arrBuf = await entry.arrayBuffer()
            devices.push({
              image: Buffer.from(arrBuf),
              device: form.get(s.dev)?.toString(),
              variant: form.get(s.var)?.toString(),
              fit: (form.get(s.fit)?.toString() as RenderDeviceInput['fit']) || undefined,
            })
          }
        }

        const parsedSize = parseSize(form.get('size')?.toString())
        const w = Number(form.get('width')) || parsedSize.width
        const h = Number(form.get('height')) || parsedSize.height

        const logoEntry = form.get('logo')
        let logoBuf: Buffer | undefined
        if (logoEntry && typeof logoEntry !== 'string') {
          logoBuf = Buffer.from(await logoEntry.arrayBuffer())
        }

        renderReq = {
          devices,
          background: form.get('background')?.toString() || 'magic',
          magicStyle: (form.get('magicStyle')?.toString() as HeadlessMagicStyle) || 'mesh',
          layout: (form.get('layout')?.toString() as HeadlessLayout) || undefined,
          width: w || undefined,
          height: h || undefined,
          padding: form.get('padding') ? Number(form.get('padding')) : undefined,
          text: form.get('text')?.toString() || undefined,
          textPosition: (form.get('textPosition')?.toString() as 'top' | 'bottom') || 'top',
          textColor: form.get('textColor')?.toString() || '#ffffff',
          textSize: form.get('textSize') ? Number(form.get('textSize')) : undefined,
          logo: logoBuf,
          logoPosition: (form.get('logoPosition')?.toString() as LogoPosition) || undefined,
          logoSize: form.get('logoSize') ? Number(form.get('logoSize')) : undefined,
          format: (form.get('format')?.toString() as HeadlessFormat) || 'png',
        }
      } else {
        const json = JSON.parse(rawBody.toString('utf8')) as RenderShotRequest & {
          size?: string
          image?: string
          device?: string
          variant?: string
        }
        const parsedSize = parseSize(json.size)
        const devices: RenderDeviceInput[] =
          json.devices && json.devices.length > 0
            ? json.devices
            : json.image
              ? [{ image: json.image, device: json.device, variant: json.variant }]
              : []

        renderReq = {
          ...json,
          devices,
          width: json.width ?? parsedSize.width,
          height: json.height ?? parsedSize.height,
        }
      }

      const result = await renderShot(renderReq)
      res.writeHead(200, {
        'Content-Type': result.mimeType,
        'Content-Length': result.buffer.length,
        'Access-Control-Allow-Origin': '*',
        'X-Snaps-Width': String(result.width),
        'X-Snaps-Height': String(result.height),
        'X-Snaps-Palette': result.palette.join(','),
        ...SECURITY_HEADERS,
      })
      res.end(result.buffer)
      return
    }

    if (req.method === 'POST' && url.pathname === '/mcp') {
      const raw = await readBodyBuffer(req)
      const rpc = JSON.parse(raw.toString('utf8')) as {
        jsonrpc?: string
        id?: string | number | null
        method?: string
        params?: { name?: string; arguments?: Record<string, unknown> }
      }

      if (rpc.method === 'initialize') {
        sendJson(res, 200, {
          jsonrpc: '2.0',
          id: rpc.id ?? null,
          result: {
            protocolVersion: '2024-11-05',
            serverInfo: { name: 'snaps-mcp', version: '1.0.0' },
            capabilities: { tools: {} },
          },
        })
        return
      }

      if (rpc.method === 'tools/list') {
        sendJson(res, 200, {
          jsonrpc: '2.0',
          id: rpc.id ?? null,
          result: {
            tools: [
              {
                name: 'list_devices',
                description: 'List all available Snaps mockup device models and color variants.',
                inputSchema: {
                  type: 'object',
                  properties: {
                    category: { type: 'string' },
                    query: { type: 'string' },
                  },
                },
              },
              {
                name: 'render_mockup',
                description:
                  'Render a static device mockup PNG/JPEG/WebP from base64 image(s) and return base64 image data.',
                inputSchema: {
                  type: 'object',
                  required: ['imageBase64'],
                  properties: {
                    imageBase64: { type: 'string' },
                    device: { type: 'string' },
                    variant: { type: 'string' },
                    image2Base64: { type: 'string' },
                    device2: { type: 'string' },
                    background: { type: 'string' },
                    magicStyle: { type: 'string', enum: ['mesh', 'dark', 'soft', 'diagonal'] },
                    layout: {
                      type: 'string',
                      enum: ['overlap-right', 'side-by-side', 'overlap-left', 'single'],
                    },
                    width: { type: 'number' },
                    height: { type: 'number' },
                    text: { type: 'string' },
                    logoBase64: { type: 'string' },
                    logoPosition: {
                      type: 'string',
                      enum: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
                    },
                    logoSize: { type: 'number' },
                    format: { type: 'string', enum: ['png', 'jpeg', 'webp', 'avif'] },
                  },
                },
              },
              {
                name: 'extract_magic_palette',
                description: 'Extract 5 Magic colors from a base64 screenshot.',
                inputSchema: {
                  type: 'object',
                  required: ['imageBase64'],
                  properties: { imageBase64: { type: 'string' } },
                },
              },
            ],
          },
        })
        return
      }

      if (rpc.method === 'tools/call') {
        const toolName = rpc.params?.name
        const a = rpc.params?.arguments ?? {}

        if (toolName === 'list_devices') {
          const cat = typeof a.category === 'string' ? a.category.toLowerCase().trim() : ''
          const q = typeof a.query === 'string' ? a.query.toLowerCase().trim() : ''
          const items = MOCKUP_CATALOG.filter((m) => {
            if (cat && m.category.toLowerCase() !== cat) return false
            if (q && !m.name.toLowerCase().includes(q) && !m.id.toLowerCase().includes(q)) return false
            return true
          }).map((m) => ({
            id: m.id,
            name: m.name,
            category: m.category,
            resolution: m.resolution,
            variants: m.variants.map((v) => v.label),
          }))
          sendJson(res, 200, {
            jsonrpc: '2.0',
            id: rpc.id ?? null,
            result: { content: [{ type: 'text', text: JSON.stringify({ total: items.length, devices: items }, null, 2) }] },
          })
          return
        }

        if (toolName === 'extract_magic_palette') {
          const b64 = String(a.imageBase64 ?? '').replace(/^data:[^;]+;base64,/, '')
          const palette = await extractPaletteFromBuffer(Buffer.from(b64, 'base64'))
          sendJson(res, 200, {
            jsonrpc: '2.0',
            id: rpc.id ?? null,
            result: { content: [{ type: 'text', text: JSON.stringify({ palette }) }] },
          })
          return
        }

        if (toolName === 'render_mockup') {
          const devices: RenderDeviceInput[] = [
            {
              image: String(a.imageBase64 ?? ''),
              device: typeof a.device === 'string' ? a.device : undefined,
              variant: typeof a.variant === 'string' ? a.variant : undefined,
            },
          ]
          if (typeof a.image2Base64 === 'string' && a.image2Base64) {
            devices.push({
              image: a.image2Base64,
              device: typeof a.device2 === 'string' ? a.device2 : undefined,
            })
          }
          const result = await renderShot({
            devices,
            background: typeof a.background === 'string' ? a.background : 'magic',
            magicStyle: (a.magicStyle as HeadlessMagicStyle) || 'mesh',
            layout: (a.layout as HeadlessLayout) || undefined,
            width: typeof a.width === 'number' ? a.width : undefined,
            height: typeof a.height === 'number' ? a.height : undefined,
            text: typeof a.text === 'string' ? a.text : undefined,
            logo: typeof a.logoBase64 === 'string' && a.logoBase64 ? a.logoBase64 : undefined,
            logoPosition: (a.logoPosition as LogoPosition) || undefined,
            logoSize: typeof a.logoSize === 'number' ? a.logoSize : undefined,
            format: (a.format as HeadlessFormat) || 'png',
          })
          sendJson(res, 200, {
            jsonrpc: '2.0',
            id: rpc.id ?? null,
            result: {
              content: [
                {
                  type: 'image',
                  data: result.buffer.toString('base64'),
                  mimeType: result.mimeType,
                },
                {
                  type: 'text',
                  text: JSON.stringify({
                    width: result.width,
                    height: result.height,
                    format: result.format,
                    palette: result.palette,
                  }),
                },
              ],
            },
          })
          return
        }
      }

      sendJson(res, 200, {
        jsonrpc: '2.0',
        id: rpc.id ?? null,
        error: { code: -32601, message: `Method not found: ${rpc.method}` },
      })
      return
    }

    sendJson(res, 404, {
      error: 'Not found',
      endpoints: ['/health', '/v1/devices', '/v1/render', '/v1/openapi.json', '/mcp'],
    })
  } catch (err) {
    const status = err instanceof PayloadTooLargeError ? 413 : 400
    const message = err instanceof Error ? err.message : 'Internal server error'
    sendJson(res, status, { error: message })
  }
})

server.listen(PORT, () => {
  console.log(`Snaps HTTP API listening on http://localhost:${PORT}`)
  console.log(`  GET  http://localhost:${PORT}/v1/devices`)
  console.log(`  POST http://localhost:${PORT}/v1/render`)
  console.log(`  GET  http://localhost:${PORT}/v1/openapi.json`)
})
