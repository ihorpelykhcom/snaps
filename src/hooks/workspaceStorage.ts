import { createDefaultState } from '@/data/presets'
import type { EditorState } from '@/types/editor'
import { getImageBlob, makeSlideImageKey } from '@/utils/imageStore'

export interface SavedPreset {
  id: string
  name: string
  state: EditorState
}

export interface WorkspaceState {
  slides: EditorState[]
  activeSlideIndex: number
}

const STORAGE_KEY = 'snaps_workspace_v1'
const PRESETS_KEY = 'snaps_presets_v1'

export function stripBlobUrls(slide: EditorState): EditorState {
  return {
    ...slide,
    devices: slide.devices.map((d) => ({
      ...d,
      imageUrl: d.imageUrl?.startsWith('blob:') ? null : d.imageUrl,
    })),
    callouts: (slide.callouts ?? []).map((c) => ({
      ...c,
      imageUrl: c.imageUrl?.startsWith('blob:') ? null : c.imageUrl,
    })),
  }
}

export function loadInitialWorkspace(): WorkspaceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { slides: [createDefaultState()], activeSlideIndex: 0 }
    const parsed = JSON.parse(raw) as WorkspaceState
    if (Array.isArray(parsed.slides) && parsed.slides.length > 0) {
      return {
        slides: parsed.slides.map((sl) => ({
          ...sl,
          callouts: Array.isArray(sl.callouts) ? sl.callouts : [],
        })),
        activeSlideIndex: Math.max(
          0,
          Math.min(parsed.activeSlideIndex ?? 0, parsed.slides.length - 1),
        ),
      }
    }
  } catch {
    // ignore corrupted localStorage
  }
  return { slides: [createDefaultState()], activeSlideIndex: 0 }
}

export function saveWorkspaceToStorage(workspace: WorkspaceState): void {
  try {
    const serializable: WorkspaceState = {
      slides: workspace.slides.map(stripBlobUrls),
      activeSlideIndex: workspace.activeSlideIndex,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable))
  } catch {
    // ignore storage quota errors
  }
}

export function loadSavedPresets(): SavedPreset[] {
  try {
    const raw = localStorage.getItem(PRESETS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as SavedPreset[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function savePresetsToStorage(presets: SavedPreset[]): void {
  try {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(presets))
  } catch {
    // ignore quota errors
  }
}

export function getSlideStorageId(slideIndex: number): string {
  return `slide-${slideIndex}`
}

export async function restoreWorkspaceImages(
  workspace: WorkspaceState,
): Promise<Array<{ slideIndex: number; deviceId: string; url: string }>> {
  const restored: Array<{ slideIndex: number; deviceId: string; url: string }> = []
  await Promise.all(
    workspace.slides.flatMap((slide, slideIndex) =>
      slide.devices.map(async (device) => {
        if (device.imageUrl) return
        const key = makeSlideImageKey(getSlideStorageId(slideIndex), device.id)
        const blob = await getImageBlob(key)
        if (blob) {
          restored.push({ slideIndex, deviceId: device.id, url: URL.createObjectURL(blob) })
        }
      }),
    ),
  )
  return restored
}
