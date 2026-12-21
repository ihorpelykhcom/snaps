import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { EditorState } from '../src/types/editor.ts'
import { SOCIAL_EXPORT_PRESETS } from '../src/utils/exportScene.ts'
import {
  applySharedPreset,
  decodePresetFromHash,
  encodePresetToHash,
  PRESET_HASH_PREFIX,
} from '../src/utils/sharePreset.ts'

function makeSampleState(): EditorState {
  return {
    canvasSize: { id: 'default', label: '16:10', width: 1600, height: 1000 },
    background: {
      kind: 'magic',
      magicColors: ['#1e1b4b', '#4c1d95', '#be185d', '#f59e0b'],
      magicPresetId: 'magic-mesh-1',
      magicVariant: 2,
      padding: 48,
    },
    devices: [
      {
        id: 'dev-1',
        modelId: 'macbook-macbook-air-13',
        variantId: 'macbook-macbook-air-13-midnight',
        imageUrl: 'blob:https://example.com/secret-local-image',
        imageFit: 'cover-top',
        visible: true,
        shadow: 'spread',
        shadowOpacity: 45,
        borderRadius: 16,
      },
      {
        id: 'dev-2',
        modelId: 'ios-iphone-16-pro',
        variantId: 'ios-iphone-16-pro-black',
        imageUrl: 'data:image/png;base64,iVBORw0KGgo=',
        visible: true,
        shadow: 'hug',
        shadowOpacity: 30,
        borderRadius: 24,
      },
    ],
    selectedDeviceId: 'dev-1',
    layout: 'laptop-phone-overlap',
    transform: { zoom: 105, offsetX: -2, offsetY: 4, tiltX: 5, tiltY: -3, tiltZ: 1 },
    text: {
      enabled: true,
      visible: true,
      lines: [{ id: 'line-1', content: 'Ship faster with Snaps' }],
      size: 56,
      position: 'top',
      align: 'center',
      verticalAlign: 'start',
      color: '#ffffff',
      fontFamily: 'Inter',
      fontWeight: 700,
      fontStyle: 'normal',
    },
    callouts: [],
  }
}

describe('sharePreset URL hash serialization', () => {
  it('round-trips non-image styling settings cleanly', () => {
    const state = makeSampleState()
    const hash = encodePresetToHash(state)
    assert.ok(hash.startsWith(PRESET_HASH_PREFIX))

    const decoded = decodePresetFromHash(hash)
    assert.ok(decoded !== null)
    assert.equal(decoded.v, 1)
    assert.deepEqual(decoded.canvasSize, state.canvasSize)
    assert.deepEqual(decoded.background, state.background)
    assert.equal(decoded.layout, state.layout)
    assert.deepEqual(decoded.transform, state.transform)
    assert.deepEqual(decoded.text, state.text)
    assert.equal(decoded.devices.length, 2)
    assert.equal(decoded.devices[0].modelId, 'macbook-macbook-air-13')
    assert.equal(decoded.devices[0].shadow, 'spread')

    // Ensure no imageUrl leaks into the shared hash
    assert.equal(hash.includes('blob:'), false)
    assert.equal(hash.includes('data:image'), false)
    assert.equal('imageUrl' in decoded.devices[0], false)
  })

  it('accepts hash without leading #', () => {
    const hash = encodePresetToHash(makeSampleState()).slice(1)
    const decoded = decodePresetFromHash(hash)
    assert.ok(decoded !== null)
    assert.equal(decoded.background.padding, 48)
  })

  it('preserves existing uploaded images when applying a shared preset', () => {
    const source = makeSampleState()
    const shared = decodePresetFromHash(encodePresetToHash(source))
    assert.ok(shared !== null)

    const target = makeSampleState()
    target.devices[0].imageUrl = 'blob:keep-my-screenshot'
    target.background.padding = 12

    const merged = applySharedPreset(target, shared)
    assert.equal(merged.background.padding, 48)
    assert.equal(merged.devices[0].imageUrl, 'blob:keep-my-screenshot')
    assert.equal(merged.devices[1].imageUrl, 'data:image/png;base64,iVBORw0KGgo=')
  })

  it('safely returns null for malformed or invalid hashes', () => {
    const invalidInputs = [
      '',
      '#',
      '#other=abc',
      '#preset=',
      '#preset=!!!not-base64!!!',
      '#preset=bm90LWpzb24', // "not-json"
      '#preset=' + btoa(JSON.stringify({ v: 99 })),
      '#preset=' + btoa(JSON.stringify({ v: 1, canvasSize: { width: 10, height: 10 } })),
    ]
    for (const bad of invalidInputs) {
      assert.equal(decodePresetFromHash(bad), null, `expected null for ${bad}`)
    }
  })

  it('rejects oversized hashes', () => {
    const huge = `${PRESET_HASH_PREFIX}${'A'.repeat(20_000)}`
    assert.equal(decodePresetFromHash(huge), null)
  })
})

describe('SOCIAL_EXPORT_PRESETS', () => {
  it('defines all four target social dimensions', () => {
    const summary = SOCIAL_EXPORT_PRESETS.map((p) => `${p.id}:${p.width}x${p.height}`)
    assert.deepEqual(summary, [
      'twitter:1600x900',
      'instagram:1080x1350',
      'linkedin:1200x627',
      'square:1080x1080',
    ])
  })
})
