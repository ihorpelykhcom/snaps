import { MOCKUP_CATALOG, MOCKUP_CATEGORIES } from '../src/data/mockupCatalog'
import { buildCliInstallerScript, buildLlmsTxt, buildOpenApiSpec } from './aiDocs'
import {
  checkRateLimit,
  checkReadRateLimit,
  getClientIp,
  rateLimitHeaders,
  resolveAccessTier,
  validateImageDataUrl,
  type WorkerEnv,
} from './guard'
import {
  arrayBufferToBase64,
  type DeviceSlotInput,
  type EdgeLayout,
  parseSize,
  renderEdgeSvgMockup,
} from './render'

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-API-Key',
}

const SECURITY_HEADERS: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
}

const MAX_CACHEABLE_KEY_BYTES = 2 * 1024 * 1024

interface CacheDefaultLike {
  match(request: Request): Promise<Response | undefined>
  put(request: Request, response: Response): Promise<void>
}

function getDefaultCache(): CacheDefaultLike | null {
  const g = globalThis as { caches?: { default?: CacheDefaultLike } }
  return g.caches?.default ?? null
}

async function computeRenderCacheKey(canonicalJson: string): Promise<Request | null> {
  if (canonicalJson.length > MAX_CACHEABLE_KEY_BYTES) return null
  if (!globalThis.crypto?.subtle) return null
  const bytes = new TextEncoder().encode(canonicalJson)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
  return new Request(`https://snaps-cache.local/v1/render/${hex}`, { method: 'GET' })
}

function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
      ...SECURITY_HEADERS,
      ...extraHeaders,
    },
  })
}

function normalizeDataUrl(raw: string): string {
  return raw.startsWith('data:') ? raw : `data:image/png;base64,${raw}`
}

function parseColorsField(raw: unknown): string[] | undefined {
  if (Array.isArray(raw)) {
    const list = raw.map((c) => String(c).trim()).filter(Boolean)
    return list.length > 0 ? list.slice(0, 8) : undefined
  }
  if (typeof raw === 'string' && raw.trim()) {
    const list = raw.split(',').map((c) => c.trim()).filter(Boolean)
    return list.length > 0 ? list.slice(0, 8) : undefined
  }
  return undefined
}

async function fileFieldToDataUrl(entry: FormDataEntryValue | null, maxBytes: number): Promise<string | undefined> {
  if (!entry || typeof entry === 'string') return undefined
  if (entry.size > maxBytes) throw new Error('Image file exceeds size limit')
  const mime = entry.type || 'image/png'
  return `data:${mime};base64,${arrayBufferToBase64(await entry.arrayBuffer())}`
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url)

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS })
    }

    if (url.pathname.startsWith('/v1/snaps/')) {
      const targetUrl = `https://services.api.ihorcore.com${url.pathname}${url.search}`
      const headers = new Headers(request.headers)
      const cfIp = request.headers.get('CF-Connecting-IP')
      if (cfIp) headers.set('X-Real-IP', cfIp)
      headers.set('X-Forwarded-Host', url.hostname)
      headers.set('X-Forwarded-Proto', 'https')
      headers.delete('host')
      const init: RequestInit = { method: request.method, headers, redirect: 'manual' }
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        init.body = request.body
      }
      const upstreamRes = await fetch(targetUrl, init)
      const resHeaders = new Headers(upstreamRes.headers)
      for (const [k, v] of Object.entries(SECURITY_HEADERS)) resHeaders.set(k, v)
      return new Response(upstreamRes.body, { status: upstreamRes.status, headers: resHeaders })
    }

    if ((request.method === 'GET' || request.method === 'HEAD') && url.pathname.startsWith('/mockups/')) {
      if (env.MOCKUPS) {
        let key: string
        try {
          key = decodeURIComponent(url.pathname.slice('/mockups/'.length))
        } catch {
          return new Response('Bad Request', { status: 400, headers: SECURITY_HEADERS })
        }
        if (!key || key.includes('..') || key.startsWith('/')) {
          return new Response('Bad Request', { status: 400, headers: SECURITY_HEADERS })
        }
        const obj = request.method === 'HEAD' ? await env.MOCKUPS.head(key) : await env.MOCKUPS.get(key)
        if (!obj) {
          return env.ASSETS.fetch(request)
        }
        const ifNoneMatch = request.headers.get('If-None-Match')
        const headers = new Headers({
          ...CORS_HEADERS,
          ...SECURITY_HEADERS,
          'Cache-Control': obj.httpMetadata?.cacheControl ?? 'public, max-age=31536000, immutable',
          'ETag': obj.httpEtag,
        })
        if (obj.httpMetadata?.contentType) {
          headers.set('Content-Type', obj.httpMetadata.contentType)
        } else {
          const lower = key.toLowerCase()
          if (lower.endsWith('.png')) headers.set('Content-Type', 'image/png')
          else if (lower.endsWith('.webp')) headers.set('Content-Type', 'image/webp')
          else if (lower.endsWith('.svg')) headers.set('Content-Type', 'image/svg+xml')
          else if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) headers.set('Content-Type', 'image/jpeg')
          else if (lower.endsWith('.avif')) headers.set('Content-Type', 'image/avif')
          else headers.set('Content-Type', 'application/octet-stream')
        }
        if (ifNoneMatch && ifNoneMatch === obj.httpEtag) {
          return new Response(null, { status: 304, headers })
        }
        if (request.method === 'HEAD') {
          return new Response(null, { status: 200, headers })
        }
        return new Response((obj as R2ObjectBody).body, { status: 200, headers })
      }
      return env.ASSETS.fetch(request)
    }

    if (request.method === 'GET' && url.pathname === '/cli') {
      return new Response(buildCliInstallerScript(url.origin), {
        status: 200,
        headers: {
          'Content-Type': 'text/x-shellscript; charset=utf-8',
          'Cache-Control': 'public, max-age=300',
          ...CORS_HEADERS,
          ...SECURITY_HEADERS,
        },
      })
    }

    if (request.method === 'GET' && url.pathname === '/llms.txt') {
      return new Response(buildLlmsTxt(url.origin), {
        status: 200,
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          'Cache-Control': 'public, max-age=300',
          ...CORS_HEADERS,
          ...SECURITY_HEADERS,
        },
      })
    }

    if (request.method === 'GET' && url.pathname === '/health') {
      return jsonResponse({
        ok: true,
        service: 'snaps-api',
        runtime: 'cloudflare-workers',
        models: MOCKUP_CATALOG.length,
        categories: MOCKUP_CATEGORIES,
        docs: { llms: `${url.origin}/llms.txt`, openapi: `${url.origin}/v1/openapi.json` },
        limits: {
          public: { perMinute: 15, perHour: 60, maxMb: 6, maxResolution: '2560x1600' },
          authRequired: env.SNAPS_REQUIRE_AUTH?.toLowerCase() === 'true',
        },
      })
    }

    if (request.method === 'GET' && url.pathname === '/v1/openapi.json') {
      return jsonResponse(buildOpenApiSpec(url.origin))
    }

    if (request.method === 'GET' && url.pathname === '/v1/devices') {
      const rate = checkReadRateLimit(request)
      const rlHeaders = rateLimitHeaders(rate)
      if (!rate.allowed) return jsonResponse({ error: rate.reason }, 429, rlHeaders)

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
      return jsonResponse(
        { total: items.length, categories: MOCKUP_CATEGORIES, devices: items },
        200,
        { 'Cache-Control': 'public, max-age=300', ...rlHeaders },
      )
    }

    if (request.method === 'POST' && url.pathname === '/v1/render') {
      const access = resolveAccessTier(request, env)
      if (access.unauthorized) {
        return jsonResponse(
          { error: 'API key required. Pass Authorization: Bearer <SNAPS_API_KEY>.' },
          401,
        )
      }

      const ip = getClientIp(request)
      const rate = checkRateLimit(
        `render:${access.tier}:${ip}`,
        access.limits.perMinute,
        access.limits.perHour,
      )
      const rlHeaders = rateLimitHeaders(rate, access.tier)
      if (!rate.allowed) {
        return jsonResponse({ error: rate.reason, retryAfter: rate.resetSeconds }, 429, rlHeaders)
      }

      const contentLen = Number(request.headers.get('content-length') ?? '0')
      if (contentLen > access.limits.maxBytes) {
        const mb = Math.round(access.limits.maxBytes / (1024 * 1024))
        return jsonResponse({ error: `Payload too large (max ${mb} MB on ${access.tier} tier)` }, 413, rlHeaders)
      }

      try {
        const contentType = request.headers.get('content-type') ?? ''
        const devices: DeviceSlotInput[] = []
        let layout: EdgeLayout | undefined
        let logoDataUrl: string | undefined
        let background = 'magic'
        let colors: string[] | undefined
        let magicVariant: number | undefined
        let width: number | undefined
        let height: number | undefined
        let padding: number | undefined
        let text: string | undefined
        let textPosition: 'top' | 'bottom' = 'top'
        let textColor = '#ffffff'
        let fontFamily: string | undefined
        let logoPosition: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' = 'top-left'
        let logoSize: number | undefined

        if (contentType.includes('multipart/form-data')) {
          const form = await request.formData()
          const img1 = await fileFieldToDataUrl(form.get('image'), access.limits.maxBytes)
          if (!img1) return jsonResponse({ error: 'Missing image file field' }, 400, rlHeaders)
          devices.push({
            imageDataUrl: img1,
            device: form.get('device')?.toString(),
            variant: form.get('variant')?.toString(),
          })

          const img2 = await fileFieldToDataUrl(form.get('image2'), access.limits.maxBytes)
          if (img2) {
            devices.push({
              imageDataUrl: img2,
              device: form.get('device2')?.toString(),
              variant: form.get('variant2')?.toString(),
            })
          }
          const img3 = await fileFieldToDataUrl(form.get('image3'), access.limits.maxBytes)
          if (img3) {
            devices.push({
              imageDataUrl: img3,
              device: form.get('device3')?.toString(),
              variant: form.get('variant3')?.toString(),
            })
          }

          logoDataUrl = await fileFieldToDataUrl(form.get('logo'), access.limits.maxBytes)
          layout = (form.get('layout')?.toString() as EdgeLayout) || undefined
          background = form.get('background')?.toString() || 'magic'
          colors = parseColorsField(form.get('colors')?.toString())
          magicVariant = form.get('magicVariant') ? Number(form.get('magicVariant')) : undefined
          const parsed = parseSize(form.get('size')?.toString())
          width = Number(form.get('width')) || parsed.width
          height = Number(form.get('height')) || parsed.height
          padding = form.get('padding') ? Number(form.get('padding')) : undefined
          text = form.get('text')?.toString()
          textPosition = (form.get('textPosition')?.toString() as 'top' | 'bottom') || 'top'
          textColor = form.get('textColor')?.toString() || '#ffffff'
          fontFamily = form.get('fontFamily')?.toString()
          logoPosition = (form.get('logoPosition')?.toString() as typeof logoPosition) || 'top-left'
          logoSize = form.get('logoSize') ? Number(form.get('logoSize')) : undefined
        } else {
          const body = (await request.json()) as Record<string, unknown>
          const rawImg = String(body.imageBase64 ?? body.image ?? '')
          if (!rawImg) return jsonResponse({ error: 'Missing imageBase64' }, 400, rlHeaders)
          devices.push({
            imageDataUrl: normalizeDataUrl(rawImg),
            device: typeof body.device === 'string' ? body.device : undefined,
            variant: typeof body.variant === 'string' ? body.variant : undefined,
          })
          if (typeof body.image2Base64 === 'string' && body.image2Base64) {
            devices.push({
              imageDataUrl: normalizeDataUrl(body.image2Base64),
              device: typeof body.device2 === 'string' ? body.device2 : undefined,
              variant: typeof body.variant2 === 'string' ? body.variant2 : undefined,
            })
          }
          if (typeof body.image3Base64 === 'string' && body.image3Base64) {
            devices.push({
              imageDataUrl: normalizeDataUrl(body.image3Base64),
              device: typeof body.device3 === 'string' ? body.device3 : undefined,
              variant: typeof body.variant3 === 'string' ? body.variant3 : undefined,
            })
          }
          if (typeof body.logoBase64 === 'string' && body.logoBase64) {
            logoDataUrl = normalizeDataUrl(body.logoBase64)
          }
          layout = typeof body.layout === 'string' ? (body.layout as EdgeLayout) : undefined
          background = typeof body.background === 'string' ? body.background : 'magic'
          colors = parseColorsField(body.colors)
          magicVariant = typeof body.magicVariant === 'number' ? body.magicVariant : undefined
          const parsed = parseSize(typeof body.size === 'string' ? body.size : undefined)
          width = typeof body.width === 'number' ? body.width : parsed.width
          height = typeof body.height === 'number' ? body.height : parsed.height
          padding = typeof body.padding === 'number' ? body.padding : undefined
          text = typeof body.text === 'string' ? body.text : undefined
          textPosition = body.textPosition === 'bottom' ? 'bottom' : 'top'
          textColor = typeof body.textColor === 'string' ? body.textColor : '#ffffff'
          fontFamily = typeof body.fontFamily === 'string' ? body.fontFamily : undefined
          if (typeof body.logoPosition === 'string') logoPosition = body.logoPosition as typeof logoPosition
          if (typeof body.logoSize === 'number') logoSize = body.logoSize
        }

        for (let i = 0; i < devices.length; i++) {
          const err = validateImageDataUrl(devices[i].imageDataUrl, `image${i === 0 ? '' : i + 1}`)
          if (err) return jsonResponse({ error: err }, 400, rlHeaders)
        }
        if (logoDataUrl) {
          const logoErr = validateImageDataUrl(logoDataUrl, 'logo')
          if (logoErr) return jsonResponse({ error: logoErr }, 400, rlHeaders)
        }

        const renderInput = {
          devices, layout, background, colors, magicVariant, width, height, padding,
          text, textPosition, textColor, fontFamily, logoDataUrl, logoPosition, logoSize,
        }

        const cache = getDefaultCache()
        let cacheKey: Request | null = null
        if (cache) {
          try {
            const canonical = JSON.stringify({ tier: access.tier, ...renderInput })
            cacheKey = await computeRenderCacheKey(canonical)
            if (cacheKey) {
              const cached = await cache.match(cacheKey)
              if (cached) {
                const hitHeaders = new Headers(cached.headers)
                for (const [k, v] of Object.entries({ ...CORS_HEADERS, ...SECURITY_HEADERS, ...rlHeaders })) {
                  hitHeaders.set(k, v)
                }
                hitHeaders.set('X-Snaps-Cache', 'HIT')
                return new Response(cached.body, { status: 200, headers: hitHeaders })
              }
            }
          } catch {
            cacheKey = null
          }
        }

        const rendered = await renderEdgeSvgMockup(
          env,
          url.origin,
          renderInput,
          access.limits,
        )

        const responseHeaders: Record<string, string> = {
          'Content-Type': 'image/svg+xml; charset=utf-8',
          'X-Snaps-Width': String(rendered.width),
          'X-Snaps-Height': String(rendered.height),
          'X-Snaps-Models': rendered.models.join(','),
          ...CORS_HEADERS,
          ...SECURITY_HEADERS,
          ...rlHeaders,
        }

        if (cache && cacheKey) {
          responseHeaders['X-Snaps-Cache'] = 'MISS'
          try {
            const cacheable = new Response(rendered.svg, {
              status: 200,
              headers: {
                'Content-Type': 'image/svg+xml; charset=utf-8',
                'Cache-Control': 'public, max-age=3600',
                'X-Snaps-Width': String(rendered.width),
                'X-Snaps-Height': String(rendered.height),
                'X-Snaps-Models': rendered.models.join(','),
              },
            })
            await cache.put(cacheKey, cacheable)
          } catch {
            // ignore cache write errors
          }
        }

        return new Response(rendered.svg, {
          status: 200,
          headers: responseHeaders,
        })
      } catch (err) {
        return jsonResponse(
          { error: err instanceof Error ? err.message : 'Render failed' },
          400,
          rlHeaders,
        )
      }
    }

    if (request.method === 'POST' && url.pathname === '/mcp') {
      const access = resolveAccessTier(request, env)
      if (access.unauthorized) {
        return jsonResponse({ error: 'API key required for MCP access.' }, 401)
      }

      const ip = getClientIp(request)
      const rate = checkRateLimit(
        `mcp:${access.tier}:${ip}`,
        access.limits.perMinute,
        access.limits.perHour,
      )
      const rlHeaders = rateLimitHeaders(rate, access.tier)
      if (!rate.allowed) {
        return jsonResponse(
          { jsonrpc: '2.0', id: null, error: { code: -32000, message: rate.reason } },
          429,
          rlHeaders,
        )
      }

      const contentLen = Number(request.headers.get('content-length') ?? '0')
      if (contentLen > access.limits.maxBytes) {
        return jsonResponse({ error: 'MCP payload exceeds tier size limit' }, 413, rlHeaders)
      }

      let rpc: {
        id?: string | number | null
        method?: string
        params?: { name?: string; arguments?: Record<string, unknown> }
      }
      try {
        rpc = (await request.json()) as typeof rpc
      } catch {
        return jsonResponse(
          { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Invalid JSON payload' } },
          400,
          rlHeaders,
        )
      }

      if (rpc.method === 'initialize') {
        return jsonResponse({
          jsonrpc: '2.0',
          id: rpc.id ?? null,
          result: {
            protocolVersion: '2024-11-05',
            serverInfo: { name: 'snaps-mcp', version: '1.2.0' },
            capabilities: { tools: {} },
          },
        })
      }

      if (rpc.method === 'tools/list') {
        return jsonResponse({
          jsonrpc: '2.0',
          id: rpc.id ?? null,
          result: {
            tools: [
              {
                name: 'list_devices',
                description: 'List all available Snaps mockup device models and color variants.',
                inputSchema: {
                  type: 'object',
                  properties: { category: { type: 'string' }, query: { type: 'string' } },
                },
              },
              {
                name: 'render_mockup',
                description:
                  'Render a 1-3 device static SVG mockup (e.g. MacBook + iPhone overlap) with Magic corners, heading, and optional corner logo.',
                inputSchema: {
                  type: 'object',
                  required: ['imageBase64'],
                  properties: {
                    imageBase64: { type: 'string' },
                    device: { type: 'string' },
                    variant: { type: 'string' },
                    image2Base64: { type: 'string' },
                    device2: { type: 'string' },
                    variant2: { type: 'string' },
                    image3Base64: { type: 'string' },
                    device3: { type: 'string' },
                    variant3: { type: 'string' },
                    layout: { type: 'string', enum: ['overlap-right', 'overlap-left', 'side-by-side', 'single'] },
                    background: { type: 'string' },
                    colors: { type: 'array', items: { type: 'string' } },
                    magicVariant: { type: 'number' },
                    width: { type: 'number' },
                    height: { type: 'number' },
                    text: { type: 'string' },
                    textPosition: { type: 'string', enum: ['top', 'bottom'] },
                    textColor: { type: 'string' },
                    fontFamily: { type: 'string' },
                    logoBase64: { type: 'string' },
                    logoPosition: {
                      type: 'string',
                      enum: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
                    },
                    logoSize: { type: 'number' },
                  },
                },
              },
            ],
          },
        })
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
          return jsonResponse({
            jsonrpc: '2.0',
            id: rpc.id ?? null,
            result: {
              content: [{ type: 'text', text: JSON.stringify({ total: items.length, devices: items }, null, 2) }],
            },
          })
        }

        if (toolName === 'render_mockup') {
          const devices: DeviceSlotInput[] = [
            {
              imageDataUrl: normalizeDataUrl(String(a.imageBase64 ?? '')),
              device: typeof a.device === 'string' ? a.device : undefined,
              variant: typeof a.variant === 'string' ? a.variant : undefined,
            },
          ]
          if (typeof a.image2Base64 === 'string' && a.image2Base64) {
            devices.push({
              imageDataUrl: normalizeDataUrl(a.image2Base64),
              device: typeof a.device2 === 'string' ? a.device2 : undefined,
              variant: typeof a.variant2 === 'string' ? a.variant2 : undefined,
            })
          }
          if (typeof a.image3Base64 === 'string' && a.image3Base64) {
            devices.push({
              imageDataUrl: normalizeDataUrl(a.image3Base64),
              device: typeof a.device3 === 'string' ? a.device3 : undefined,
              variant: typeof a.variant3 === 'string' ? a.variant3 : undefined,
            })
          }

          for (let i = 0; i < devices.length; i++) {
            const imgErr = validateImageDataUrl(devices[i].imageDataUrl, `image${i === 0 ? '' : i + 1}`)
            if (imgErr) {
              return jsonResponse(
                { jsonrpc: '2.0', id: rpc.id ?? null, error: { code: -32602, message: imgErr } },
                400,
                rlHeaders,
              )
            }
          }

          const logoDataUrl =
            typeof a.logoBase64 === 'string' && a.logoBase64
              ? normalizeDataUrl(a.logoBase64)
              : undefined

          if (logoDataUrl) {
            const logoErr = validateImageDataUrl(logoDataUrl, 'logo')
            if (logoErr) {
              return jsonResponse(
                { jsonrpc: '2.0', id: rpc.id ?? null, error: { code: -32602, message: logoErr } },
                400,
                rlHeaders,
              )
            }
          }

          const rendered = await renderEdgeSvgMockup(
            env,
            url.origin,
            {
              devices,
              layout: typeof a.layout === 'string' ? (a.layout as EdgeLayout) : undefined,
              background: typeof a.background === 'string' ? a.background : 'magic',
              colors: parseColorsField(a.colors),
              magicVariant: typeof a.magicVariant === 'number' ? a.magicVariant : undefined,
              width: typeof a.width === 'number' ? a.width : undefined,
              height: typeof a.height === 'number' ? a.height : undefined,
              text: typeof a.text === 'string' ? a.text : undefined,
              textPosition: a.textPosition === 'bottom' ? 'bottom' : 'top',
              textColor: typeof a.textColor === 'string' ? a.textColor : '#ffffff',
              fontFamily: typeof a.fontFamily === 'string' ? a.fontFamily : undefined,
              logoDataUrl,
              logoPosition: a.logoPosition as 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | undefined,
              logoSize: typeof a.logoSize === 'number' ? a.logoSize : undefined,
            },
            access.limits,
          )

          return jsonResponse(
            { jsonrpc: '2.0', id: rpc.id ?? null, result: { content: [{ type: 'text', text: rendered.svg }] } },
            200,
            rlHeaders,
          )
        }
      }

      return jsonResponse({
        jsonrpc: '2.0',
        id: rpc.id ?? null,
        error: { code: -32601, message: `Method not found: ${rpc.method}` },
      })
    }

    const assetRes = await env.ASSETS.fetch(request)
    const secured = new Response(assetRes.body, assetRes)
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
      if (!secured.headers.has(k)) secured.headers.set(k, v)
    }
    return secured
  },
}
