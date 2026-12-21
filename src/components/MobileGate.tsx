import { useState } from 'react'
import { BookOpen, Eye, Link2 } from 'lucide-react'

interface MobileGateProps {
  onOpenDocs: () => void
  onCopyShareLink: () => void
}

export function MobileGate({ onOpenDocs, onCopyShareLink }: MobileGateProps) {
  const [dismissed, setDismissed] = useState(false)

  if (dismissed) {
    return (
      <div className="fixed right-3 bottom-3 left-3 z-[90] flex items-center justify-between gap-2 rounded-2xl border border-white/15 bg-[#161618]/95 px-3 py-2 text-xs text-neutral-200 shadow-2xl backdrop-blur-md min-[800px]:hidden">
        <span className="truncate text-[11px] text-neutral-300">Read-only mobile preview</span>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onCopyShareLink}
            className="flex items-center gap-1 rounded-lg bg-white/[0.08] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/[0.15]"
          >
            <Link2 className="h-3 w-3" />
            <span>Share</span>
          </button>
          <button
            type="button"
            onClick={onOpenDocs}
            className="flex items-center gap-1 rounded-lg bg-white/[0.08] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/[0.15]"
          >
            <BookOpen className="h-3 w-3" />
            <span>Docs</span>
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#141416]/96 px-6 text-center backdrop-blur-sm min-[800px]:hidden">
      <img
        src="/favicon.svg"
        alt="Snaps"
        className="h-12 w-12 rounded-xl select-none"
        draggable={false}
      />
      <h1 className="mt-5 text-xl font-semibold tracking-tight text-white">
        Best experienced on desktop
      </h1>
      <p className="mt-2 max-w-xs text-sm text-neutral-400">
        Editing works best on larger screens. You can preview the canvas read-only, copy a shareable preset link, or browse the docs.
      </p>
      <div className="mt-6 flex w-full max-w-xs flex-col gap-2.5">
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-white py-2.5 text-sm font-semibold text-neutral-950 transition-colors hover:bg-neutral-200"
        >
          <Eye className="h-4 w-4" />
          <span>Preview canvas</span>
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onCopyShareLink}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.07] py-2.5 text-xs font-medium text-white transition-colors hover:bg-white/[0.14]"
          >
            <Link2 className="h-3.5 w-3.5" />
            <span>Copy link</span>
          </button>
          <button
            type="button"
            onClick={onOpenDocs}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.07] py-2.5 text-xs font-medium text-white transition-colors hover:bg-white/[0.14]"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Open Docs</span>
          </button>
        </div>
      </div>
    </div>
  )
}
