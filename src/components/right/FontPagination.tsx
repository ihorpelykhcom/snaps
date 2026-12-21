import { ChevronLeft, ChevronRight } from 'lucide-react'

interface FontPaginationProps {
  currentPage: number
  totalPages: number
  visiblePages: number[]
  onSelectPage: (page: number) => void
}

export function FontPagination({
  currentPage,
  totalPages,
  visiblePages,
  onSelectPage,
}: FontPaginationProps) {
  if (totalPages <= 1) return null

  return (
    <div className="flex items-center justify-center gap-1 pt-1">
      <button
        type="button"
        aria-label="Previous page"
        disabled={currentPage <= 1}
        onClick={() => onSelectPage(Math.max(1, currentPage - 1))}
        className="flex h-7 w-7 items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-30"
      >
        <ChevronLeft className="h-3.5 w-3.5" />
      </button>

      {visiblePages.map((p) => {
        const active = p === currentPage
        return (
          <button
            key={p}
            type="button"
            onClick={() => onSelectPage(p)}
            className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-medium transition-colors ${
              active
                ? 'bg-white/[0.16] text-white'
                : 'text-neutral-400 hover:bg-white/[0.06] hover:text-neutral-200'
            }`}
          >
            {p}
          </button>
        )
      })}

      <button
        type="button"
        aria-label="Next page"
        disabled={currentPage >= totalPages}
        onClick={() => onSelectPage(Math.min(totalPages, currentPage + 1))}
        className="flex h-7 w-7 items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-30"
      >
        <ChevronRight className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
