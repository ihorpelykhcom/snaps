import { ArrowLeft, Mail, ShieldCheck } from 'lucide-react'
import { LEGAL_DOCUMENTS, LEGAL_DOC_LIST, type LegalDocType } from './legalData'

interface LegalPageProps {
  type: LegalDocType
  onSelectPath: (path: string) => void
  onBackToEditor: () => void
}

export function LegalPage({ type, onSelectPath, onBackToEditor }: LegalPageProps) {
  const doc = LEGAL_DOCUMENTS[type]

  return (
    <div className="flex h-screen w-screen gap-2.5 overflow-hidden bg-[#08080a] p-2.5 text-neutral-100">
      <aside className="hidden h-full w-[240px] shrink-0 flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-[#141416] md:flex">
        <div className="border-b border-white/[0.06] p-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/favicon.svg"
              alt="Snaps"
              className="h-8 w-8 rounded-lg select-none"
              draggable={false}
            />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold tracking-tight text-white">Snaps</div>
              <div className="truncate text-[11px] text-neutral-500">Legal & Privacy</div>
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

        <nav aria-label="Snaps legal documents" className="flex-1 space-y-1 p-3">
          {LEGAL_DOC_LIST.map((item) => {
            const active = item.type === type
            return (
              <a
                key={item.type}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault()
                  onSelectPath(item.path)
                }}
                className={`flex items-center rounded-xl px-2.5 py-2 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-white/[0.1] text-white'
                    : 'text-neutral-400 hover:bg-white/[0.04] hover:text-neutral-200'
                }`}
              >
                {item.label}
              </a>
            )
          })}
        </nav>

        <div className="border-t border-white/[0.06] p-3 text-[11px] text-neutral-500">
          snaps.ihorpelykh.com
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto rounded-2xl border border-white/[0.07] bg-[#111113]">
        <div className="mx-auto flex max-w-4xl flex-col gap-6 px-5 py-7 sm:px-10 sm:py-12">
          <div className="flex flex-wrap items-center justify-between gap-2 md:hidden">
            <button
              type="button"
              onClick={onBackToEditor}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-neutral-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Editor</span>
            </button>
            <div className="flex items-center gap-1">
              {LEGAL_DOC_LIST.map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => onSelectPath(item.path)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                    item.type === type
                      ? 'bg-white text-neutral-950'
                      : 'bg-white/[0.05] text-neutral-400'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <header className="flex flex-col gap-3 border-b border-white/[0.08] pb-6">
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-neutral-300">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span>Updated: {doc.updatedAt}</span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              {doc.title}
            </h1>
            <p className="max-w-3xl text-sm leading-relaxed text-neutral-400 sm:text-base">
              {doc.summary}
            </p>
          </header>

          <div className="flex flex-col gap-8">
            {doc.sections.map((section) => (
              <section key={section.id} id={section.id} className="flex flex-col gap-3">
                <h2 className="text-lg font-semibold text-white">{section.title}</h2>
                {section.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-sm leading-relaxed text-neutral-300">
                    {p}
                  </p>
                ))}
                {section.bullets && (
                  <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed text-neutral-300">
                    {section.bullets.map((b, idx) => (
                      <li key={idx}>{b}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <footer className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-5 text-xs text-neutral-400">
            <span>© {new Date().getFullYear()} Ihor Pelykh · snaps.ihorpelykh.com</span>
            <a
              href="mailto:hello@ihorpelykh.com"
              className="inline-flex items-center gap-1.5 font-medium text-white underline-offset-4 hover:underline"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>hello@ihorpelykh.com</span>
            </a>
          </footer>
        </div>
      </main>
    </div>
  )
}
