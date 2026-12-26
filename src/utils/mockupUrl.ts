const MOCKUPS_BASE = (() => {
  const explicit = (import.meta.env.VITE_MOCKUPS_BASE_URL as string | undefined)?.trim()
  if (explicit) return explicit.replace(/\/+$/, '')
  const apiBase = (import.meta.env.VITE_SNAPS_API_URL as string | undefined)?.trim()
  if (apiBase) return `${apiBase.replace(/\/+$/, '')}/mockups`
  return '/v1/snaps/mockups'
})()

export function resolveMockupUrl(src: string): string {
  if (!src) return src
  if (src.startsWith('/mockups/')) {
    return `${MOCKUPS_BASE}${src.slice('/mockups'.length)}`
  }
  return src
}
