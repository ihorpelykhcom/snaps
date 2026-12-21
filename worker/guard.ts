export interface WorkerEnv {
  ASSETS: {
    fetch: (request: Request | string) => Promise<Response>
  }
  /** Optional R2 bucket serving device mockup frames under /mockups/*. */
  MOCKUPS?: R2Bucket
  /** Optional secret token for owner/pro CLI & MCP access (set via `wrangler secret put SNAPS_API_KEY`). */
  SNAPS_API_KEY?: string
  /** Set to "true" to lock /v1/render & /mcp to authenticated callers only. */
  SNAPS_REQUIRE_AUTH?: string
}

export type AccessTier = 'public' | 'owner'

export interface TierLimits {
  tier: AccessTier
  maxBytes: number
  maxWidth: number
  maxHeight: number
  perMinute: number
  perHour: number
}

const PUBLIC_RENDER_LIMITS: TierLimits = {
  tier: 'public',
  maxBytes: 6 * 1024 * 1024, // 6 MB
  maxWidth: 2560,
  maxHeight: 1600,
  perMinute: 15,
  perHour: 60,
}

const OWNER_RENDER_LIMITS: TierLimits = {
  tier: 'owner',
  maxBytes: 12 * 1024 * 1024, // 12 MB
  maxWidth: 3840,
  maxHeight: 2160,
  perMinute: 300,
  perHour: 5000,
}

const PUBLIC_READ_LIMIT = 120 // req/min on /v1/devices

const ALLOWED_IMAGE_MIME = /^data:image\/(png|jpe?g|webp|avif|gif);base64,/i

interface RateBucket {
  minute: number[]
  hour: number[]
}

const buckets = new Map<string, RateBucket>()
const MAX_BUCKETS = 2000

export function timingSafeEqual(a: string, b: string): boolean {
  const maxLen = Math.max(a.length, b.length)
  let diff = a.length ^ b.length
  for (let i = 0; i < maxLen; i++) {
    const ca = i < a.length ? a.charCodeAt(i) : 0
    const cb = i < b.length ? b.charCodeAt(i) : 0
    diff |= ca ^ cb
  }
  return diff === 0
}

export function extractBearerToken(request: Request): string | null {
  const auth = request.headers.get('authorization')
  if (auth && auth.toLowerCase().startsWith('bearer ')) {
    const token = auth.slice(7).trim()
    if (token) return token
  }
  const apiKey = request.headers.get('x-api-key')?.trim()
  return apiKey || null
}

export function resolveAccessTier(request: Request, env: WorkerEnv): {
  tier: AccessTier
  limits: TierLimits
  unauthorized: boolean
} {
  const configuredKey = env.SNAPS_API_KEY?.trim()
  const providedKey = extractBearerToken(request)
  const isOwner = Boolean(configuredKey && providedKey && timingSafeEqual(configuredKey, providedKey))

  if (isOwner) {
    return { tier: 'owner', limits: OWNER_RENDER_LIMITS, unauthorized: false }
  }

  const requireAuth = env.SNAPS_REQUIRE_AUTH?.toLowerCase() === 'true'
  if (requireAuth) {
    return { tier: 'public', limits: PUBLIC_RENDER_LIMITS, unauthorized: true }
  }

  return { tier: 'public', limits: PUBLIC_RENDER_LIMITS, unauthorized: false }
}

export function getClientIp(request: Request): string {
  return (
    request.headers.get('cf-connecting-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  )
}

export interface RateCheckResult {
  allowed: boolean
  limit: number
  remaining: number
  resetSeconds: number
  reason?: string
}

export function checkRateLimit(
  key: string,
  perMinute: number,
  perHour: number,
): RateCheckResult {
  const now = Date.now()
  const minCutoff = now - 60_000
  const hourCutoff = now - 3_600_000

  if (buckets.size >= MAX_BUCKETS) {
    // Evict expired entries first
    for (const [k, b] of buckets) {
      b.minute = b.minute.filter((t) => t > minCutoff)
      b.hour = b.hour.filter((t) => t > hourCutoff)
      if (b.hour.length === 0) buckets.delete(k)
    }
    // If still at capacity, evict the oldest inserted entries
    while (buckets.size >= MAX_BUCKETS) {
      const oldestKey = buckets.keys().next().value
      if (oldestKey === undefined) break
      buckets.delete(oldestKey)
    }
  }

  let bucket = buckets.get(key)
  if (!bucket) {
    bucket = { minute: [], hour: [] }
    buckets.set(key, bucket)
  }

  bucket.minute = bucket.minute.filter((t) => t > minCutoff)
  bucket.hour = bucket.hour.filter((t) => t > hourCutoff)

  if (bucket.minute.length >= perMinute) {
    const oldest = bucket.minute[0] ?? now
    return {
      allowed: false,
      limit: perMinute,
      remaining: 0,
      resetSeconds: Math.max(1, Math.ceil((oldest + 60_000 - now) / 1000)),
      reason: `Rate limit exceeded (${perMinute} requests/minute on public tier).`,
    }
  }

  if (bucket.hour.length >= perHour) {
    const oldest = bucket.hour[0] ?? now
    return {
      allowed: false,
      limit: perHour,
      remaining: 0,
      resetSeconds: Math.max(1, Math.ceil((oldest + 3_600_000 - now) / 1000)),
      reason: `Hourly quota exceeded (${perHour} renders/hour on public tier).`,
    }
  }

  bucket.minute.push(now)
  bucket.hour.push(now)

  return {
    allowed: true,
    limit: perMinute,
    remaining: Math.max(0, perMinute - bucket.minute.length),
    resetSeconds: 60,
  }
}

export function checkReadRateLimit(request: Request): RateCheckResult {
  const ip = getClientIp(request)
  return checkRateLimit(`read:${ip}`, PUBLIC_READ_LIMIT, PUBLIC_READ_LIMIT * 30)
}

export function rateLimitHeaders(result: RateCheckResult, tier?: AccessTier): Record<string, string> {
  const headers: Record<string, string> = {
    'X-RateLimit-Limit': String(result.limit),
    'X-RateLimit-Remaining': String(result.remaining),
    'X-RateLimit-Reset': String(result.resetSeconds),
  }
  if (!result.allowed) {
    headers['Retry-After'] = String(result.resetSeconds)
  }
  if (tier) {
    headers['X-Snaps-Tier'] = tier
  }
  return headers
}

export function validateImageDataUrl(dataUrl: string, label = 'image'): string | null {
  if (!ALLOWED_IMAGE_MIME.test(dataUrl)) {
    return `Unsupported ${label} format (allowed: png, jpeg, webp, avif, gif)`
  }
  return null
}

export function sanitizeHeadingText(raw?: string): string | undefined {
  if (!raw) return undefined
  const cleaned = raw.replace(/[\r\n\t]+/g, ' ').trim()
  if (!cleaned) return undefined
  return cleaned.slice(0, 120)
}

export function _getBucketCountForTest(): number {
  return buckets.size
}

export function _resetBucketsForTest(): void {
  buckets.clear()
}
