import { useCallback, useEffect, useState } from 'react'

export interface AppRoute {
  view: 'editor' | 'docs' | 'legal'
  slug: string
}

function parseRouteFromPath(pathname: string): AppRoute {
  if (pathname === '/privacy' || pathname === '/terms' || pathname === '/cookies') {
    return { view: 'legal', slug: pathname.slice(1) }
  }
  if (pathname === '/docs' || pathname.startsWith('/docs/')) {
    const slug = pathname.replace(/^\/docs\/?/, '') || 'overview'
    return { view: 'docs', slug }
  }
  return { view: 'editor', slug: 'overview' }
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
