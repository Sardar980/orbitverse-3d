import {
  Compass,
  Disc3,
  Eye,
  EyeOff,
  Info,
  Orbit,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react'
import type { SectorId } from '../../types/space'

interface TopNavProps {
  sector: SectorId
  onChangeSector: (sector: SectorId) => void
  isTourActive: boolean
  onToggleTour: () => void
  isAudioOn: boolean
  onToggleAudio: () => void
  isHudHidden: boolean
  onToggleHud: () => void
  onOpenAbout: () => void
}

const SECTORS: { id: SectorId; label: string; shortLabel: string; icon: typeof Sun }[] = [
  { id: 'solar-system', label: 'Solar System', shortLabel: 'Solar', icon: Sun },
  { id: 'galaxy', label: 'Milky Way', shortLabel: 'Galaxy', icon: Orbit },
  { id: 'nebula', label: 'Nebula Nursery', shortLabel: 'Nebula', icon: Sparkles },
  { id: 'black-hole', label: 'Black Hole', shortLabel: 'Singularity', icon: Disc3 },
]

export function TopNav({
  sector,
  onChangeSector,
  isTourActive,
  onToggleTour,
  isAudioOn,
  onToggleAudio,
  isHudHidden,
  onToggleHud,
  onOpenAbout,
}: TopNavProps) {
  if (isHudHidden) {
    return (
      <div className="pointer-events-none fixed right-4 top-4 z-30">
        <button
          id="btn-exit-photo-mode"
          type="button"
          onClick={onToggleHud}
          className="hud-pill pointer-events-auto flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium text-[#f3f6fa] transition-colors hover:bg-white/10 cursor-pointer"
        >
          <Eye className="h-3.5 w-3.5 text-[#e5a94c]" />
          <span>Show Interface</span>
        </button>
      </div>
    )
  }

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-col gap-2.5 p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
      {/* Left Brand Signature */}
      <div className="flex items-center justify-between gap-3">
        <div className="hud-pill pointer-events-auto flex items-center gap-3 rounded-xl px-3.5 py-2">
          <svg viewBox="0 0 36 36" className="h-7 w-7 shrink-0" fill="none" aria-hidden="true">
            <circle cx="18" cy="18" r="5.5" fill="#E5A94C" />
            <ellipse
              cx="18"
              cy="18"
              rx="15"
              ry="5.2"
              transform="rotate(-24 18 18)"
              stroke="#6EC5E9"
              strokeWidth="1.4"
              strokeOpacity="0.9"
            />
            <circle cx="29" cy="13.5" r="2" fill="#F3F6FA" />
          </svg>
          <div className="leading-tight">
            <h1 className="font-display text-sm font-semibold tracking-[0.14em] text-[#f3f6fa] sm:text-[15px]">
              ORBITVERSE 3D
            </h1>
            <p className="font-mono-tech text-[9.5px] uppercase tracking-[0.18em] text-[#9ba7b8]">
              Explore the Universe
            </p>
          </div>
        </div>

        {/* Mobile Quick Utility Actions */}
        <div className="pointer-events-auto flex items-center gap-1.5 lg:hidden">
          <button
            id="btn-tour-mobile"
            type="button"
            onClick={onToggleTour}
            title="Guided Cosmic Tour"
            aria-label="Toggle Guided Tour"
            className={`hud-pill flex h-9 w-9 items-center justify-center rounded-lg transition-colors cursor-pointer ${
              isTourActive ? 'text-[#e5a94c] bg-[#e5a94c]/15' : 'text-[#cbd6e4] hover:text-white'
            }`}
          >
            <Compass className="h-4 w-4" />
          </button>
          <button
            id="btn-audio-mobile"
            type="button"
            onClick={onToggleAudio}
            title="Ambient Space Audio"
            aria-label="Toggle Ambient Space Audio"
            className={`hud-pill flex h-9 w-9 items-center justify-center rounded-lg transition-colors cursor-pointer ${
              isAudioOn ? 'text-[#6ec5e9] bg-[#6ec5e9]/15' : 'text-[#cbd6e4] hover:text-white'
            }`}
          >
            {isAudioOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            id="btn-about-mobile"
            type="button"
            onClick={onOpenAbout}
            title="Observatory Guide & Credits"
            aria-label="Open Observatory Guide"
            className="hud-pill flex h-9 w-9 items-center justify-center rounded-lg text-[#cbd6e4] transition-colors hover:text-white cursor-pointer"
          >
            <Info className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Center Sector Navigation */}
      <nav
        aria-label="Universe Sectors"
        className="hud-pill pointer-events-auto flex items-center justify-between gap-1 rounded-xl p-1 sm:justify-center"
      >
        {SECTORS.map((item) => {
          const Icon = item.icon
          const active = sector === item.id
          return (
            <button
              key={item.id}
              id={`nav-sector-${item.id}`}
              type="button"
              onClick={() => onChangeSector(item.id)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-all sm:flex-initial sm:px-3.5 cursor-pointer ${
                active
                  ? 'bg-[#f3f6fa] text-[#050810] shadow-sm'
                  : 'text-[#aeb9c8] hover:bg-white/[0.06] hover:text-[#f3f6fa]'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#050810]' : 'text-[#8ea0b5]'}`} />
              <span className="hidden sm:inline">{item.label}</span>
              <span className="sm:hidden">{item.shortLabel}</span>
            </button>
          )
        })}
      </nav>

      {/* Right Desktop Utility Controls */}
      <div className="pointer-events-auto hidden items-center gap-2 lg:flex">
        <button
          id="btn-tour-desktop"
          type="button"
          onClick={onToggleTour}
          className={`hud-pill flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
            isTourActive
              ? 'bg-[#e5a94c]/20 text-[#f3f6fa] border-[#e5a94c]/45'
              : 'text-[#cbd6e4] hover:bg-white/[0.06] hover:text-white'
          }`}
        >
          <Compass className={`h-3.5 w-3.5 ${isTourActive ? 'text-[#e5a94c] animate-spin' : ''}`} style={{ animationDuration: '6s' }} />
          <span>{isTourActive ? 'Tour Active' : 'Guided Tour'}</span>
        </button>

        <button
          id="btn-audio-desktop"
          type="button"
          onClick={onToggleAudio}
          title={isAudioOn ? 'Mute Space Audio' : 'Enable Ambient Space Audio'}
          aria-label="Toggle Ambient Space Audio"
          className={`hud-pill flex h-9 w-9 items-center justify-center rounded-xl transition-colors cursor-pointer ${
            isAudioOn ? 'text-[#6ec5e9] bg-[#6ec5e9]/15' : 'text-[#cbd6e4] hover:bg-white/[0.06] hover:text-white'
          }`}
        >
          {isAudioOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>

        <button
          id="btn-photo-mode"
          type="button"
          onClick={onToggleHud}
          title="Hide HUD (Photo Mode · H)"
          aria-label="Hide HUD"
          className="hud-pill flex h-9 w-9 items-center justify-center rounded-xl text-[#cbd6e4] transition-colors hover:bg-white/[0.06] hover:text-white cursor-pointer"
        >
          <EyeOff className="h-4 w-4" />
        </button>

        <button
          id="btn-about-desktop"
          type="button"
          onClick={onOpenAbout}
          title="Mission Guide & Credits"
          aria-label="Open Mission Guide"
          className="hud-pill flex h-9 w-9 items-center justify-center rounded-xl text-[#cbd6e4] transition-colors hover:bg-white/[0.06] hover:text-white cursor-pointer"
        >
          <Info className="h-4 w-4" />
        </button>
      </div>
    </header>
  )
}
