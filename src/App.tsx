import { useCallback, useEffect, useMemo, useState } from 'react'
import { SpaceCanvas } from './components/canvas/SpaceCanvas'
import { AboutModal } from './components/ui/AboutModal'
import { BottomDock } from './components/ui/BottomDock'
import { InspectorPanel } from './components/ui/InspectorPanel'
import { LoadingScreen } from './components/ui/LoadingScreen'
import { TopNav } from './components/ui/TopNav'
import { BLACK_HOLE_LANDMARKS, GALAXY_LANDMARKS, NEBULA_LANDMARKS } from './data/deepSpace'
import { SOLAR_SYSTEM_BODIES } from './data/solarSystem'
import { cosmicAudio } from './engine/audio'
import { buildOrbitverseTextures, type OrbitverseTextureAtlas } from './engine/proceduralTextures'
import type { BlackHoleParams, NebulaBand, SectorId } from './types/space'

const TIME_SCALES = [0.25, 1, 3, 8] as const

const SECTOR_CONTEXT_BADGE: Record<SectorId, { code: string; title: string; subtitle: string }> = {
  'solar-system': {
    code: 'SECTOR 01 · HELIOSPHERE',
    title: 'Solar System',
    subtitle: 'Click any planet or the Sun to lock orbit & inspect telemetry',
  },
  galaxy: {
    code: 'SECTOR 02 · LOCAL GROUP',
    title: 'Milky Way Galaxy',
    subtitle: '100,000 ly barred spiral · Select a galactic landmark to explore',
  },
  nebula: {
    code: 'SECTOR 03 · CARINA COMPLEX',
    title: 'Nebula Star Nursery',
    subtitle: 'Switch between Visible, Infrared & X-Ray spectral bands below',
  },
  'black-hole': {
    code: 'SECTOR 04 · RELATIVISTIC CORE',
    title: 'Kerr Black Hole',
    subtitle: 'Select an anatomy marker to adjust live Mass, Spin & Accretion',
  },
}

export default function App() {
  const [atlas, setAtlas] = useState<OrbitverseTextureAtlas | null>(null)
  const [loadProgress, setLoadProgress] = useState(0)
  const [loadStage, setLoadStage] = useState('Initializing WebGL Pipeline...')
  const [showLoader, setShowLoader] = useState(true)

  const [sector, setSector] = useState<SectorId>('solar-system')
  const [warpKey, setWarpKey] = useState(0)

  const [selectedBodyId, setSelectedBodyId] = useState<string | null>(null)
  const [selectedLandmarkId, setSelectedLandmarkId] = useState<string | null>(null)

  const [isPaused, setIsPaused] = useState(false)
  const [timeScaleIdx, setTimeScaleIdx] = useState(1) // 1x default
  const [showOrbits, setShowOrbits] = useState(true)
  const [showLabels, setShowLabels] = useState(true)
  const [resetTrigger, setResetTrigger] = useState(0)

  const [nebulaBand, setNebulaBand] = useState<NebulaBand>('visible')
  const [blackHoleParams, setBlackHoleParams] = useState<BlackHoleParams>({
    massMillionSuns: 100,
    spin: 0.94,
    accretionRate: 1.15,
  })

  const [isTourActive, setIsTourActive] = useState(false)
  const [isAudioOn, setIsAudioOn] = useState(false)
  const [isHudHidden, setIsHudHidden] = useState(false)
  const [isAboutOpen, setIsAboutOpen] = useState(false)

  // Synthesize procedural textures asynchronously with real progress telemetry
  useEffect(() => {
    let mounted = true
    void buildOrbitverseTextures((pct, stage) => {
      if (!mounted) return
      setLoadProgress(pct)
      setLoadStage(stage)
    }).then((built) => {
      if (!mounted) return
      setAtlas(built)
      window.setTimeout(() => {
        if (mounted) setShowLoader(false)
      }, 360)
    })

    return () => {
      mounted = false
      cosmicAudio.stop()
    }
  }, [])

  const activeLandmarks = useMemo(() => {
    if (sector === 'galaxy') return GALAXY_LANDMARKS
    if (sector === 'nebula') return NEBULA_LANDMARKS
    if (sector === 'black-hole') return BLACK_HOLE_LANDMARKS
    return []
  }, [sector])

  const selectedBody = useMemo(
    () => (sector === 'solar-system' && selectedBodyId ? SOLAR_SYSTEM_BODIES.find((b) => b.id === selectedBodyId) ?? null : null),
    [sector, selectedBodyId]
  )

  const selectedLandmark = useMemo(
    () => (sector !== 'solar-system' && selectedLandmarkId ? activeLandmarks.find((l) => l.id === selectedLandmarkId) ?? null : null),
    [sector, selectedLandmarkId, activeLandmarks]
  )

  const handleChangeSector = useCallback((nextSector: SectorId) => {
    if (nextSector === sector) return
    setIsTourActive(false)
    setWarpKey((k) => k + 1)
    setSector(nextSector)
    setSelectedBodyId(null)
    // Open the primary landmark automatically in Black Hole mode so live GR sliders are immediately accessible, or keep panoramic overview in others
    setSelectedLandmarkId(nextSector === 'black-hole' ? 'event-horizon' : null)
    setResetTrigger((n) => n + 1)
  }, [sector])

  const handleSelectBody = useCallback((id: string) => {
    setIsTourActive(false)
    setSelectedBodyId(id)
  }, [])

  const handleSelectLandmark = useCallback((id: string) => {
    setIsTourActive(false)
    setSelectedLandmarkId(id)
  }, [])

  const handleResetView = useCallback(() => {
    setIsTourActive(false)
    setSelectedBodyId(null)
    setSelectedLandmarkId(null)
    setResetTrigger((n) => n + 1)
  }, [])

  const stepSelection = useCallback(
    (dir: 1 | -1) => {
      if (sector === 'solar-system') {
        const idx = SOLAR_SYSTEM_BODIES.findIndex((b) => b.id === selectedBodyId)
        const nextIdx =
          idx === -1
            ? dir === 1
              ? 0
              : SOLAR_SYSTEM_BODIES.length - 1
            : (idx + dir + SOLAR_SYSTEM_BODIES.length) % SOLAR_SYSTEM_BODIES.length
        setSelectedBodyId(SOLAR_SYSTEM_BODIES[nextIdx].id)
      } else if (activeLandmarks.length > 0) {
        const idx = activeLandmarks.findIndex((l) => l.id === selectedLandmarkId)
        const nextIdx =
          idx === -1
            ? dir === 1
              ? 0
              : activeLandmarks.length - 1
            : (idx + dir + activeLandmarks.length) % activeLandmarks.length
        setSelectedLandmarkId(activeLandmarks[nextIdx].id)
      }
    },
    [sector, selectedBodyId, selectedLandmarkId, activeLandmarks]
  )

  const handleToggleTour = useCallback(() => {
    setIsTourActive((prev) => {
      const next = !prev
      if (next) {
        if (sector === 'solar-system' && !selectedBodyId) {
          setSelectedBodyId(SOLAR_SYSTEM_BODIES[0].id)
        } else if (sector !== 'solar-system' && !selectedLandmarkId && activeLandmarks.length > 0) {
          setSelectedLandmarkId(activeLandmarks[0].id)
        }
      }
      return next
    })
  }, [sector, selectedBodyId, selectedLandmarkId, activeLandmarks])

  // Guided Tour auto-pilot stepping smoothly through bodies or landmarks
  useEffect(() => {
    if (!isTourActive) return
    const timer = window.setInterval(() => {
      stepSelection(1)
    }, 6800)

    return () => window.clearInterval(timer)
  }, [isTourActive, stepSelection])

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'Escape') {
        if (isAboutOpen) {
          setIsAboutOpen(false)
        } else {
          handleResetView()
        }
      } else if (e.key === ' ') {
        e.preventDefault()
        setIsPaused((p) => !p)
      } else if (e.key === 'h' || e.key === 'H') {
        setIsHudHidden((h) => !h)
      } else if (e.key === '1') {
        handleChangeSector('solar-system')
      } else if (e.key === '2') {
        handleChangeSector('galaxy')
      } else if (e.key === '3') {
        handleChangeSector('nebula')
      } else if (e.key === '4') {
        handleChangeSector('black-hole')
      } else if (e.key === 'ArrowRight') {
        setIsTourActive(false)
        stepSelection(1)
      } else if (e.key === 'ArrowLeft') {
        setIsTourActive(false)
        stepSelection(-1)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleChangeSector, handleResetView, isAboutOpen, stepSelection])

  const handleToggleAudio = () => {
    const playing = cosmicAudio.toggle()
    setIsAudioOn(playing)
  }

  const sectorInfo = SECTOR_CONTEXT_BADGE[sector]

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#03050a] select-none">
      {/* Real-Time Interactive 3D Universe Viewport */}
      {atlas && (
        <SpaceCanvas
          sector={sector}
          atlas={atlas}
          selectedBodyId={selectedBodyId}
          onSelectBody={handleSelectBody}
          selectedLandmarkId={selectedLandmarkId}
          onSelectLandmark={handleSelectLandmark}
          isPaused={isPaused}
          timeScale={TIME_SCALES[timeScaleIdx]}
          showOrbits={showOrbits}
          showLabels={showLabels}
          nebulaBand={nebulaBand}
          blackHoleParams={blackHoleParams}
          resetTrigger={resetTrigger}
        />
      )}

      {/* Subtle Cinematic Warp Transition Flash when Switching Sectors */}
      {warpKey > 0 && (
        <div
          key={warpKey}
          className="sector-warp-veil pointer-events-none fixed inset-0 z-40"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(180, 222, 255, 0.22) 0%, rgba(3, 5, 10, 0.92) 72%)',
          }}
        />
      )}

      {/* Top Observatory Navigation */}
      <TopNav
        sector={sector}
        onChangeSector={handleChangeSector}
        isTourActive={isTourActive}
        onToggleTour={handleToggleTour}
        isAudioOn={isAudioOn}
        onToggleAudio={handleToggleAudio}
        isHudHidden={isHudHidden}
        onToggleHud={() => setIsHudHidden((v) => !v)}
        onOpenAbout={() => setIsAboutOpen(true)}
      />

      {/* Left Floating Sector Context Indicator (hidden when HUD is hidden or on narrow mobile when inspector is open) */}
      {!isHudHidden && (
        <div
          className={`pointer-events-none fixed left-4 top-24 z-10 hidden max-w-xs transition-opacity duration-300 md:block ${
            selectedBody || selectedLandmark ? 'opacity-75' : 'opacity-100'
          }`}
        >
          <p className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#e5a94c]">
            {sectorInfo.code}
          </p>
          <p className="mt-1 font-display text-lg font-medium tracking-wide text-[#f3f6fa]">
            {sectorInfo.title}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-[#9ba7b8]">{sectorInfo.subtitle}</p>
        </div>
      )}

      {/* Right Astrophysical Telemetry & Physics Inspector */}
      <InspectorPanel
        sector={sector}
        selectedBody={selectedBody}
        selectedLandmark={selectedLandmark}
        onClose={handleResetView}
        onStepPrev={() => {
          setIsTourActive(false)
          stepSelection(-1)
        }}
        onStepNext={() => {
          setIsTourActive(false)
          stepSelection(1)
        }}
        nebulaBand={nebulaBand}
        onChangeNebulaBand={setNebulaBand}
        blackHoleParams={blackHoleParams}
        onChangeBlackHoleParams={setBlackHoleParams}
        isHudHidden={isHudHidden}
      />

      {/* Bottom Celestial Rail, Simulation Controls & Creator Branding */}
      <BottomDock
        sector={sector}
        selectedBodyId={selectedBodyId}
        onSelectBody={handleSelectBody}
        selectedLandmarkId={selectedLandmarkId}
        onSelectLandmark={handleSelectLandmark}
        isPaused={isPaused}
        onTogglePause={() => setIsPaused((p) => !p)}
        timeScale={TIME_SCALES[timeScaleIdx]}
        onCycleTimeScale={() => setTimeScaleIdx((i) => (i + 1) % TIME_SCALES.length)}
        showOrbits={showOrbits}
        onToggleOrbits={() => setShowOrbits((v) => !v)}
        showLabels={showLabels}
        onToggleLabels={() => setShowLabels((v) => !v)}
        onResetView={handleResetView}
        nebulaBand={nebulaBand}
        onChangeNebulaBand={setNebulaBand}
        blackHoleParams={blackHoleParams}
        onChangeBlackHoleParams={setBlackHoleParams}
        isHudHidden={isHudHidden}
      />

      {/* Mission Guide & Creator Dossier Modal */}
      <AboutModal open={isAboutOpen} onClose={() => setIsAboutOpen(false)} />

      {/* Professional Boot & Procedural Synthesis Loader */}
      <LoadingScreen progress={loadProgress} stage={loadStage} visible={showLoader} />
    </main>
  )
}
