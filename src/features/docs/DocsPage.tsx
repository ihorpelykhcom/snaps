import { useMemo } from 'react'
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileCode,
} from 'lucide-react'
import { marked } from 'marked'
import { DOCS_ARTICLES, type DocArticle } from './articles'
import { DocContentViewer } from './DocContentViewer'

interface DocsPageProps {
  slug: string
  onSelectSlug: (slug: string) => void
  onSelectLegal: (path: string) => void
  onBackToEditor: () => void
}

const API_ORIGIN = 'https://services.api.ihorcore.com'

export function DocsPage({ slug, onSelectSlug, onSelectLegal, onBackToEditor }: DocsPageProps) {
  const index = Math.max(
    0,
    DOCS_ARTICLES.findIndex((a) => a.slug === slug),
  )
  const activeArticle = DOCS_ARTICLES[index] ?? DOCS_ARTICLES[0]
  const prevArticle = index > 0 ? DOCS_ARTICLES[index - 1] : null
  const nextArticle = index < DOCS_ARTICLES.length - 1 ? DOCS_ARTICLES[index + 1] : null

  const categories = useMemo(() => {
    return DOCS_ARTICLES.reduce<Record<string, DocArticle[]>>((acc, art) => {
      const list = acc[art.category] ?? []
      list.push(art)
      acc[art.category] = list
      return acc
    }, {})
  }, [])

  const renderedHtml = useMemo(() => {
    const md = activeArticle.content.replaceAll('{{API_ORIGIN}}', API_ORIGIN)
    return marked.parse(md, { async: false }) as string
  }, [activeArticle])

  const badgeClass = (badge: DocArticle['badge']) => {
    switch (badge) {
      case 'GET':
        return 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400'
      case 'POST':
        return 'border-sky-500/25 bg-sky-500/10 text-sky-400'
      case 'CLI':
        return 'border-purple-500/25 bg-purple-500/10 text-purple-300'
      case 'MCP':
        return 'border-amber-500/25 bg-amber-500/10 text-amber-300'
      default:
        return ''
    }
  }

  return (
    <div className="flex h-screen w-screen gap-2.5 overflow-hidden bg-[#08080a] p-2.5 text-neutral-100">
      {/* Floating Left Docs Sidebar (numo / paymock style) */}
      <aside className="flex h-full w-[264px] shrink-0 flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-[#141416]">
        {/* Header */}
        <div className="border-b border-white/[0.06] p-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/favicon.svg"
              alt="Snaps Docs"
              className="h-8 w-8 rounded-lg select-none"
              draggable={false}
            />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold tracking-tight text-white">
                Snaps Docs
              </div>
              <div className="truncate text-[11px] text-neutral-500">
                API · CLI · MCP
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToEditor}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] py-1.5 text-xs font-medium text-neutral-200 transition-colors hover:bg-white/[0.1] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Editor</span>
          </button>
        </div>

        {/* Categorized Articles */}
        <nav className="flex-1 space-y-5 overflow-y-auto p-3">
          {Object.entries(categories).map(([category, items]) => (
            <div key={category}>
              <div className="mb-1.5 px-2 text-[10px] font-semibold tracking-wider text-neutral-500 uppercase">
                {category}
              </div>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const active = item.slug === activeArticle.slug
                  return (
                    <a
                      key={item.slug}
                      href={`/docs/${item.slug}`}
                      onClick={(e) => {
                        e.preventDefault()
                        onSelectSlug(item.slug)
                      }}
                      className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-white/[0.1] text-white'
                          : 'text-neutral-400 hover:bg-white/[0.04] hover:text-neutral-200'
                      }`}
                    >
                      <span className="min-w-0 flex-1 truncate">{item.title}</span>
                      {item.badge && (
                        <span
                          className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] leading-none font-bold ${badgeClass(item.badge)}`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </a>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="space-y-1.5 border-t border-white/[0.06] p-3">
          <a
            href={`${API_ORIGIN}/v1/openapi.json`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-neutral-400 transition-colors hover:bg-white/[0.05] hover:text-white"
          >
            <FileCode className="h-4 w-4 shrink-0" />
            <span>OpenAPI JSON</span>
            <ExternalLink className="ml-auto h-3 w-3 opacity-60" />
          </a>
          <nav aria-label="Legal links" className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 px-1 pt-1 text-[10px] text-neutral-500">
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault()
                onSelectLegal('/privacy')
              }}
              className="hover:text-neutral-200"
            >
              Privacy
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault()
                onSelectLegal('/terms')
              }}
              className="hover:text-neutral-200"
            >
              Terms
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/cookies"
              onClick={(e) => {
                e.preventDefault()
                onSelectLegal('/cookies')
              }}
              className="hover:text-neutral-200"
            >
              Cookies
            </a>
          </nav>
        </div>
      </aside>

      {/* Main Scrollable Documentation Content */}
      <main className="flex-1 overflow-y-auto rounded-2xl border border-white/[0.07] bg-[#111113]">
        <div className="mx-auto max-w-4xl px-6 py-8 sm:px-10 sm:py-12">
          <DocContentViewer htmlContent={renderedHtml} />

          {/* Prev / Next Navigation Cards (numo style) */}
          {(prevArticle || nextArticle) && (
            <div className="mt-12 grid grid-cols-1 gap-4 border-t border-white/[0.08] pt-8 sm:grid-cols-2">
              {prevArticle ? (
                <a
                  href={`/docs/${prevArticle.slug}`}
                  onClick={(e) => {
                    e.preventDefault()
                    onSelectSlug(prevArticle.slug)
                  }}
                  className="group flex flex-col gap-1 rounded-xl border border-white/[0.08] bg-[#161618] p-4 text-left transition-colors hover:border-white/25 hover:bg-white/[0.04]"
                >
                  <div className="flex items-center gap-1 text-xs text-neutral-400 group-hover:text-white">
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Previous article</span>
                  </div>
                  <span className="truncate text-sm font-semibold text-neutral-100">
                    {prevArticle.title}
                  </span>
                </a>
              ) : (
                <div />
              )}

              {nextArticle ? (
                <a
                  href={`/docs/${nextArticle.slug}`}
                  onClick={(e) => {
                    e.preventDefault()
                    onSelectSlug(nextArticle.slug)
                  }}
                  className="group flex flex-col gap-1 rounded-xl border border-white/[0.08] bg-[#161618] p-4 text-right transition-colors hover:border-white/25 hover:bg-white/[0.04] sm:col-start-2"
                >
                  <div className="flex items-center justify-end gap-1 text-xs text-neutral-400 group-hover:text-white">
                    <span>Next article</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </div>
                  <span className="truncate text-sm font-semibold text-neutral-100">
                    {nextArticle.title}
                  </span>
                </a>
              ) : null}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
