import { Archive, Copy, Download, Share2 } from 'lucide-react'
import type { CanvasSizeConfig } from '@/types/editor'

export type ExportFormat = 'png' | 'jpeg' | 'webp' | 'avif' | 'svg'

interface ExportPopoverProps {
  canvasSize: CanvasSizeConfig
  slideCount: number
  isExporting: boolean
  exportFormat: ExportFormat
  exportScale: number
  onChangeFormat: (fmt: ExportFormat) => void
  onChangeScale: (scale: number) => void
  onExportDownload: (format: ExportFormat, scale: number) => void
  onExportAllZip: (format: ExportFormat, scale: number) => void
  onExportSocialPack: (format: ExportFormat) => void
  onCopyToClipboard: () => void
  onClose: () => void
}

export function ExportPopover({
  canvasSize,
  slideCount,
  isExporting,
  exportFormat,
  exportScale,
  onChangeFormat,
  onChangeScale,
  onExportDownload,
  onExportAllZip,
  onExportSocialPack,
  onCopyToClipboard,
  onClose,
}: ExportPopoverProps) {
  return (
    <div className="absolute top-12 right-3 z-50 w-[232px] rounded-2xl border border-white/15 bg-[#1b1b1e] p-3.5 shadow-2xl">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-semibold text-white">Export Image</span>
        <button
          type="button"
          onClick={onClose}
          className="text-[11px] text-neutral-400 hover:text-white"
        >
          Close
        </button>
      </div>

      <div className="space-y-3">
        <div>
          <span className="mb-1.5 block text-[11px] text-neutral-400">Format</span>
          <div className="grid grid-cols-5 gap-1">
            {(['png', 'jpeg', 'webp', 'avif', 'svg'] as ExportFormat[]).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => onChangeFormat(fmt)}
                className={`rounded-lg py-1.5 text-[10px] font-medium uppercase transition-colors ${
                  exportFormat === fmt
                    ? 'bg-white text-neutral-950'
                    : 'bg-white/[0.05] text-neutral-300 hover:bg-white/[0.1]'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px]">
            <span className="text-neutral-400">Quality Scale</span>
            <span className="font-mono text-neutral-300">
              {canvasSize.width * exportScale} × {canvasSize.height * exportScale}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {[1, 2, 3].map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => onChangeScale(sc)}
                className={`rounded-lg py-1.5 text-[11px] font-medium transition-colors ${
                  exportScale === sc
                    ? 'bg-white text-neutral-950'
                    : 'bg-white/[0.05] text-neutral-300 hover:bg-white/[0.1]'
                }`}
              >
                {sc}x
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 pt-1">
          <button
            type="button"
            disabled={isExporting}
            onClick={() => {
              onExportDownload(exportFormat, exportScale)
              onClose()
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white py-2 text-xs font-semibold text-neutral-950 transition-colors hover:bg-neutral-200 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{isExporting ? 'Rendering...' : `Download ${exportFormat.toUpperCase()}`}</span>
          </button>
          {slideCount > 1 && (
            <button
              type="button"
              disabled={isExporting}
              onClick={() => {
                onExportAllZip(exportFormat, exportScale)
                onClose()
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.08] py-2 text-xs font-medium text-white transition-colors hover:bg-white/[0.14] disabled:opacity-50"
            >
              <Archive className="h-3.5 w-3.5" />
              <span>Download All {slideCount} Slides (.ZIP)</span>
            </button>
          )}
          <button
            type="button"
            disabled={isExporting}
            onClick={() => {
              onExportSocialPack(exportFormat)
              onClose()
            }}
            title="Export X (1600×900), Instagram (1080×1350), LinkedIn (1200×627), Square (1080×1080)"
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] py-2 text-xs font-medium text-neutral-100 transition-colors hover:bg-white/[0.12] disabled:opacity-50"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Social Pack (4 sizes .ZIP)</span>
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={() => {
              onCopyToClipboard()
              onClose()
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] py-2 text-xs font-medium text-neutral-200 transition-colors hover:bg-white/[0.08] disabled:opacity-50"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>Copy PNG</span>
          </button>
        </div>
      </div>
    </div>
  )
}
