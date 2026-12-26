import {
  BookOpen,
  Command,
  Link2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Redo2,
  Undo2,
} from 'lucide-react'

interface TopBarProps {
  leftOpen: boolean
  rightOpen: boolean
  canUndo: boolean
  canRedo: boolean
  toast: string | null
  onToggleLeft: () => void
  onToggleRight: () => void
  onOpenDocs: () => void
  onOpenLegal: () => void
  onCopyShareLink: () => void
  onUndo: () => void
  onRedo: () => void
  onOpenShortcuts: () => void
}

export function TopBar({
  leftOpen,
  rightOpen,
  canUndo,
  canRedo,
  toast,
  onToggleLeft,
  onToggleRight,
  onOpenDocs,
  onOpenLegal,
  onCopyShareLink,
  onUndo,
  onRedo,
  onOpenShortcuts,
}: TopBarProps) {
  return (
    <div className="flex items-center justify-between gap-2 px-3 pt-1 pb-1">
      <div className="flex items-center gap-1 rounded-xl border border-white/[0.07] bg-[#121215]/90 p-1 shadow-sm backdrop-blur-md">
        <button
          type="button"
          aria-label={leftOpen ? 'Hide left sidebar' : 'Show left sidebar'}
          title={leftOpen ? 'Hide left sidebar ([)' : 'Show left sidebar ([)'}
          onClick={onToggleLeft}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 transition-all duration-150 ease-out hover:bg-white/[0.08] hover:text-white active:scale-95"
        >
          {leftOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
        </button>
        <div className="mx-0.5 h-4 w-px bg-white/[0.08]" />
        <button
          type="button"
          onClick={onOpenDocs}
          className="flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-neutral-400 transition-all duration-150 ease-out hover:bg-white/[0.08] hover:text-white active:scale-[0.98]"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Docs</span>
        </button>
        <button
          type="button"
          onClick={onOpenLegal}
          className="flex h-7 items-center rounded-lg px-2 text-xs font-medium text-neutral-500 transition-all duration-150 ease-out hover:bg-white/[0.08] hover:text-neutral-200 active:scale-[0.98]"
        >
          Legal
        </button>
      </div>

      <div className="flex h-8 min-w-0 items-center justify-center">
        {toast && (
          <div className="animate-toast-in truncate rounded-full border border-white/15 bg-[#16161a]/95 px-3.5 py-1 text-xs font-medium text-neutral-100 shadow-lg backdrop-blur-md">
            {toast}
          </div>
        )}
      </div>

      <div className="flex items-center justify-end gap-1 rounded-xl border border-white/[0.07] bg-[#121215]/90 p-1 shadow-sm backdrop-blur-md">
        <button
          type="button"
          onClick={onCopyShareLink}
          title="Copy short cloud share link"
          className="flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-neutral-300 transition-all duration-150 ease-out hover:bg-white/[0.08] hover:text-white active:scale-[0.98]"
        >
          <Link2 className="h-3.5 w-3.5" />
          <span>Share</span>
        </button>
        <div className="mx-0.5 h-4 w-px bg-white/[0.08]" />
        <button
          type="button"
          aria-label="Undo"
          title="Undo (Ctrl+Z)"
          disabled={!canUndo}
          onClick={onUndo}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 transition-all duration-150 ease-out hover:bg-white/[0.08] hover:text-white active:scale-95 disabled:opacity-30"
        >
          <Undo2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          aria-label="Redo"
          title="Redo (Ctrl+Shift+Z)"
          disabled={!canRedo}
          onClick={onRedo}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 transition-all duration-150 ease-out hover:bg-white/[0.08] hover:text-white active:scale-95 disabled:opacity-30"
        >
          <Redo2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          aria-label="Keyboard shortcuts"
          title="Keyboard shortcuts (?)"
          onClick={onOpenShortcuts}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-500 transition-all duration-150 ease-out hover:bg-white/[0.08] hover:text-neutral-200 active:scale-95"
        >
          <Command className="h-3.5 w-3.5" />
        </button>
        <div className="mx-0.5 h-4 w-px bg-white/[0.08]" />
        <button
          type="button"
          aria-label={rightOpen ? 'Hide right sidebar' : 'Show right sidebar'}
          title={rightOpen ? 'Hide right sidebar (])' : 'Show right sidebar (])'}
          onClick={onToggleRight}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 transition-all duration-150 ease-out hover:bg-white/[0.08] hover:text-white active:scale-95"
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
