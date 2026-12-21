import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  _getBucketCountForTest,
  _resetBucketsForTest,
  checkRateLimit,
  timingSafeEqual,
  validateImageDataUrl,
} from '../worker/guard.ts'
import {
  isSafeCssColor as isWorkerSafeCssColor,
  sanitizeColor as sanitizeWorkerColor,
} from '../worker/render.ts'
import {
  buildMagicBackgroundSvg,
  escapeXml,
  isSafeCssColor as isServerSafeCssColor,
  sanitizeColor as sanitizeServerColor,
} from '../server/render.ts'
import {
  clampExportScale,
  MAX_EXPORT_DIMENSION,
  resolveExportExtension,
} from '../src/utils/exportScene.ts'

describe('worker/guard timingSafeEqual', () => {
  it('returns true for equal strings', () => {
    assert.equal(timingSafeEqual('secret-token-123', 'secret-token-123'), true)
  })

  it('returns false for unequal strings of same length', () => {
    assert.equal(timingSafeEqual('secret-token-123', 'secret-token-124'), false)
  })

  it('returns false for strings of different lengths', () => {
    assert.equal(timingSafeEqual('short', 'much-longer-secret'), false)
    assert.equal(timingSafeEqual('much-longer-secret', 'short'), false)
    assert.equal(timingSafeEqual('', 'a'), false)
  })
})

describe('worker/guard rate limiter eviction', () => {
  it('evicts oldest entries instead of clearing all buckets at capacity', () => {
    _resetBucketsForTest()
    // Fill to MAX_BUCKETS (2000)
    for (let i = 0; i < 2000; i++) {
      checkRateLimit(`ip-${i}`, 15, 60)
    }
    assert.equal(_getBucketCountForTest(), 2000)

    // Adding one more should evict only the oldest bucket, not clear all 2000
    checkRateLimit('ip-new', 15, 60)
    assert.equal(_getBucketCountForTest(), 2000)

    // Recent bucket should still retain its hit count (remaining = 13 after 2nd hit)
    const second = checkRateLimit('ip-1999', 15, 60)
    assert.equal(second.allowed, true)
    assert.equal(second.remaining, 13)
    _resetBucketsForTest()
  })
})

describe('worker/guard validateImageDataUrl', () => {
  it('accepts valid base64 image data URLs', () => {
    assert.equal(validateImageDataUrl('data:image/png;base64,iVBORw0KGgo='), null)
    assert.equal(validateImageDataUrl('data:image/jpeg;base64,/9j/4AAQ'), null)
    assert.equal(validateImageDataUrl('data:image/webp;base64,UklGRg=='), null)
  })

  it('rejects svg, html, and arbitrary strings', () => {
    assert.notEqual(validateImageDataUrl('data:image/svg+xml;base64,PHN2Zz4='), null)
    assert.notEqual(validateImageDataUrl('data:text/html;base64,PHNjcmlwdD4='), null)
    assert.notEqual(validateImageDataUrl('/etc/passwd'), null)
  })
})

describe('color sanitization and SVG escaping', () => {
  it('allows valid CSS/hex colors in both server and worker renderers', () => {
    for (const c of ['#fff', '#18181b', '#ff00aa88', 'rgb(10, 20, 30)', 'rgba(0,0,0,0.5)', 'transparent', 'rebeccapurple']) {
      assert.equal(isServerSafeCssColor(c), true, `server should allow ${c}`)
      assert.equal(isWorkerSafeCssColor(c), true, `worker should allow ${c}`)
    }
  })

  it('rejects injection attempts in colors', () => {
    const bad = [
      '#fff" onload="alert(1)',
      'url(javascript:alert(1))',
      'red; background:url(x)',
      '<script>alert(1)</script>',
    ]
    for (const c of bad) {
      assert.equal(isServerSafeCssColor(c), false, `server should reject ${c}`)
      assert.equal(isWorkerSafeCssColor(c), false, `worker should reject ${c}`)
      assert.equal(sanitizeServerColor(c, '#000000'), '#000000')
      assert.equal(sanitizeWorkerColor(c, '#000000'), '#000000')
    }
  })

  it('escapes XML special characters', () => {
    assert.equal(
      escapeXml(`<text a="1" b='2'>&</text>`),
      '&lt;text a=&quot;1&quot; b=&apos;2&apos;&gt;&amp;&lt;/text&gt;',
    )
  })

  it('sanitizes malicious magicColors in buildMagicBackgroundSvg', () => {
    const malicious = [
      '#fff"/><script>alert(1)</script>',
      'invalid-color',
      '#112233',
      '#445566',
      '#778899',
    ]
    const svg = buildMagicBackgroundSvg(800, 600, malicious, 'mesh').toString('utf8')
    assert.equal(svg.includes('<script>'), false)
    assert.equal(svg.includes('onload'), false)
    assert.equal(svg.includes('#112233'), true)
  })
})

describe('exportScene extension fallback and scale clamping', () => {
  it('matches actual mime type when AVIF falls back to WebP or PNG', () => {
    assert.equal(resolveExportExtension('image/avif', 'avif'), 'avif')
    assert.equal(resolveExportExtension('image/webp', 'avif'), 'webp')
    assert.equal(resolveExportExtension('image/png', 'avif'), 'png')
    assert.equal(resolveExportExtension('image/png', 'webp'), 'png')
    assert.equal(resolveExportExtension('image/jpeg', 'jpeg'), 'jpeg')
    assert.equal(resolveExportExtension('image/svg+xml', 'svg'), 'svg')
    assert.equal(resolveExportExtension('', 'webp'), 'webp')
  })

  it('caps export scale so largest axis never exceeds MAX_EXPORT_DIMENSION', () => {
    assert.equal(clampExportScale(1920, 1280, 2), 2)
    const clamped = clampExportScale(6000, 4000, 2)
    assert.ok(6000 * clamped <= MAX_EXPORT_DIMENSION)
    assert.ok(clamped > 1)
    assert.equal(clampExportScale(1000, 1000, 0), 0.25)
  })
})
