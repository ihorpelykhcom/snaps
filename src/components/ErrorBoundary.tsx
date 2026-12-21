import { Component, type ErrorInfo, type ReactNode } from 'react'
import { RotateCcw } from 'lucide-react'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  message: string
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Snaps ErrorBoundary caught:', error, info)
  }

  handleReset = () => {
    try {
      localStorage.removeItem('snaps_workspace_v1')
    } catch {
      // ignore storage errors
    }
    window.location.href = '/'
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#08080a] px-6 text-center text-neutral-100">
          <img src="/favicon.svg" alt="Snaps" className="h-11 w-11 rounded-xl" />
          <h1 className="mt-4 text-lg font-semibold">Something went wrong</h1>
          <p className="mt-1.5 max-w-sm text-xs text-neutral-400">{this.state.message}</p>
          <button
            type="button"
            onClick={this.handleReset}
            className="mt-5 flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-neutral-950 transition-colors hover:bg-neutral-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Workspace &amp; Reload</span>
          </button>
        </div>
      )
    }

    return this.props.children
  }
}
