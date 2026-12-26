import {
  CircleDot,
  FastForward,
  Pause,
  Play,
  RotateCcw,
  Tag,
} from 'lucide-react'
import {
  BLACK_HOLE_LANDMARKS,
  GALAXY_LANDMARKS,
  NEBULA_BAND_INFO,
  NEBULA_LANDMARKS,
} from '../../data/deepSpace'
import { SOLAR_SYSTEM_BODIES } from '../../data/solarSystem'
import type { BlackHoleParams, NebulaBand, SectorId } from '../../types/space'

interface BottomDockProps {
  sector: SectorId
  selectedBodyId: string | null
  onSelectBody: (id: string) => void
  selectedLandmarkId: string | null
  onSelectLandmark: (id: string) => void
  isPaused: boolean
  onTogglePause: () => void
  timeScale: number
  onCycleTimeScale: () => void
  showOrbits: boolean
  onToggleOrbits: () => void
  showLabels: boolean
  onToggleLabels: () => void
  onResetView: () => void
  nebulaBand: NebulaBand
  onChangeNebulaBand: (band: NebulaBand) => void
  blackHoleParams: BlackHoleParams
  onChangeBlackHoleParams: (params: BlackHoleParams) => void
  isHudHidden: boolean
}

const BH_PRESETS: { id: string; label: string; params: BlackHoleParams }[] = [
  { id: 'sgr-a', label: 'Sgr A*', params: { massMillionSuns: 4.3, spin: 0.72, accretionRate: 0.85 } },
  { id: 'gargantua', label: 'Gargantua', params: { massMillionSuns: 100, spin: 0.99, accretionRate: 1.2 } },
  { id: 'm87', label: 'M87*', params: { massMillionSuns: 6500, spin: 0.92, accretionRate: 1.45 } },
]

export function BottomDock({
  sector,
  selectedBodyId,
  onSelectBody,
  selectedLandmarkId,
  onSelectLandmark,
  isPaused,
  onTogglePause,
  timeScale,
  onCycleTimeScale,
  showOrbits,
  onToggleOrbits,
  showLabels,
  onToggleLabels,
  onResetView,
  nebulaBand,
  onChangeNebulaBand,
  blackHoleParams,
  onChangeBlackHoleParams,
  isHudHidden,
}: BottomDockProps) {
  if (isHudHidden) return null

  const activeLandmarks =
    sector === 'galaxy'
      ? GALAXY_LANDMARKS
      : sector === 'nebula'
      ? NEBULA_LANDMARKS
      : sector === 'black-hole'
      ? BLACK_HOLE_LANDMARKS
      : []

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2 p-3 sm:p-4">
      <div className="flex w-full max-w-6xl flex-col items-center gap-2 lg:flex-row lg:items-end lg:justify-between">
        {/* Left/Center Selector Rail */}
        <div className="hud-panel pointer-events-auto flex w-full max-w-full items-center gap-1 overflow-x-auto cosmic-scroll rounded-xl p-1.5 lg:w-auto">
          {sector === 'solar-system'
            ? SOLAR_SYSTEM_BODIES.map((body) => {
                const active = selectedBodyId === body.id
                return (
                  <button
                    key={body.id}
                    id={`planet-btn-${body.id}`}
                    type="button"
                    onClick={() => onSelectBody(body.id)}
                    className={`flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                      active
                        ? 'bg-[#f3f6fa] text-[#050810]'
                        : 'text-[#cbd6e4] hover:bg-white/[0.07] hover:text-white'
                    }`}
                  >
                    <span className="relative flex h-3 w-3 items-center justify-center">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: body.accentColor }}
                      />
                      {body.hasRings && (
                        <span
                          className="pointer-events-none absolute h-1.5 w-4 -rotate-12 rounded-full border"
                          style={{ borderColor: active ? '#050810' : body.accentColor }}
                        />
                      )}
                    </span>
                    <span className="whitespace-nowrap">{body.id === 'sun' ? 'Sun' : body.name}</span>
                  </button>
                )
              })
            : activeLandmarks.map((lm) => {
                const active = selectedLandmarkId === lm.id
                return (
                  <button
                    key={lm.id}
                    id={`landmark-btn-${lm.id}`}
                    type="button"
                    onClick={() => onSelectLandmark(lm.id)}
                    className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                      active
                        ? 'bg-[#f3f6fa] text-[#050810]'
                        : 'text-[#cbd6e4] hover:bg-white/[0.07] hover:text-white'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: active ? '#050810' : lm.accentColor }}
                    />
                    <span className="whitespace-nowrap">{lm.name}</span>
                  </button>
                )
              })}
        </div>

        {/* Right Sector-Specific Controls & Simulation Deck */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5">
          {/* Nebula Wavelength Quick Switcher */}
          {sector === 'nebula' && (
            <div className="hud-pill flex items-center gap-1 rounded-xl p-1">
              {(['visible', 'infrared', 'xray'] as NebulaBand[]).map((b) => (
                <button
                  key={b}
                  id={`dock-band-${b}`}
                  type="button"
                  onClick={() => onChangeNebulaBand(b)}
                  className={`rounded-lg px-2.5 py-1.5 font-mono-tech text-[10.5px] uppercase tracking-wider transition-all cursor-pointer ${
                    nebulaBand === b
                      ? 'bg-[#e5a94c] text-[#050810] font-semibold'
                      : 'text-[#b8c4d4] hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  {NEBULA_BAND_INFO[b].label}
                </button>
              ))}
            </div>
          )}

          {/* Black Hole Astrophysics Presets */}
          {sector === 'black-hole' && (
            <div className="hud-pill flex items-center gap-1 rounded-xl p-1">
              {BH_PRESETS.map((preset) => {
                const isMatch = Math.abs(blackHoleParams.massMillionSuns - preset.params.massMillionSuns) < 15
                return (
                  <button
                    key={preset.id}
                    id={`dock-bh-${preset.id}`}
                    type="button"
                    onClick={() => onChangeBlackHoleParams(preset.params)}
                    className={`rounded-lg px-2.5 py-1.5 font-mono-tech text-[10.5px] uppercase tracking-wider transition-all cursor-pointer ${
                      isMatch
                        ? 'bg-[#e5a94c] text-[#050810] font-semibold'
                        : 'text-[#b8c4d4] hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                )
              })}
            </div>
          )}

          {/* Playback & Viewport Instrumentation Controls */}
          <div className="hud-panel flex items-center gap-1 rounded-xl p-1">
            <button
              id="btn-play-pause"
              type="button"
              onClick={onTogglePause}
              title={isPaused ? 'Resume Simulation (Space)' : 'Pause Simulation (Space)'}
              aria-label={isPaused ? 'Resume Simulation' : 'Pause Simulation'}
              className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#e2e9f3] transition-colors hover:bg-white/[0.08] cursor-pointer"
            >
              {isPaused ? <Play className="h-3.5 w-3.5 text-[#e5a94c]" /> : <Pause className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{isPaused ? 'Play' : 'Pause'}</span>
            </button>

            {sector === 'solar-system' && (
              <>
                <button
                  id="btn-time-scale"
                  type="button"
                  onClick={onCycleTimeScale}
                  title="Cycle Orbital Speed"
                  className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 font-mono-tech text-[11px] text-[#e5a94c] transition-colors hover:bg-white/[0.08] cursor-pointer"
                >
                  <FastForward className="h-3.5 w-3.5" />
                  <span>{timeScale}×</span>
                </button>

                <button
                  id="btn-toggle-orbits"
                  type="button"
                  onClick={onToggleOrbits}
                  title={showOrbits ? 'Hide Orbital Paths' : 'Show Orbital Paths'}
                  aria-label="Toggle Orbital Paths"
                  className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    showOrbits ? 'bg-white/10 text-[#6ec5e9]' : 'text-[#7c8da3] hover:text-white'
                  }`}
                >
                  <CircleDot className="h-3.5 w-3.5" />
                </button>
              </>
            )}

            <button
              id="btn-toggle-labels"
              type="button"
              onClick={onToggleLabels}
              title={showLabels ? 'Hide 3D Labels' : 'Show 3D Labels'}
              aria-label="Toggle 3D Labels"
              className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                showLabels ? 'bg-white/10 text-[#6ec5e9]' : 'text-[#7c8da3] hover:text-white'
              }`}
            >
              <Tag className="h-3.5 w-3.5" />
            </button>

            <button
              id="btn-reset-view"
              type="button"
              onClick={onResetView}
              title="Reset Camera to Overview (Esc)"
              aria-label="Reset Camera"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#cbd6e4] transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Permanent Refined Creator Signature */}
      <div className="pointer-events-auto flex items-center justify-center">
        <p className="font-mono-tech text-[9.5px] uppercase tracking-[0.24em] text-[#9ba7b8]/80">
          CREATED BY SARDAR MOBEEN • MOBEEN DIGITAL SOLUTIONS
        </p>
      </div>
    </div>
  )
}
