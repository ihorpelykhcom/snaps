import { useEffect, useRef } from 'react'

interface DocContentViewerProps {
  htmlContent: string
}

export function DocContentViewer({ htmlContent }: DocContentViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = containerRef.current
    if (!root) return

    const preElements = root.querySelectorAll('pre')

    preElements.forEach((pre) => {
      if (pre.parentElement?.classList.contains('code-block-wrapper')) return

      const codeElement = pre.querySelector('code')
      const textToCopy = codeElement ? codeElement.innerText : pre.innerText

      let langName = ''
      if (codeElement) {
        const langClass = Array.from(codeElement.classList).find((c) =>
          c.startsWith('language-'),
        )
        if (langClass) {
          langName = langClass.replace('language-', '').toUpperCase()
        }
      }

      const wrapper = document.createElement('div')
      wrapper.className =
        'code-block-wrapper relative my-5 overflow-hidden rounded-xl border border-white/10 bg-[#0c0c0e] shadow-sm'

      const headerBar = document.createElement('div')
      headerBar.className =
        'flex items-center justify-between border-b border-white/[0.07] bg-white/[0.03] px-4 py-2 text-xs text-neutral-400 select-none'

      const langSpan = document.createElement('span')
      langSpan.className = 'font-mono text-[11px] font-semibold tracking-wider text-neutral-400'
      langSpan.textContent = langName || 'CODE'
      headerBar.appendChild(langSpan)

      const copyButton = document.createElement('button')
      copyButton.type = 'button'
      copyButton.className =
        'inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 font-sans text-[11px] font-medium text-neutral-400 transition-colors hover:bg-white/[0.08] hover:text-white'

      const setDefault = () => {
        copyButton.textContent = 'Copy'
        copyButton.classList.remove('text-emerald-400')
      }

      const setCopied = () => {
        copyButton.textContent = 'Copied ✓'
        copyButton.classList.add('text-emerald-400')
      }

      setDefault()

      let timer: number | null = null
      copyButton.addEventListener('click', async (e) => {
        e.preventDefault()
        try {
          await navigator.clipboard.writeText(textToCopy)
          setCopied()
          if (timer) window.clearTimeout(timer)
          timer = window.setTimeout(() => {
            setDefault()
            timer = null
          }, 1800)
        } catch {
          // ignore clipboard errors
        }
      })

      headerBar.appendChild(copyButton)

      pre.className =
        'm-0 overflow-x-auto bg-transparent p-4 font-mono text-[13px] leading-relaxed text-neutral-100'
      if (codeElement) {
        codeElement.className = 'block font-mono leading-relaxed'
      }

      pre.parentNode?.insertBefore(wrapper, pre)
      wrapper.appendChild(headerBar)
      wrapper.appendChild(pre)
    })
  }, [htmlContent])

  return (
    <div
      ref={containerRef}
      className="prose-doc max-w-none"
      dangerouslySetInnerHTML={{ __html: htmlContent }}
    />
  )
}
