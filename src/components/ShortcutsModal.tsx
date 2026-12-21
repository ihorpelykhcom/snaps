import { useEffect, useMemo } from 'react'
import { Command, X } from 'lucide-react'

interface ShortcutsModalProps {
  onClose: () => void
}

function isMacPlatform(): boolean {
  if (typeof navigator === 'undefined') return false
  const platform =
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ??
    navigator.platform ??
    navigator.userAgent
  return /mac|iphone|ipad|ipod/i.test(platform)
}

export function ShortcutsModal({ onClose }: ShortcutsModalProps) {
  const modKey = useMemo(() => (isMacPlatform() ? '⌘' : 'Ctrl'), [])
  const shortcuts = useMemo(
    () => [
      { keys: [modKey, 'V'], label: 'Paste screenshot into active device' },
      { keys: [modKey, 'S'], label: 'Download PNG (2x)' },
      { keys: [modKey, 'Shift', 'C'], label: 'Copy PNG to clipboard' },
      { keys: [modKey, 'Z'], label: 'Undo' },
      { keys: [modKey, 'Shift', 'Z'], label: 'Redo' },
      { keys: ['1', '2', '3', '4'], label: 'Switch Slide / Mockup / Text / Callout tabs' },
      { keys: ['R'], label: 'Shuffle Magic background' },
      { keys: ['[', ']'], label: 'Toggle Left / Right sidebar' },
      { keys: ['?'], label: 'Show / hide keyboard shortcuts' },
    ],
    [modKey],
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-white/12 bg-[#161618] p-5 shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Command className="h-4 w-4 text-neutral-400" />
            <span id="shortcuts-modal-title">Keyboard Shortcuts</span>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="rounded-lg p-1 text-neutral-400 hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          {shortcuts.map((s) => (
            <div key={s.label} className="flex items-center justify-between gap-3 text-xs">
              <span className="text-neutral-300">{s.label}</span>
              <div className="flex shrink-0 items-center gap-1">
                {s.keys.map((k) => (
                  <kbd
                    key={k}
                    className="rounded-md border border-white/12 bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-neutral-200"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
