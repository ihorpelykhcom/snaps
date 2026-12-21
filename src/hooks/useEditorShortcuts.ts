import { useEffect } from 'react'
import type { LeftTab } from '@/types/editor'

interface UseEditorShortcutsParams {
  isEditorView: boolean
  onExportPng: () => void
  onCopyPng: () => void
  onShuffleBackground: () => void
  onToggleLeft: () => void
  onToggleRight: () => void
  onToggleShortcuts: () => void
  onTabChange?: (tab: LeftTab) => void
}

function isEditableTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el) return false
  return (
    el.tagName === 'INPUT' ||
    el.tagName === 'TEXTAREA' ||
    el.tagName === 'SELECT' ||
    el.isContentEditable
  )
}

export function useUndoRedoShortcuts(undo: () => void, redo: () => void) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        redo()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [undo, redo])
}

export function useEditorShortcuts({
  isEditorView,
  onExportPng,
  onCopyPng,
  onShuffleBackground,
  onToggleLeft,
  onToggleRight,
  onToggleShortcuts,
  onTabChange,
}: UseEditorShortcutsParams) {
  useEffect(() => {
    if (!isEditorView) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return
      const mod = e.metaKey || e.ctrlKey
      const key = e.key.toLowerCase()

      if (mod && key === 's') {
        e.preventDefault()
        onExportPng()
      } else if (mod && e.shiftKey && key === 'c') {
        e.preventDefault()
        onCopyPng()
      } else if (!mod && key === 'r') {
        e.preventDefault()
        onShuffleBackground()
      } else if (!mod && key === '?') {
        e.preventDefault()
        onToggleShortcuts()
      } else if (!mod && e.key === '[') {
        onToggleLeft()
      } else if (!mod && e.key === ']') {
        onToggleRight()
      } else if (!mod && !e.altKey && onTabChange) {
        if (e.key === '1') onTabChange('slide')
        else if (e.key === '2') onTabChange('mockup')
        else if (e.key === '3') onTabChange('text')
        else if (e.key === '4') onTabChange('callout')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    isEditorView,
    onExportPng,
    onCopyPng,
    onShuffleBackground,
    onToggleLeft,
    onToggleRight,
    onToggleShortcuts,
    onTabChange,
  ])
}
