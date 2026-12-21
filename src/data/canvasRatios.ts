import type { CanvasSizeConfig } from '@/types/editor'

export interface RatioPreset extends CanvasSizeConfig {
  ratioText: string
}

export interface PlatformRatioGroup {
  id: 'instagram' | 'twitter' | 'youtube' | 'pinterest' | 'dribbble' | 'appstore'
  name: string
  items: RatioPreset[]
}

export const STANDARD_RATIOS: RatioPreset[] = [
  { id: 'std-16-9', label: '16:9', ratioText: '16:9', width: 1920, height: 1080 },
  { id: 'std-3-2', label: '3:2', ratioText: '3:2', width: 1920, height: 1280 },
  { id: 'std-4-3', label: '4:3', ratioText: '4:3', width: 1600, height: 1200 },
  { id: 'std-5-4', label: '5:4', ratioText: '5:4', width: 1500, height: 1200 },
  { id: 'std-1-1', label: '1:1', ratioText: '1:1', width: 1440, height: 1440 },
  { id: 'std-4-5', label: '4:5', ratioText: '4:5', width: 1080, height: 1350 },
  { id: 'std-3-4', label: '3:4', ratioText: '3:4', width: 1200, height: 1600 },
  { id: 'std-2-3', label: '2:3', ratioText: '2:3', width: 1280, height: 1920 },
  { id: 'std-9-16', label: '9:16', ratioText: '9:16', width: 1080, height: 1920 },
]

export const PLATFORM_RATIO_GROUPS: PlatformRatioGroup[] = [
  {
    id: 'instagram',
    name: 'Instagram',
    items: [
      { id: 'ig-post', label: 'Post', ratioText: '1:1', width: 1080, height: 1080 },
      { id: 'ig-portrait', label: 'Portrait', ratioText: '4:5', width: 1080, height: 1350 },
      { id: 'ig-story', label: 'Story', ratioText: '9:16', width: 1080, height: 1920 },
    ],
  },
  {
    id: 'twitter',
    name: 'Twitter',
    items: [
      { id: 'tw-tweet', label: 'Tweet', ratioText: '16:9', width: 1600, height: 900 },
      { id: 'tw-cover', label: 'Cover', ratioText: '3:1', width: 1500, height: 500 },
    ],
  },
  {
    id: 'youtube',
    name: 'YouTube',
    items: [
      { id: 'yt-banner', label: 'Banner', ratioText: '16:9', width: 2560, height: 1440 },
      { id: 'yt-thumb', label: 'Thumbnail', ratioText: '16:9', width: 1280, height: 720 },
      { id: 'yt-video', label: 'Video', ratioText: '16:9', width: 1920, height: 1080 },
    ],
  },
  {
    id: 'pinterest',
    name: 'Pinterest',
    items: [
      { id: 'pin-long', label: 'Long', ratioText: '10:21', width: 1000, height: 2100 },
      { id: 'pin-opt', label: 'Optimal', ratioText: '2:3', width: 1000, height: 1500 },
      { id: 'pin-sq', label: 'Square', ratioText: '1:1', width: 1000, height: 1000 },
    ],
  },
  {
    id: 'dribbble',
    name: 'Dribbble',
    items: [
      { id: 'dr-shot', label: 'Shot', ratioText: '4:3', width: 1600, height: 1200 },
    ],
  },
  {
    id: 'appstore',
    name: 'Appstore',
    items: [
      { id: 'as-ip69-p', label: 'iPhone 6.9"', ratioText: '1320:2868', width: 1320, height: 2868 },
      { id: 'as-ip63-p', label: 'iPhone 6.3"', ratioText: '1206:2622', width: 1206, height: 2622 },
      { id: 'as-ip65-p', label: 'iPhone 6.5"', ratioText: '1284:2778', width: 1284, height: 2778 },
      { id: 'as-duo-out-p', label: 'iPhone Duo outer', ratioText: '1398:2034', width: 1398, height: 2034 },
      { id: 'as-duo-in-p', label: 'iPhone Duo inner', ratioText: '2007:2853', width: 2007, height: 2853 },
      { id: 'as-ipad13-p', label: 'iPad 13"', ratioText: '2064:2752', width: 2064, height: 2752 },
      { id: 'as-ip69-l', label: 'iPhone 6.9"', ratioText: '2868:1320', width: 2868, height: 1320 },
      { id: 'as-ip63-l', label: 'iPhone 6.3"', ratioText: '2622:1206', width: 2622, height: 1206 },
      { id: 'as-ip65-l', label: 'iPhone 6.5"', ratioText: '2778:1284', width: 2778, height: 1284 },
      { id: 'as-duo-out-l', label: 'iPhone Duo outer', ratioText: '2034:1398', width: 2034, height: 1398 },
      { id: 'as-duo-in-l', label: 'iPhone Duo inner', ratioText: '2853:2007', width: 2853, height: 2007 },
      { id: 'as-ipad13-l', label: 'iPad 13"', ratioText: '2752:2064', width: 2752, height: 2064 },
      { id: 'as-mac', label: 'Mac', ratioText: '16:10', width: 2880, height: 1800 },
    ],
  },
]
