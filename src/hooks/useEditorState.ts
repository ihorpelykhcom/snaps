import { useCallback, useEffect, useRef, useState } from 'react'
import { createDemoSlides } from '@/data/demoShowcase'
import { createDefaultState } from '@/data/presets'
import type {
  BackgroundConfig,
  CalloutItem,
  CalloutKind,
  CanvasSizeConfig,
  CompositionLayout,
  DeviceItem,
  EditorState,
  TextConfig,
  TransformConfig,
} from '@/types/editor'
import { pickPrimaryPaletteImageUrl } from '@/utils/deviceLayout'
import { extractColorsFromImage } from '@/utils/extractColors'
import { clearAllImageBlobs } from '@/utils/imageStore'
import { applySharedPreset, decodePresetFromHash } from '@/utils/sharePreset'
import {
  addCalloutToState,
  addDeviceToState,
  removeDeviceFromState,
  shuffleBackgroundInState,
  swapDevicesInState,
  updateDeviceInState,
  updateMagicColorInState,
} from './editorReducers'
import { useUndoRedoShortcuts } from './useEditorShortcuts'
import {
  loadInitialWorkspace,
  loadSavedPresets,
  restoreWorkspaceImages,
  type SavedPreset,
  savePresetsToStorage,
  saveWorkspaceToStorage,
  stripBlobUrls,
  type WorkspaceState,
} from './workspaceStorage'

export type { SavedPreset }

interface HistoryState {
  past: WorkspaceState[]
  present: WorkspaceState
  future: WorkspaceState[]
}

const MAX_HISTORY = 40

function loadInitialWorkspaceWithHash(): WorkspaceState {
  const ws = loadInitialWorkspace()
  if (typeof window === 'undefined' || !window.location.hash) return ws
  const shared = decodePresetFromHash(window.location.hash)
  if (!shared) return ws
  const idx = ws.activeSlideIndex
  return {
    ...ws,
    slides: ws.slides.map((sl, i) => (i === idx ? applySharedPreset(sl, shared) : sl)),
  }
}

export function useEditorState(initialDemo = false) {
  const [history, setHistory] = useState<HistoryState>(() => ({
    past: [],
    present: initialDemo
      ? { slides: createDemoSlides(), activeSlideIndex: 0 }
      : loadInitialWorkspaceWithHash(),
    future: [],
  }))
  const [savedPresets, setSavedPresets] = useState<SavedPreset[]>(() => loadSavedPresets())
  const prevDemoRef = useRef(initialDemo)
  const restoredImagesRef = useRef<string[]>([])

  useEffect(() => {
    if (initialDemo) return
    let cancelled = false
    void restoreWorkspaceImages(history.present).then((items) => {
      if (cancelled || items.length === 0) {
        for (const it of items) URL.revokeObjectURL(it.url)
        return
      }
      restoredImagesRef.current.push(...items.map((it) => it.url))
      setHistory((h) => {
        const nextSlides = h.present.slides.map((sl, sIdx) => {
          const matches = items.filter((it) => it.slideIndex === sIdx)
          if (matches.length === 0) return sl
          return {
            ...sl,
            devices: sl.devices.map((d) => {
              const found = matches.find((m) => m.deviceId === d.id)
              return found && !d.imageUrl ? { ...d, imageUrl: found.url } : d
            }),
          }
        })
        return { ...h, present: { ...h.present, slides: nextSlides } }
      })
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialDemo])

  useEffect(() => {
    const urls = restoredImagesRef.current
    return () => {
      for (const u of urls) URL.revokeObjectURL(u)
      urls.length = 0
    }
  }, [])

  useEffect(() => {
    if (prevDemoRef.current === initialDemo) return
    prevDemoRef.current = initialDemo
    const nextPresent = initialDemo
      ? { slides: createDemoSlides(), activeSlideIndex: 0 }
      : loadInitialWorkspace()
    queueMicrotask(() => setHistory({ past: [], present: nextPresent, future: [] }))
  }, [initialDemo])

  const workspace = history.present
  const state = workspace.slides[workspace.activeSlideIndex] ?? workspace.slides[0]
  const canUndo = history.past.length > 0
  const canRedo = history.future.length > 0

  useEffect(() => {
    if (initialDemo) return
    saveWorkspaceToStorage(workspace)
  }, [initialDemo, workspace])

  useEffect(() => {
    savePresetsToStorage(savedPresets)
  }, [savedPresets])

  const commitWorkspace = useCallback((updater: (prev: WorkspaceState) => WorkspaceState) => {
    setHistory((h) => {
      const next = updater(h.present)
      if (next === h.present) return h
      return { past: [...h.past.slice(-(MAX_HISTORY - 1)), h.present], present: next, future: [] }
    })
  }, [])

  const commit = useCallback(
    (updater: (prev: EditorState) => EditorState) => {
      commitWorkspace((ws) => {
        const idx = ws.activeSlideIndex
        const current = ws.slides[idx]
        const nextSlide = updater(current)
        if (nextSlide === current) return ws
        return { ...ws, slides: ws.slides.map((sl, i) => (i === idx ? nextSlide : sl)) }
      })
    },
    [commitWorkspace],
  )

  const undo = useCallback(() => {
    setHistory((h) => {
      if (h.past.length === 0) return h
      return {
        past: h.past.slice(0, -1),
        present: h.past[h.past.length - 1],
        future: [h.present, ...h.future.slice(0, MAX_HISTORY - 1)],
      }
    })
  }, [])

  const redo = useCallback(() => {
    setHistory((h) => {
      if (h.future.length === 0) return h
      return {
        past: [...h.past, h.present],
        present: h.future[0],
        future: h.future.slice(1),
      }
    })
  }, [])

  useUndoRedoShortcuts(undo, redo)

  const selectSlide = useCallback((index: number) => {
    setHistory((h) => {
      if (index < 0 || index >= h.present.slides.length) return h
      return { ...h, present: { ...h.present, activeSlideIndex: index } }
    })
  }, [])

  const addSlide = useCallback(() => {
    commitWorkspace((ws) => {
      if (ws.slides.length >= 10) return ws
      const current = ws.slides[ws.activeSlideIndex]
      const cloned: EditorState = {
        ...current,
        devices: current.devices.map((d) => ({ ...d, imageUrl: null })),
        callouts: [],
      }
      const nextSlides = [...ws.slides, cloned]
      return { slides: nextSlides, activeSlideIndex: nextSlides.length - 1 }
    })
  }, [commitWorkspace])

  const deleteSlide = useCallback(
    (index: number) => {
      commitWorkspace((ws) => {
        if (ws.slides.length <= 1) return ws
        const nextSlides = ws.slides.filter((_, i) => i !== index)
        return {
          slides: nextSlides,
          activeSlideIndex: Math.max(0, Math.min(ws.activeSlideIndex, nextSlides.length - 1)),
        }
      })
    },
    [commitWorkspace],
  )

  const loadDemoShowcase = useCallback(() => {
    commitWorkspace(() => ({ slides: createDemoSlides(), activeSlideIndex: 0 }))
  }, [commitWorkspace])

  const resetShot = useCallback(() => {
    void clearAllImageBlobs()
    commitWorkspace(() => ({ slides: [createDefaultState()], activeSlideIndex: 0 }))
  }, [commitWorkspace])

  const extractPaletteFromUrl = useCallback(async (imageUrl: string) => {
    const colors = await extractColorsFromImage(imageUrl)
    setHistory((h) => {
      const idx = h.present.activeSlideIndex
      const nextSlides = h.present.slides.map((sl, i) =>
        i === idx ? { ...sl, background: { ...sl.background, magicColors: colors } } : sl,
      )
      return { ...h, present: { ...h.present, slides: nextSlides } }
    })
  }, [])

  const selectDevice = useCallback((id: string) => {
    setHistory((h) => {
      const idx = h.present.activeSlideIndex
      const nextSlides = h.present.slides.map((sl, i) =>
        i === idx ? { ...sl, selectedDeviceId: id } : sl,
      )
      return { ...h, present: { ...h.present, slides: nextSlides } }
    })
  }, [])

  const updateDevice = useCallback(
    (id: string, patch: Partial<DeviceItem>) => {
      commit((s) => updateDeviceInState(s, id, patch))
      if (patch.imageUrl !== undefined || patch.modelId !== undefined || patch.visible !== undefined) {
        const prevPrimary = pickPrimaryPaletteImageUrl(state.devices)
        const nextState = updateDeviceInState(state, id, patch)
        const currPrimary = pickPrimaryPaletteImageUrl(nextState.devices)
        if (currPrimary && (currPrimary !== prevPrimary || patch.imageUrl === currPrimary)) {
          void extractPaletteFromUrl(currPrimary)
        }
      }
    },
    [commit, state, extractPaletteFromUrl],
  )

  const setDevicesBatch = useCallback(
    (devices: DeviceItem[], layout: CompositionLayout) => {
      commit((s) => ({ ...s, devices, selectedDeviceId: devices[0]?.id ?? s.selectedDeviceId, layout }))
      const primaryUrl = pickPrimaryPaletteImageUrl(devices)
      if (primaryUrl) void extractPaletteFromUrl(primaryUrl)
    },
    [commit, extractPaletteFromUrl],
  )

  const saveCurrentAsPreset = useCallback(
    (name: string) => {
      const trimmed = name.trim()
      if (!trimmed) return
      setSavedPresets((prev) => [
        { id: `preset-${Date.now()}`, name: trimmed, state: stripBlobUrls(state) },
        ...prev.slice(0, 11),
      ])
    },
    [state],
  )

  return {
    state, slides: workspace.slides, activeSlideIndex: workspace.activeSlideIndex,
    savedPresets, canUndo, canRedo, undo, redo,
    selectSlide, addSlide, deleteSlide, loadDemoShowcase, resetShot,
    setCanvasSize: useCallback((c: CanvasSizeConfig) => commit((s) => ({ ...s, canvasSize: c })), [commit]),
    updateBackground: useCallback((p: Partial<BackgroundConfig>) => commit((s) => ({ ...s, background: { ...s.background, ...p } })), [commit]),
    updateMagicColor: useCallback((i: number, c: string) => commit((s) => updateMagicColorInState(s, i, c)), [commit]),
    extractPaletteFromUrl, selectDevice, updateDevice,
    addDevice: useCallback(() => commit(addDeviceToState), [commit]),
    setDevicesBatch,
    swapDevices: useCallback(() => commit(swapDevicesInState), [commit]),
    removeDevice: useCallback((id: string) => commit((s) => removeDeviceFromState(s, id)), [commit]),
    setLayout: useCallback((layout: CompositionLayout) => commit((s) => ({ ...s, layout })), [commit]),
    updateTransform: useCallback((p: Partial<TransformConfig>) => commit((s) => ({ ...s, transform: { ...s.transform, ...p } })), [commit]),
    updateText: useCallback((p: Partial<TextConfig>) => commit((s) => ({ ...s, text: { ...s.text, ...p } })), [commit]),
    addCallout: useCallback((k: CalloutKind, img?: string) => commit((s) => addCalloutToState(s, k, img)), [commit]),
    updateCallout: useCallback((id: string, p: Partial<CalloutItem>) => commit((s) => ({ ...s, callouts: (s.callouts ?? []).map((c) => (c.id === id ? { ...c, ...p } : c)) })), [commit]),
    removeCallout: useCallback((id: string) => commit((s) => ({ ...s, callouts: (s.callouts ?? []).filter((c) => c.id !== id) })), [commit]),
    shuffleBackground: useCallback(() => commit(shuffleBackgroundInState), [commit]),
    saveCurrentAsPreset,
    applySavedPreset: useCallback((p: SavedPreset) => commit((s) => ({ ...p.state, devices: p.state.devices.map((d, i) => ({ ...d, imageUrl: s.devices[i]?.imageUrl ?? null })) })), [commit]),
    deleteSavedPreset: useCallback((id: string) => setSavedPresets((prev) => prev.filter((p) => p.id !== id)), []),
  }
}
