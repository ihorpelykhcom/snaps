import type { CSSProperties, RefObject } from 'react'
import type { CalloutItem, LogoCorner } from '@/types/editor'

interface CalloutLayerProps {
  callouts: CalloutItem[]
  interactive: boolean
  scaleFactor?: number
  rootRef: RefObject<HTMLDivElement | null>
  onUpdateCallout?: (id: string, patch: Partial<CalloutItem>) => void
  onSelectCallout?: () => void
}

export function CalloutLayer({
  callouts,
  interactive,
  scaleFactor = 1,
  rootRef,
  onUpdateCallout,
  onSelectCallout,
}: CalloutLayerProps) {

  return (
    <>
      {callouts.map((item) => {
        const isDarkText =
          item.color.toLowerCase() === '#ffffff' || item.color.toLowerCase() === '#fbbf24'

        if (item.kind === 'logo') {
          if (!item.imageUrl) return null
          const corner: LogoCorner = item.corner ?? 'top-left'
          const marginPx = Math.max(6, Math.round(24 * scaleFactor))
          const cornerStyle: CSSProperties = {
            ...(corner.startsWith('top') ? { top: `${marginPx}px` } : { bottom: `${marginPx}px` }),
            ...(corner.endsWith('left') ? { left: `${marginPx}px` } : { right: `${marginPx}px` }),
          }

          return (
            <div
              key={item.id}
              onPointerDown={(e) => {
                if (!interactive || !onUpdateCallout) return
                e.stopPropagation()
                onSelectCallout?.()
                e.currentTarget.setPointerCapture(e.pointerId)
              }}
              onPointerMove={(e) => {
                if (!interactive || !onUpdateCallout || e.buttons !== 1) return
                const root = rootRef.current
                if (!root) return
                const rect = root.getBoundingClientRect()
                const nx = (e.clientX - rect.left) / rect.width
                const ny = (e.clientY - rect.top) / rect.height
                const nextCorner: LogoCorner =
                  ny < 0.5
                    ? nx < 0.5
                      ? 'top-left'
                      : 'top-right'
                    : nx < 0.5
                      ? 'bottom-left'
                      : 'bottom-right'
                if (nextCorner !== corner) {
                  onUpdateCallout(item.id, { corner: nextCorner })
                }
              }}
              title={interactive ? 'Drag toward any corner to snap' : undefined}
              className={`absolute z-30 select-none ${
                interactive ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'
              }`}
              style={cornerStyle}
            >
              <img
                src={item.imageUrl}
                alt="Logo"
                draggable={false}
                className="select-none object-contain drop-shadow-md"
                style={{
                  height: `${Math.max(12, item.size * scaleFactor)}px`,
                  maxWidth: `${Math.max(24, item.size * 3.5 * scaleFactor)}px`,
                  opacity: (item.opacity ?? 100) / 100,
                  borderRadius: `${Math.max(0, (item.borderRadius ?? 12) * scaleFactor)}px`,
                }}
              />
            </div>
          )
        }

        return (
          <div
            key={item.id}
            onPointerDown={(e) => {
              if (!interactive || !onUpdateCallout) return
              e.stopPropagation()
              onSelectCallout?.()
              e.currentTarget.setPointerCapture(e.pointerId)
            }}
            onPointerMove={(e) => {
              if (!interactive || !onUpdateCallout || e.buttons !== 1) return
              const root = rootRef.current
              if (!root) return
              const rect = root.getBoundingClientRect()
              const nx = Math.max(4, Math.min(96, ((e.clientX - rect.left) / rect.width) * 100))
              const ny = Math.max(4, Math.min(96, ((e.clientY - rect.top) / rect.height) * 100))
              onUpdateCallout(item.id, { x: Math.round(nx * 10) / 10, y: Math.round(ny * 10) / 10 })
            }}
            className={`absolute z-30 -translate-x-1/2 -translate-y-1/2 select-none ${
              interactive ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'
            }`}
            style={{ left: `${item.x}%`, top: `${item.y}%` }}
          >
            {item.kind === 'badge' && (
              <div
                className="rounded-full font-semibold tracking-tight shadow-lg"
                style={{
                  backgroundColor: item.color,
                  color: isDarkText ? '#09090b' : '#ffffff',
                  fontSize: `${Math.max(6, item.size * scaleFactor)}px`,
                  padding: `${Math.max(2, item.size * 0.32 * scaleFactor)}px ${Math.max(5, item.size * 0.85 * scaleFactor)}px`,
                }}
              >
                {item.text || 'Badge'}
              </div>
            )}

            {item.kind === 'arrow' && (
              <svg
                width={Math.max(12, item.size * scaleFactor)}
                height={Math.max(12, item.size * scaleFactor)}
                viewBox="0 0 64 64"
                fill="none"
                style={{
                  transform: `scale(${item.flipX ? -1 : 1}, ${item.flipY ? -1 : 1}) rotate(${item.rotation}deg)`,
                  filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.4))',
                }}
              >
                <path
                  d="M12 50C20 34 32 22 50 14M50 14L34 12M50 14L46 29"
                  stroke={item.color}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </div>
        )
      })}
    </>
  )
}
