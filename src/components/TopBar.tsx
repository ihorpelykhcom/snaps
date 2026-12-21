import {
  BookOpen,
  Command,
  Link2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Redo2,
  Sparkles,
  Undo2,
} from 'lucide-react'

interface TopBarProps {
  leftOpen: boolean
  rightOpen: boolean
  isDemo: boolean
  canUndo: boolean
  canRedo: boolean
  toast: string | null
  onToggleLeft: () => void
  onToggleRight: () => void
  onOpenDocs: () => void
  onOpenDemo: () => void
  onCopyShareLink: () => void
  onUndo: () => void
  onRedo: () => void
  onOpenShortcuts: () => void
}

export function TopBar({
  leftOpen,
  rightOpen,
  isDemo,
  canUndo,
  canRedo,
  toast,
  onToggleLeft,
  onToggleRight,
  onOpenDocs,
  onOpenDemo,
  onCopyShareLink,
  onUndo,
  onRedo,
  onOpenShortcuts,
}: TopBarProps) {
  return (
    <div className="flex items-center justify-between gap-2 px-3.5 pt-2.5 pb-1">
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label={leftOpen ? 'Hide left sidebar' : 'Show left sidebar'}
          title={leftOpen ? 'Hide left sidebar ([)' : 'Show left sidebar ([)'}
          onClick={onToggleLeft}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-white/[0.07] hover:text-white"
        >
          {leftOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={onOpenDocs}
          className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-neutral-400 transition-colors hover:bg-white/[0.07] hover:text-white"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Docs</span>
        </button>
        <button
          type="button"
          onClick={onOpenDemo}
          className={`flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors ${
            isDemo
              ? 'bg-pink-500/15 text-pink-300'
              : 'text-neutral-400 hover:bg-white/[0.07] hover:text-white'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Demo</span>
        </button>
      </div>

      <div className="flex h-7 min-w-0 items-center justify-center">
        {toast && (
          <div className="truncate rounded-full border border-white/15 bg-neutral-900/95 px-3 py-1 text-xs font-medium text-neutral-100 shadow-lg">
            {toast}
          </div>
        )}
      </div>

      <div className="flex items-center justify-end gap-1">
        <button
          type="button"
          onClick={onCopyShareLink}
          title="Copy shareable preset link"
          className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-neutral-400 transition-colors hover:bg-white/[0.07] hover:text-white"
        >
          <Link2 className="h-3.5 w-3.5" />
          <span>Share</span>
        </button>
        <button
          type="button"
          aria-label="Undo"
          title="Undo (Ctrl+Z)"
          disabled={!canUndo}
          onClick={onUndo}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-white/[0.07] hover:text-white disabled:opacity-30"
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Redo"
          title="Redo (Ctrl+Shift+Z)"
          disabled={!canRedo}
          onClick={onRedo}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-white/[0.07] hover:text-white disabled:opacity-30"
        >
          <Redo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Keyboard shortcuts"
          title="Keyboard shortcuts"
          onClick={onOpenShortcuts}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-white/[0.07] hover:text-neutral-200"
        >
          <Command className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          aria-label={rightOpen ? 'Hide right sidebar' : 'Show right sidebar'}
          title={rightOpen ? 'Hide right sidebar (])' : 'Show right sidebar (])'}
          onClick={onToggleRight}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-white/[0.07] hover:text-white"
        >
          {rightOpen ? (
            <PanelRightClose className="h-4 w-4" />
          ) : (
            <PanelRightOpen className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  )
}
