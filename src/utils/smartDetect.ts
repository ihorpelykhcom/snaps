import {
  DEFAULT_LAPTOP_MODEL_ID,
  DEFAULT_LAPTOP_VARIANT_ID,
  DEFAULT_PHONE_MODEL_ID,
  DEFAULT_PHONE_VARIANT_ID,
  DEFAULT_TABLET_MODEL_ID,
  DEFAULT_TABLET_VARIANT_ID,
} from '@/data/presets'

export interface DetectedDeviceMatch {
  modelId: string
  variantId: string
  label: string
  kind: 'laptop' | 'phone' | 'tablet'
}

export function getImageDimensions(
  imageUrl: string,
): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight })
    }
    img.onerror = () => resolve(null)
    img.src = imageUrl
  })
}

export function detectDeviceForDimensions(
  width: number,
  height: number,
): DetectedDeviceMatch {
  const ratio = width / Math.max(1, height)
  if (ratio < 0.72) {
    return {
      modelId: DEFAULT_PHONE_MODEL_ID,
      variantId: DEFAULT_PHONE_VARIANT_ID,
      label: 'iPhone 16 Pro',
      kind: 'phone',
    }
  }
  if (ratio <= 1.15) {
    return {
      modelId: DEFAULT_TABLET_MODEL_ID,
      variantId: DEFAULT_TABLET_VARIANT_ID,
      label: 'iPad Pro 11"',
      kind: 'tablet',
    }
  }
  return {
    modelId: DEFAULT_LAPTOP_MODEL_ID,
    variantId: DEFAULT_LAPTOP_VARIANT_ID,
    label: 'MacBook Air 13',
    kind: 'laptop',
  }
}

export async function detectDeviceForImage(
  imageUrl: string,
): Promise<DetectedDeviceMatch | null> {
  const dims = await getImageDimensions(imageUrl)
  if (!dims) return null
  return detectDeviceForDimensions(dims.width, dims.height)
}
