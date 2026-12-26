import { Keyboard, MousePointerClick, X } from 'lucide-react'

interface AboutModalProps {
  open: boolean
  onClose: () => void
}

const SHORTCUTS = [
  { key: 'Drag', action: 'Orbit camera around active body or sector' },
  { key: 'Scroll / Pinch', action: 'Zoom smoothly from surface close-up to panoramic view' },
  { key: 'Click Object', action: 'Focus camera and open full astrophysical telemetry' },
  { key: 'Space', action: 'Pause or resume orbital & shader motion' },
  { key: '1 – 4', action: 'Warp between Solar System, Galaxy, Nebula & Black Hole' },
  { key: '← / →', action: 'Step through planets or deep-space landmarks' },
  { key: 'H', action: 'Toggle Photo Mode (hide / show interface)' },
  { key: 'Esc', action: 'Return to sector overview camera' },
]

export function AboutModal({ open, onClose }: AboutModalProps) {
  if (!open) return null

  return (
    <div
      id="about-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="hud-panel relative max-h-[88vh] w-full max-w-xl overflow-y-auto cosmic-scroll rounded-2xl p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.24em] text-[#e5a94c]">
              Mission Dossier & Controls
            </p>
            <h2 id="about-modal-title" className="mt-1 font-display text-2xl font-semibold tracking-wide text-[#f3f6fa]">
              ORBITVERSE 3D
            </h2>
            <p className="mt-1 text-sm text-[#9ba7b8]">
              Real-time interactive 3D space exploration observatory spanning our Solar System, Milky Way spiral arms,
              multi-wavelength star-forming nebulae, and a relativistic Kerr black hole simulator.
            </p>
          </div>

          <button
            id="btn-close-about"
            type="button"
            onClick={onClose}
            aria-label="Close Mission Dossier"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-[#9ba7b8] transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation & Shortcuts */}
        <div className="mt-6">
          <div className="flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#cbd6e4]">
            <Keyboard className="h-3.5 w-3.5 text-[#6ec5e9]" />
            <span>Navigation & Keyboard Controls</span>
          </div>
          <div className="mt-3 divide-y divide-white/[0.07] rounded-xl border border-white/[0.08] bg-white/[0.02]">
            {SHORTCUTS.map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-4 px-3.5 py-2.5 text-xs">
                <span className="text-[#b8c4d4]">{item.action}</span>
                <kbd className="shrink-0 rounded border border-white/15 bg-white/[0.06] px-2 py-0.5 font-mono-tech text-[10px] text-[#f3f6fa]">
                  {item.key}
                </kbd>
              </div>
            ))}
          </div>
        </div>

        {/* Technical Architecture Note */}
        <div className="mt-5 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
          <div className="flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#cbd6e4]">
            <MousePointerClick className="h-3.5 w-3.5 text-[#e5a94c]" />
            <span>Simulation Notes</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#9ba7b8]">
            Planetary distances and radii are logarithmically compressed in 3D space so all eight worlds remain
            navigable in a single viewport, while every telemetry figure reflects actual NASA/JPL astronomical values.
            All planetary maps, clouds, ring divisions, solar convection plasma, and relativistic accretion shaders are
            synthesized procedurally on the GPU and canvas with zero external media dependencies.
          </p>
        </div>

        {/* Prominent Creator Attribution */}
        <div className="mt-6 border-t border-white/10 pt-5 text-center">
          <p className="font-mono-tech text-[11px] font-medium uppercase tracking-[0.22em] text-[#f3f6fa]">
            CREATED BY SARDAR MOBEEN • MOBEEN DIGITAL SOLUTIONS
          </p>
          <p className="mt-1 text-[11px] text-[#64748b]">
            Built with React, TypeScript, Three.js / React Three Fiber & Tailwind CSS
          </p>
        </div>
      </div>
    </div>
  )
}
