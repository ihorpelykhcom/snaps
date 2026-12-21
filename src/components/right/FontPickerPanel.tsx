import { useEffect, useMemo, useRef, useState } from 'react'
import { Italic, Search, Sparkles, X } from 'lucide-react'
import { FontPagination } from './FontPagination'
import type { TextConfig } from '@/types/editor'
import {
  GOOGLE_FONTS_CATALOG,
  loadGoogleFonts,
  type GoogleFontCategory,
} from '@/utils/googleFonts'

interface FontPickerPanelProps {
  text: TextConfig
  onUpdateText: (patch: Partial<TextConfig>) => void
}

const CATEGORIES: { id: 'all' | GoogleFontCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'sans', label: 'Sans' },
  { id: 'serif', label: 'Serif' },
  { id: 'display', label: 'Display' },
  { id: 'mono', label: 'Mono' },
  { id: 'handwriting', label: 'Script' },
]

const WEIGHTS = [400, 500, 600, 700, 800]
const CARD_HEIGHT = 74
const CARD_GAP = 8

export function FontPickerPanel({ text, onUpdateText }: FontPickerPanelProps) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'all' | GoogleFontCategory>('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = listRef.current
    if (!el) return
    const update = () => {
      const h = el.clientHeight
      if (h > 0) {
        const count = Math.max(3, Math.floor((h + CARD_GAP) / (CARD_HEIGHT + CARD_GAP)))
        setPageSize(count)
      }
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const filteredFonts = useMemo(() => {
    const q = query.trim().toLowerCase()
    return GOOGLE_FONTS_CATALOG.filter((f) => {
      if (category !== 'all' && f.category !== category) return false
      if (q && !f.family.toLowerCase().includes(q)) return false
      return true
    })
  }, [query, category])

  const totalPages = Math.max(1, Math.ceil(filteredFonts.length / pageSize))
  const currentPage = Math.min(page, totalPages)

  const pageFonts = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return filteredFonts.slice(start, start + pageSize)
  }, [filteredFonts, currentPage, pageSize])

  // Load only the current page's fonts from Google Fonts
  useEffect(() => {
    loadGoogleFonts(pageFonts.map((f) => f.family))
  }, [pageFonts])

  const trimmedQuery = query.trim()
  const exactInCatalog = GOOGLE_FONTS_CATALOG.some(
    (f) => f.family.toLowerCase() === trimmedQuery.toLowerCase(),
  )

  const handleSelectFont = (family: string) => {
    loadGoogleFonts([family])
    onUpdateText({
      enabled: true,
      visible: true,
      fontFamily: family,
    })
  }

  // Build compact page numbers window (max 5 visible page buttons)
  const visiblePages = useMemo(() => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1)
    }
    const start = Math.max(1, Math.min(currentPage - 2, totalPages - 4))
    return Array.from({ length: 5 }, (_, i) => start + i)
  }, [currentPage, totalPages])

  return (
    <div className="flex h-full flex-col gap-3">
      {/* Search Bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setPage(1)
          }}
          placeholder="Search Google Fonts..."
          className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] py-2 pr-7 pl-8 text-xs text-neutral-100 placeholder-neutral-500 outline-none focus:border-white/30"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setPage(1)
            }}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-neutral-500 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-1">
        {CATEGORIES.map((cat) => {
          const active = category === cat.id
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategory(cat.id)
                setPage(1)
              }}
              className={`rounded-lg px-2 py-1 text-[10px] font-medium transition-colors ${
                active
                  ? 'bg-white text-neutral-950'
                  : 'bg-white/[0.04] text-neutral-400 hover:bg-white/[0.08] hover:text-neutral-200'
              }`}
            >
              {cat.label}
            </button>
          )
        })}
      </div>

      {/* Weight & Italic Controls */}
      <div className="flex items-center gap-1">
        <div className="grid flex-1 grid-cols-5 gap-1 rounded-xl border border-white/[0.06] bg-white/[0.03] p-1">
          {WEIGHTS.map((w) => {
            const active = text.fontWeight === w
            return (
              <button
                key={w}
                type="button"
                onClick={() => onUpdateText({ enabled: true, fontWeight: w })}
                className={`rounded-lg py-1 text-[10px] font-medium transition-colors ${
                  active
                    ? 'bg-white/[0.14] text-white'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {w}
              </button>
            )
          })}
        </div>
        <button
          type="button"
          title="Italic"
          onClick={() =>
            onUpdateText({
              enabled: true,
              fontStyle: text.fontStyle === 'italic' ? 'normal' : 'italic',
            })
          }
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-colors ${
            text.fontStyle === 'italic'
              ? 'border-white/50 bg-white/[0.14] text-white'
              : 'border-white/[0.06] bg-white/[0.03] text-neutral-400 hover:text-white'
          }`}
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Custom Google Font Direct Load */}
      {trimmedQuery.length >= 2 && !exactInCatalog && (
        <button
          type="button"
          onClick={() => handleSelectFont(trimmedQuery)}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-pink-500/30 bg-pink-500/10 px-3 py-2 text-xs font-medium text-pink-200 transition-colors hover:bg-pink-500/20"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span className="truncate">Load &ldquo;{trimmedQuery}&rdquo; from Google Fonts</span>
        </button>
      )}

      {/* Paginated Font Preview Cards — auto-fits exact count to available height */}
      <div ref={listRef} className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
        {pageFonts.map((font) => {
          const active = text.fontFamily.toLowerCase() === font.family.toLowerCase()
          return (
            <button
              key={font.family}
              type="button"
              onClick={() => handleSelectFont(font.family)}
              className={`flex h-[74px] w-full flex-col items-center justify-center rounded-xl border px-3 transition-colors ${
                active
                  ? 'border-white/75 bg-white/[0.09] text-white'
                  : 'border-white/[0.06] bg-white/[0.02] text-neutral-200 hover:border-white/20 hover:bg-white/[0.05]'
              }`}
            >
              <span
                className="max-w-full truncate text-xl"
                style={{
                  fontFamily: `"${font.family}", sans-serif`,
                  fontWeight: text.fontWeight,
                  fontStyle: text.fontStyle,
                }}
              >
                {text.lines[0]?.content?.trim() || 'Text'}
              </span>
              <span className="mt-0.5 text-[10px] text-neutral-500">{font.family}</span>
            </button>
          )
        })}
      </div>

      <FontPagination
        currentPage={currentPage}
        totalPages={totalPages}
        visiblePages={visiblePages}
        onSelectPage={setPage}
      />
    </div>
  )
}
