import type { CSSProperties } from 'react'
import type { TextAlign, TextConfig, TextPosition, TextVerticalAlign } from '@/types/editor'

export interface SnapTarget {
  position: TextPosition
  align: TextAlign
  verticalAlign: TextVerticalAlign
}

export function computeSnapTarget(nx: number, ny: number): SnapTarget {
  const distTop = ny
  const distBottom = 1 - ny
  const distLeft = nx
  const distRight = 1 - nx
  const minDist = Math.min(distTop, distBottom, distLeft, distRight)

  if (minDist === distTop) {
    const align: TextAlign = nx < 0.34 ? 'left' : nx > 0.66 ? 'right' : 'center'
    return { position: 'top', align, verticalAlign: 'center' }
  }
  if (minDist === distBottom) {
    const align: TextAlign = nx < 0.34 ? 'left' : nx > 0.66 ? 'right' : 'center'
    return { position: 'bottom', align, verticalAlign: 'center' }
  }
  if (minDist === distLeft) {
    const verticalAlign: TextVerticalAlign = ny < 0.34 ? 'start' : ny > 0.66 ? 'end' : 'center'
    return { position: 'left', align: 'left', verticalAlign }
  }
  const verticalAlign: TextVerticalAlign = ny < 0.34 ? 'start' : ny > 0.66 ? 'end' : 'center'
  return { position: 'right', align: 'right', verticalAlign }
}

interface EdgeSnapPillsProps {
  dragState: { x: number; y: number; snap: SnapTarget }
  text: TextConfig
  textStyle: CSSProperties
}

export function EdgeSnapPills({ dragState, text, textStyle }: EdgeSnapPillsProps) {
  const pillClass = (active: boolean) =>
    active
      ? 'bg-white shadow-[0_0_12px_rgba(255,255,255,0.9)] ring-1 ring-black/20'
      : 'bg-black/25'

  return (
    <>
      <div className="pointer-events-none absolute top-3 right-14 left-14 z-40 flex items-center justify-between">
        {(['left', 'center', 'right'] as TextAlign[]).map((al) => (
          <div
            key={`top-${al}`}
            className={`h-1.5 w-9 rounded-full transition-all ${pillClass(
              dragState.snap.position === 'top' && dragState.snap.align === al,
            )}`}
          />
        ))}
      </div>

      <div className="pointer-events-none absolute right-14 bottom-3 left-14 z-40 flex items-center justify-between">
        {(['left', 'center', 'right'] as TextAlign[]).map((al) => (
          <div
            key={`bottom-${al}`}
            className={`h-1.5 w-9 rounded-full transition-all ${pillClass(
              dragState.snap.position === 'bottom' && dragState.snap.align === al,
            )}`}
          />
        ))}
      </div>

      <div className="pointer-events-none absolute top-14 bottom-14 left-3 z-40 flex flex-col items-center justify-between">
        {(['start', 'center', 'end'] as TextVerticalAlign[]).map((va) => (
          <div
            key={`left-${va}`}
            className={`h-9 w-1.5 rounded-full transition-all ${pillClass(
              dragState.snap.position === 'left' && dragState.snap.verticalAlign === va,
            )}`}
          />
        ))}
      </div>

      <div className="pointer-events-none absolute top-14 right-3 bottom-14 z-40 flex flex-col items-center justify-between">
        {(['start', 'center', 'end'] as TextVerticalAlign[]).map((va) => (
          <div
            key={`right-${va}`}
            className={`h-9 w-1.5 rounded-full transition-all ${pillClass(
              dragState.snap.position === 'right' && dragState.snap.verticalAlign === va,
            )}`}
          />
        ))}
      </div>

      <div
        className="pointer-events-none absolute z-50 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap drop-shadow-lg"
        style={{ left: `${dragState.x}px`, top: `${dragState.y}px`, ...textStyle }}
      >
        {text.lines.map((line) => (
          <div key={line.id}>{line.content || '\u00A0'}</div>
        ))}
      </div>
    </>
  )
}
