import type { CompositionLayout, TransformConfig } from '@/types/editor'

export interface LayoutPresetCard {
  id: string
  label: string
  layout: CompositionLayout
  transform: TransformConfig
}

export const SINGLE_LAYOUT_PRESETS: LayoutPresetCard[] = [
  {
    id: 'single-center',
    label: 'Centered',
    layout: 'single',
    transform: { zoom: 100, offsetX: 0, offsetY: 0, tiltX: 0, tiltY: 0, tiltZ: 0 },
  },
  {
    id: 'single-tilt-left',
    label: 'Tilted Left',
    layout: 'single',
    transform: { zoom: 96, offsetX: 0, offsetY: 0, tiltX: 4, tiltY: 14, tiltZ: -5 },
  },
  {
    id: 'single-tilt-right',
    label: 'Tilted Right',
    layout: 'single',
    transform: { zoom: 96, offsetX: 0, offsetY: 0, tiltX: 4, tiltY: -14, tiltZ: 5 },
  },
  {
    id: 'single-top-crop',
    label: 'Top Crop',
    layout: 'single',
    transform: { zoom: 142, offsetX: 0, offsetY: 22, tiltX: 0, tiltY: 0, tiltZ: 0 },
  },
  {
    id: 'single-bottom-crop',
    label: 'Bottom Crop',
    layout: 'single',
    transform: { zoom: 142, offsetX: 0, offsetY: -22, tiltX: 0, tiltY: 0, tiltZ: 0 },
  },
  {
    id: 'single-peek-left',
    label: 'Peek Left',
    layout: 'single',
    transform: { zoom: 124, offsetX: -22, offsetY: 4, tiltX: 4, tiltY: 12, tiltZ: -3 },
  },
  {
    id: 'single-peek-right',
    label: 'Peek Right',
    layout: 'single',
    transform: { zoom: 124, offsetX: 22, offsetY: 4, tiltX: 4, tiltY: -12, tiltZ: 3 },
  },
  {
    id: 'single-3d',
    label: '3D Showcase',
    layout: 'single',
    transform: { zoom: 96, offsetX: 0, offsetY: 2, tiltX: 16, tiltY: -16, tiltZ: 5 },
  },
]

export const MULTI_LAYOUT_PRESETS: LayoutPresetCard[] = [
  {
    id: 'multi-overlap-right',
    label: 'Overlap Right',
    layout: 'laptop-phone-overlap',
    transform: { zoom: 100, offsetX: 0, offsetY: 0, tiltX: 0, tiltY: 0, tiltZ: 0 },
  },
  {
    id: 'multi-side',
    label: 'Side by Side',
    layout: 'laptop-phone-side',
    transform: { zoom: 100, offsetX: 0, offsetY: 0, tiltX: 0, tiltY: 0, tiltZ: 0 },
  },
  {
    id: 'multi-overlap-left',
    label: 'Overlap Left',
    layout: 'phone-laptop-overlap',
    transform: { zoom: 100, offsetX: 0, offsetY: 0, tiltX: 0, tiltY: 0, tiltZ: 0 },
  },
  {
    id: 'multi-tilt-left',
    label: 'Angled Left',
    layout: 'laptop-phone-overlap',
    transform: { zoom: 96, offsetX: 0, offsetY: 0, tiltX: 6, tiltY: 13, tiltZ: -3 },
  },
  {
    id: 'multi-tilt-right',
    label: 'Angled Right',
    layout: 'phone-laptop-overlap',
    transform: { zoom: 96, offsetX: 0, offsetY: 0, tiltX: 6, tiltY: -13, tiltZ: 3 },
  },
  {
    id: 'multi-side-angled',
    label: 'Side 3D',
    layout: 'laptop-phone-side',
    transform: { zoom: 96, offsetX: 0, offsetY: 0, tiltX: 10, tiltY: -12, tiltZ: 2 },
  },
  {
    id: 'multi-top-crop',
    label: 'Top Close-Up',
    layout: 'laptop-phone-overlap',
    transform: { zoom: 132, offsetX: 0, offsetY: 18, tiltX: 0, tiltY: 0, tiltZ: 0 },
  },
  {
    id: 'multi-bottom-crop',
    label: 'Bottom Close-Up',
    layout: 'laptop-phone-side',
    transform: { zoom: 132, offsetX: 0, offsetY: -18, tiltX: 0, tiltY: 0, tiltZ: 0 },
  },
]

export function isTransformMatch(a: TransformConfig, b: TransformConfig): boolean {
  return (
    Math.abs(a.zoom - b.zoom) <= 2 &&
    Math.abs(a.offsetX - b.offsetX) <= 2 &&
    Math.abs(a.offsetY - b.offsetY) <= 2 &&
    Math.abs(a.tiltX - b.tiltX) <= 2 &&
    Math.abs(a.tiltY - b.tiltY) <= 2 &&
    Math.abs(a.tiltZ - b.tiltZ) <= 2
  )
}
