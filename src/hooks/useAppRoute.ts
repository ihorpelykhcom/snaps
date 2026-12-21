import { useCallback, useEffect, useState } from 'react'

export interface AppRoute {
  view: 'editor' | 'docs'
  slug: string
  isDemo: boolean
}

function parseRouteFromPath(pathname: string): AppRoute {
  if (pathname === '/docs' || pathname.startsWith('/docs/')) {
    const slug = pathname.replace(/^\/docs\/?/, '') || 'overview'
    return { view: 'docs', slug, isDemo: false }
  }
  if (pathname === '/demo' || pathname === '/demo/') {
    return { view: 'editor', slug: 'overview', isDemo: true }
  }
  return { view: 'editor', slug: 'overview', isDemo: false }
}

export function useAppRoute() {
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromPath(window.location.pathname))

  const navigate = useCallback((path: string) => {
    window.history.pushState({}, '', path)
    setRoute(parseRouteFromPath(path))
  }, [])

  useEffect(() => {
    const onPopState = () => setRoute(parseRouteFromPath(window.location.pathname))
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  return { route, navigate }
}
