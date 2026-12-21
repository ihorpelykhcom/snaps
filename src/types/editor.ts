export type LeftTab = 'slide' | 'mockup' | 'text' | 'callout'

export type BackgroundKind = 'transparent' | 'magic'

export interface BackgroundConfig {
  kind: BackgroundKind
  magicColors: string[]
  magicPresetId: string
  magicVariant?: number // 0..4 corner rotation variants
  padding: number // 0 - 100
}

export type ShadowPreset = 'none' | 'spread' | 'hug' | 'adaptive'
export type ImageFitMode = 'cover-top' | 'cover-center' | 'contain'

export interface DeviceItem {
  id: string
  /** Catalog model ID (e.g. 'macbook-macbook-air-13', 'ios-iphone-16-pro') or virtual 'virtual-browser' | 'virtual-clean' */
  modelId: string
  /** Catalog variant ID or virtual finish */
  variantId: string
  imageUrl: string | null
  imageFit?: ImageFitMode
  visible: boolean
  shadow: ShadowPreset
  shadowOpacity: number // 0 - 100
  borderRadius: number // used for virtual 'clean' or 'browser'
}

export type CompositionLayout =
  | 'laptop-phone-overlap'
  | 'laptop-phone-side'
  | 'phone-laptop-overlap'
  | 'single'

export type TextPosition = 'top' | 'bottom' | 'left' | 'right'
export type TextAlign = 'left' | 'center' | 'right'
export type TextVerticalAlign = 'start' | 'center' | 'end'

export interface TextLine {
  id: string
  content: string
}

export interface TextConfig {
  enabled: boolean
  visible: boolean
  lines: TextLine[]
  size: number // 20 - 120
  position: TextPosition
  align: TextAlign
  verticalAlign: TextVerticalAlign
  color: string
  fontFamily: string
  fontWeight: number
  fontStyle: 'normal' | 'italic'
}

export interface CanvasSizeConfig {
  id: string
  label: string
  width: number
  height: number
}

export interface TransformConfig {
  zoom: number // 50 - 150
  offsetX: number // -40 to 40 (%)
  offsetY: number // -40 to 40 (%)
  tiltX: number // -25 to 25 (deg)
  tiltY: number // -25 to 25 (deg)
  tiltZ: number // -15 to 15 (deg)
}

export type CalloutKind = 'badge' | 'arrow' | 'logo'
export type LogoCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

export interface CalloutItem {
  id: string
  kind: CalloutKind
  x: number // 0 - 100 (%)
  y: number // 0 - 100 (%)
  text: string
  imageUrl?: string | null
  corner?: LogoCorner
  opacity?: number // 10 - 100 (for logo)
  borderRadius?: number // 0 - 50 (for logo)
  color: string
  size: number // scale / px
  rotation: number // degrees (for arrows)
  flipX?: boolean
  flipY?: boolean
}

export interface EditorState {
  canvasSize: CanvasSizeConfig
  background: BackgroundConfig
  devices: DeviceItem[]
  selectedDeviceId: string
  layout: CompositionLayout
  transform: TransformConfig
  text: TextConfig
  callouts: CalloutItem[]
}
