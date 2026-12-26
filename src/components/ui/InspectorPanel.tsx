import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Flame,
  Gauge,
  Globe,
  Layers,
  RotateCcw,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react'
import { NEBULA_BAND_INFO } from '../../data/deepSpace'
import type {
  BlackHoleParams,
  CelestialBodyData,
  DeepSpaceLandmark,
  NebulaBand,
  SectorId,
} from '../../types/space'

interface InspectorPanelProps {
  sector: SectorId
  selectedBody: CelestialBodyData | null
  selectedLandmark: DeepSpaceLandmark | null
  onClose: () => void
  onStepPrev: () => void
  onStepNext: () => void
  nebulaBand: NebulaBand
  onChangeNebulaBand: (band: NebulaBand) => void
  blackHoleParams: BlackHoleParams
  onChangeBlackHoleParams: (params: BlackHoleParams) => void
  isHudHidden: boolean
}

function formatSchwarzschildKm(massMillionSuns: number): string {
  // r_s = 2.953 km * (M / M_sun)
  const rsKm = 2.953 * massMillionSuns * 1e6
  if (rsKm >= 1.496e8) {
    return `${(rsKm / 1.496e8).toFixed(1)} AU`
  }
  return `${(rsKm / 1e6).toFixed(1)}M km`
}

function computeIscoRatio(spin: number): number {
  // Prograde Kerr ISCO ranges from 3.0 r_s (a*=0) down to 0.5 r_s (a*=1)
  return 3.0 - 2.5 * Math.pow(spin, 1.35)
}

export function InspectorPanel({
  sector,
  selectedBody,
  selectedLandmark,
  onClose,
  onStepPrev,
  onStepNext,
  nebulaBand,
  onChangeNebulaBand,
  blackHoleParams,
  onChangeBlackHoleParams,
  isHudHidden,
}: InspectorPanelProps) {
  if (isHudHidden) return null

  const hasSelection = Boolean(selectedBody || selectedLandmark)
  if (!hasSelection) return null

  return (
    <aside
      id="inspector-panel"
      aria-label="Astrophysical Telemetry Inspector"
      className="hud-panel pointer-events-auto fixed bottom-44 right-3 top-32 z-20 flex w-[calc(100vw-1.5rem)] max-w-[392px] flex-col overflow-hidden rounded-2xl transition-all duration-300 sm:bottom-36 sm:right-4 sm:top-24 lg:bottom-24 lg:top-20"
    >
      {/* Top Sticky Header */}
      <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
        <div className="min-w-0">
          <p
            className="font-mono-tech text-[10px] uppercase tracking-[0.2em]"
            style={{ color: selectedBody?.accentColor ?? selectedLandmark?.accentColor ?? '#E5A94C' }}
          >
            {selectedBody ? selectedBody.category : selectedLandmark?.designation}
          </p>
          <h2 className="mt-0.5 truncate font-display text-xl font-semibold tracking-wide text-[#f3f6fa]">
            {selectedBody ? selectedBody.name : selectedLandmark?.name}
          </h2>
          <p className="truncate text-xs text-[#9ba7b8]">
            {selectedBody ? selectedBody.subtitle : selectedLandmark?.category}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            id="btn-inspector-prev"
            type="button"
            onClick={onStepPrev}
            title="Previous Object (←)"
            aria-label="Previous Object"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 text-[#b8c4d4] transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            id="btn-inspector-next"
            type="button"
            onClick={onStepNext}
            title="Next Object (→)"
            aria-label="Next Object"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 text-[#b8c4d4] transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            id="btn-inspector-close"
            type="button"
            onClick={onClose}
            title="Return to Overview (Esc)"
            aria-label="Close Inspector"
            className="ml-1 flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 text-[#b8c4d4] transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Telemetry Content */}
      <div className="cosmic-scroll flex-1 space-y-5 overflow-y-auto px-5 py-4">
        {/* SOLAR SYSTEM BODY INSPECTOR */}
        {selectedBody && (
          <>
            <p className="text-[13px] leading-relaxed text-[#cfd8e6]">{selectedBody.summary}</p>

            {/* Primary Telemetry Readout */}
            <div>
              <div className="mb-2.5 flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#8ea0b5]">
                <Gauge className="h-3.5 w-3.5 text-[#6ec5e9]" />
                <span>Physical & Orbital Telemetry</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Diameter', value: selectedBody.telemetry.diameterKm },
                  { label: 'Mass', value: selectedBody.telemetry.mass },
                  { label: 'Distance', value: selectedBody.telemetry.distanceFromSun },
                  { label: 'Orbital Period', value: selectedBody.telemetry.orbitalPeriod },
                  { label: 'Rotation', value: selectedBody.telemetry.rotationPeriod },
                  { label: 'Temperature', value: selectedBody.telemetry.surfaceTemp },
                  { label: 'Gravity', value: selectedBody.telemetry.surfaceGravity },
                  { label: 'Natural Moons', value: selectedBody.telemetry.moonsCount },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-lg border border-white/[0.07] bg-white/[0.025] px-3 py-2"
                  >
                    <div className="font-mono-tech text-[9.5px] uppercase tracking-[0.14em] text-[#7c8da3]">
                      {metric.label}
                    </div>
                    <div className="mt-0.5 font-mono-tech text-[11.5px] font-medium text-[#f3f6fa]">
                      {metric.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Earth Ratio Comparison (for non-Sun bodies) */}
            {selectedBody.id !== 'sun' && (
              <div>
                <div className="mb-2 flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#8ea0b5]">
                  <Globe className="h-3.5 w-3.5 text-[#e5a94c]" />
                  <span>Scale Relative to Earth</span>
                </div>
                <div className="space-y-2.5 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
                  <div>
                    <div className="flex justify-between font-mono-tech text-[10.5px]">
                      <span className="text-[#9ba7b8]">Equatorial Diameter</span>
                      <span className="text-[#f3f6fa]">{selectedBody.earthComparison.diameterRatio.toFixed(2)}× Earth</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, Math.max(5, Math.log10(selectedBody.earthComparison.diameterRatio * 10 + 1) * 46))}%`,
                          backgroundColor: selectedBody.accentColor,
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between font-mono-tech text-[10.5px]">
                      <span className="text-[#9ba7b8]">Surface Gravity</span>
                      <span className="text-[#f3f6fa]">{selectedBody.earthComparison.gravityRatio.toFixed(2)} g</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-[#6ec5e9] transition-all duration-500"
                        style={{
                          width: `${Math.min(100, Math.max(8, (selectedBody.earthComparison.gravityRatio / 2.6) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Atmospheric Composition */}
            <div>
              <div className="mb-2 flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#8ea0b5]">
                <Layers className="h-3.5 w-3.5 text-[#6ec5e9]" />
                <span>{selectedBody.id === 'sun' ? 'Photospheric Composition' : 'Atmospheric Composition'}</span>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/10">
                  {selectedBody.atmosphere.map((gas) => (
                    <div
                      key={gas.name}
                      style={{ width: `${Math.max(gas.percentage, 2)}%`, backgroundColor: gas.color }}
                      title={`${gas.name}: ${gas.percentage}%`}
                    />
                  ))}
                </div>
                <div className="mt-3 space-y-1.5">
                  {selectedBody.atmosphere.map((gas) => (
                    <div key={gas.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: gas.color }} />
                        <span className="text-[#cbd6e4]">{gas.name}</span>
                        <span className="font-mono-tech text-[10px] text-[#7c8da3]">{gas.symbol}</span>
                      </div>
                      <span className="font-mono-tech text-[11px] text-[#f3f6fa]">{gas.percentage}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Key Scientific Highlights */}
            <div>
              <div className="mb-2 flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#8ea0b5]">
                <Sparkles className="h-3.5 w-3.5 text-[#e5a94c]" />
                <span>Astrophysical Highlights</span>
              </div>
              <ul className="space-y-2">
                {selectedBody.highlights.map((note, idx) => (
                  <li key={idx} className="flex gap-2.5 text-xs leading-relaxed text-[#b8c4d4]">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#e5a94c]/80" />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Notable Missions */}
            <div>
              <div className="mb-2 flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#8ea0b5]">
                <Compass className="h-3.5 w-3.5 text-[#6ec5e9]" />
                <span>Notable Missions</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectedBody.notableMissions.map((m) => (
                  <span
                    key={m}
                    className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono-tech text-[10.5px] text-[#dbe4f0]"
                  >
                    {m}
                  </span>
                ))}
              </div>
            </div>
          </>
        )}

        {/* DEEP-SPACE LANDMARK INSPECTOR (GALAXY / NEBULA / BLACK HOLE) */}
        {selectedLandmark && (
          <>
            <p className="text-[13px] leading-relaxed text-[#cfd8e6]">{selectedLandmark.summary}</p>

            {/* Primary Stats */}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-white/[0.07] bg-white/[0.025] px-3 py-2">
                <div className="font-mono-tech text-[9.5px] uppercase tracking-[0.14em] text-[#7c8da3]">Location</div>
                <div className="mt-0.5 font-mono-tech text-[11.5px] text-[#f3f6fa]">{selectedLandmark.distanceLabel}</div>
              </div>
              <div className="rounded-lg border border-white/[0.07] bg-white/[0.025] px-3 py-2">
                <div className="font-mono-tech text-[9.5px] uppercase tracking-[0.14em] text-[#7c8da3]">Scale</div>
                <div className="mt-0.5 font-mono-tech text-[11.5px] text-[#f3f6fa]">{selectedLandmark.scaleLabel}</div>
              </div>
              {selectedLandmark.metrics.map((m) => (
                <div key={m.label} className="rounded-lg border border-white/[0.07] bg-white/[0.025] px-3 py-2">
                  <div className="font-mono-tech text-[9.5px] uppercase tracking-[0.14em] text-[#7c8da3]">{m.label}</div>
                  <div className="mt-0.5 font-mono-tech text-[11.5px] text-[#f3f6fa]">{m.value}</div>
                </div>
              ))}
            </div>

            {/* Interactive Nebula Spectroscopy Console */}
            {sector === 'nebula' && (
              <div className="rounded-xl border border-white/[0.09] bg-white/[0.03] p-3.5">
                <div className="flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#e5a94c]">
                  <Flame className="h-3.5 w-3.5" />
                  <span>Multi-Wavelength Spectrometer</span>
                </div>
                <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                  {(['visible', 'infrared', 'xray'] as NebulaBand[]).map((b) => (
                    <button
                      key={b}
                      id={`inspector-band-${b}`}
                      type="button"
                      onClick={() => onChangeNebulaBand(b)}
                      className={`rounded-lg px-2 py-1.5 font-mono-tech text-[10.5px] uppercase tracking-wider transition-all cursor-pointer ${
                        nebulaBand === b
                          ? 'bg-[#f3f6fa] text-[#050810] font-semibold'
                          : 'border border-white/10 bg-white/[0.03] text-[#aeb9c8] hover:text-white'
                      }`}
                    >
                      {NEBULA_BAND_INFO[b].label}
                    </button>
                  ))}
                </div>
                <div className="mt-3 text-xs leading-relaxed text-[#b8c4d4]">
                  <span className="font-mono-tech text-[10.5px] text-[#6ec5e9]">
                    {NEBULA_BAND_INFO[nebulaBand].telescope} · {NEBULA_BAND_INFO[nebulaBand].wavelength}
                  </span>
                  <p className="mt-1">{NEBULA_BAND_INFO[nebulaBand].description}</p>
                </div>
              </div>
            )}

            {/* Interactive Black Hole General Relativity Simulator Console */}
            {sector === 'black-hole' && (
              <div className="rounded-xl border border-white/[0.09] bg-white/[0.03] p-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#e5a94c]">
                    <Sliders className="h-3.5 w-3.5" />
                    <span>Kerr Spacetime Parameters</span>
                  </div>
                  <span className="font-mono-tech text-[10px] text-[#6ec5e9]">LIVE GR</span>
                </div>

                <div className="mt-3 space-y-3.5">
                  <div>
                    <div className="flex justify-between font-mono-tech text-[10.5px]">
                      <span className="text-[#9ba7b8]">Mass (M)</span>
                      <span className="text-[#f3f6fa]">
                        {blackHoleParams.massMillionSuns >= 1000
                          ? `${(blackHoleParams.massMillionSuns / 1000).toFixed(2)}B M☉`
                          : `${blackHoleParams.massMillionSuns.toFixed(1)}M M☉`}
                      </span>
                    </div>
                    <input
                      id="slider-bh-mass"
                      type="range"
                      min={4.3}
                      max={6500}
                      step={5}
                      value={blackHoleParams.massMillionSuns}
                      onChange={(e) =>
                        onChangeBlackHoleParams({
                          ...blackHoleParams,
                          massMillionSuns: Number(e.target.value),
                        })
                      }
                      className="astro-slider mt-1.5"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between font-mono-tech text-[10.5px]">
                      <span className="text-[#9ba7b8]">Kerr Spin (a*)</span>
                      <span className="text-[#f3f6fa]">{blackHoleParams.spin.toFixed(3)} c</span>
                    </div>
                    <input
                      id="slider-bh-spin"
                      type="range"
                      min={0}
                      max={0.998}
                      step={0.01}
                      value={blackHoleParams.spin}
                      onChange={(e) =>
                        onChangeBlackHoleParams({
                          ...blackHoleParams,
                          spin: Number(e.target.value),
                        })
                      }
                      className="astro-slider mt-1.5"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between font-mono-tech text-[10.5px]">
                      <span className="text-[#9ba7b8]">Accretion Luminosity</span>
                      <span className="text-[#f3f6fa]">{Math.round(blackHoleParams.accretionRate * 100)}%</span>
                    </div>
                    <input
                      id="slider-bh-accretion"
                      type="range"
                      min={0.35}
                      max={1.55}
                      step={0.05}
                      value={blackHoleParams.accretionRate}
                      onChange={(e) =>
                        onChangeBlackHoleParams({
                          ...blackHoleParams,
                          accretionRate: Number(e.target.value),
                        })
                      }
                      className="astro-slider mt-1.5"
                    />
                  </div>
                </div>

                {/* Live Computed Relativistic Output */}
                <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-white/[0.08] pt-3 font-mono-tech text-[10.5px]">
                  <div>
                    <span className="block text-[9.5px] uppercase text-[#7c8da3]">Schwarzschild r_s</span>
                    <span className="text-[#f3f6fa]">{formatSchwarzschildKm(blackHoleParams.massMillionSuns)}</span>
                  </div>
                  <div>
                    <span className="block text-[9.5px] uppercase text-[#7c8da3]">Inner ISCO Orbit</span>
                    <span className="text-[#f3f6fa]">{computeIscoRatio(blackHoleParams.spin).toFixed(2)} × r_s</span>
                  </div>
                </div>
              </div>
            )}

            {/* Highlights */}
            <div>
              <div className="mb-2 flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#8ea0b5]">
                <Sparkles className="h-3.5 w-3.5 text-[#e5a94c]" />
                <span>Observatory Notes</span>
              </div>
              <ul className="space-y-2">
                {selectedLandmark.highlights.map((note, idx) => (
                  <li key={idx} className="flex gap-2.5 text-xs leading-relaxed text-[#b8c4d4]">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6ec5e9]/80" />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>

      {/* Footer Action */}
      <div className="border-t border-white/[0.08] px-5 py-3">
        <button
          id="btn-return-overview"
          type="button"
          onClick={onClose}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/12 bg-white/[0.04] py-2 text-xs font-medium text-[#e2e9f3] transition-colors hover:bg-white/[0.09] hover:text-white cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Return to Sector Overview</span>
        </button>
      </div>
    </aside>
  )
}
