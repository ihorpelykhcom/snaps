import { useEffect, useState } from 'react'
import { Focus, Frame, Laptop, Plus, Type } from 'lucide-react'
import type { SavedPreset } from '@/hooks/useEditorState'
import type {
  BackgroundConfig,
  CalloutItem,
  CalloutKind,
  DeviceItem,
  EditorState,
  LeftTab,
  TextConfig,
} from '@/types/editor'
import { CalloutPanel } from './CalloutPanel'
import { MockupPanel } from './MockupPanel'
import { SlidePanel } from './SlidePanel'
import { TextPanel } from './TextPanel'

interface LeftSidebarProps {
  activeTab: LeftTab
  onTabChange: (tab: LeftTab) => void
  state: EditorState
  slideCount: number
  savedPresets: SavedPreset[]
  onSavePreset: (name: string) => void
  onApplyPreset: (preset: SavedPreset) => void
  onDeletePreset: (id: string) => void
  onResetShot: () => void
  onUpdateBackground: (patch: Partial<BackgroundConfig>) => void
  onUpdateMagicColor: (index: number, color: string) => void
  onReextractColors: () => void
  onSelectDevice: (id: string) => void
  onUpdateDevice: (id: string, patch: Partial<DeviceItem>) => void
  onAddDevice: () => void
  onSwapDevices: () => void
  onRemoveDevice: (id: string) => void
  onUpdateText: (patch: Partial<TextConfig>) => void
  onAddCallout: (kind: CalloutKind, imageUrl?: string) => void
  onUpdateCallout: (id: string, patch: Partial<CalloutItem>) => void
  onRemoveCallout: (id: string) => void
}

export function LeftSidebar({
  activeTab,
  onTabChange,
  state,
  slideCount,
  savedPresets,
  onSavePreset,
  onApplyPreset,
  onDeletePreset,
  onResetShot,
  onUpdateBackground,
  onUpdateMagicColor,
  onReextractColors,
  onSelectDevice,
  onUpdateDevice,
  onAddDevice,
  onSwapDevices,
  onRemoveDevice,
  onUpdateText,
  onAddCallout,
  onUpdateCallout,
  onRemoveCallout,
}: LeftSidebarProps) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false)

  useEffect(() => {
    if (!confirmResetOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmResetOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [confirmResetOpen])

  const tabs: { id: LeftTab; label: string; icon: typeof Frame }[] = [
    { id: 'slide', label: 'Slide', icon: Frame },
    { id: 'mockup', label: 'Mockup', icon: Laptop },
    { id: 'text', label: 'Text', icon: Type },
    { id: 'callout', label: 'Callout', icon: Focus },
  ]

  const hasUploadedImage = state.devices.some((d) => Boolean(d.imageUrl))
  const shouldConfirmReset = slideCount > 1 || hasUploadedImage

  const handleNewShotClick = () => {
    if (shouldConfirmReset) {
      setConfirmResetOpen(true)
    } else {
      onResetShot()
    }
  }

  return (
    <aside className="flex h-full w-[268px] shrink-0 flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111114] shadow-[0_12px_40px_rgba(0,0,0,0.5)] ring-1 ring-inset ring-white/[0.03]">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-3.5 py-3">
        <div className="flex items-center gap-2">
          <img
            src="/favicon.svg"
            alt="Snaps"
            className="h-6 w-6 rounded-md select-none"
            draggable={false}
          />
          <span className="text-sm font-semibold tracking-tight text-white">Snaps</span>
        </div>
        <button
          type="button"
          onClick={handleNewShotClick}
          className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1.5 text-xs font-medium text-neutral-200 transition-all duration-150 ease-out hover:border-white/20 hover:bg-white/[0.1] hover:text-white active:scale-[0.98]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New shot</span>
        </button>
      </div>

      {/* Mode Tabs */}
      <div className="border-b border-white/[0.06] p-2">
        <div className="grid grid-cols-4 gap-1 rounded-xl bg-white/[0.03] p-1">
          {tabs.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                className={`flex flex-col items-center gap-1 rounded-lg py-1.5 text-[11px] font-medium transition-all duration-150 ease-out active:scale-[0.97] ${
                  active
                    ? 'bg-white text-neutral-950 shadow-xs'
                    : 'text-neutral-400 hover:bg-white/[0.05] hover:text-neutral-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Scrollable Inspector */}
      <div className="flex-1 overflow-y-auto px-3 py-4">
        {activeTab === 'slide' && (
          <SlidePanel
            background={state.background}
            hasUploadedImage={hasUploadedImage}
            savedPresets={savedPresets}
            onSavePreset={onSavePreset}
            onApplyPreset={onApplyPreset}
            onDeletePreset={onDeletePreset}
            onUpdateBackground={onUpdateBackground}
            onUpdateMagicColor={onUpdateMagicColor}
            onReextractColors={onReextractColors}
          />
        )}

        {activeTab === 'mockup' && (
          <MockupPanel
            devices={state.devices}
            selectedDeviceId={state.selectedDeviceId}
            onSelectDevice={onSelectDevice}
            onUpdateDevice={onUpdateDevice}
            onAddDevice={onAddDevice}
            onSwapDevices={onSwapDevices}
            onRemoveDevice={onRemoveDevice}
          />
        )}

        {activeTab === 'text' && (
          <TextPanel text={state.text} onUpdateText={onUpdateText} />
        )}

        {activeTab === 'callout' && (
          <CalloutPanel
            callouts={state.callouts ?? []}
            onAddCallout={onAddCallout}
            onUpdateCallout={onUpdateCallout}
            onRemoveCallout={onRemoveCallout}
          />
        )}
      </div>

      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setConfirmResetOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-shot-dialog-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-2xl border border-white/12 bg-[#161618] p-5 shadow-2xl"
          >
            <h2 id="new-shot-dialog-title" className="text-sm font-semibold text-white">
              Start a new shot?
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-neutral-400">
              This will replace {slideCount > 1 ? `all ${slideCount} slides` : 'your current slide'}. You can undo right after if needed.
            </p>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-neutral-200 hover:bg-white/[0.08]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmResetOpen(false)
                  onResetShot()
                }}
                className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-neutral-950 hover:bg-neutral-200"
              >
                Replace
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}
