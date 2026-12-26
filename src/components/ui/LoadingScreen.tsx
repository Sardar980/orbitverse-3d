interface LoadingScreenProps {
  progress: number
  stage: string
  visible: boolean
}

export function LoadingScreen({ progress, stage, visible }: LoadingScreenProps) {
  return (
    <div
      id="loading-screen"
      aria-hidden={!visible}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#03050a] px-6 transition-all duration-700 ${
        visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      {/* Subtle radial atmospheric depth behind emblem */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(229, 169, 76, 0.09) 0%, rgba(110, 197, 233, 0.04) 28%, rgba(3, 5, 10, 0) 64%)',
        }}
      />

      <div className="relative flex w-full max-w-md flex-col items-center text-center">
        {/* Precision Orbital Emblem */}
        <div className="relative mb-8 flex h-24 w-24 items-center justify-center">
          <svg viewBox="0 0 96 96" className="h-24 w-24" fill="none">
            <circle cx="48" cy="48" r="44" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
            <ellipse
              cx="48"
              cy="48"
              rx="40"
              ry="14"
              transform="rotate(-24 48 48)"
              stroke="#6EC5E9"
              strokeWidth="1.5"
              strokeOpacity="0.85"
            />
            <ellipse
              cx="48"
              cy="48"
              rx="32"
              ry="11"
              transform="rotate(28 48 48)"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="1"
            />
            <circle cx="48" cy="48" r="11" fill="#E5A94C" />
            <circle cx="81" cy="34" r="3.2" fill="#F3F6FA" />
          </svg>
        </div>

        <p className="font-mono-tech text-[11px] uppercase tracking-[0.34em] text-[#9ba7b8]">
          Interactive Astrophysics Observatory
        </p>

        <div className="mt-2 font-display text-3xl font-semibold tracking-[0.14em] text-[#f3f6fa] sm:text-4xl">
          ORBITVERSE 3D
        </div>
        <p className="mt-1.5 text-sm tracking-[0.08em] text-[#9ba7b8]">Explore the Universe</p>

        {/* Real Procedural Texture Synthesis Progress */}
        <div className="mt-10 w-full">
          <div className="flex items-center justify-between font-mono-tech text-[11px] text-[#9ba7b8]">
            <span className="truncate pr-3 text-left">{stage}</span>
            <span className="tabular-nums text-[#f3f6fa]">{progress}%</span>
          </div>
          <div className="mt-2.5 h-[3px] w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#e5a94c] transition-all duration-200 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Creator Branding */}
      <footer className="absolute bottom-8 px-4 text-center">
        <p className="font-mono-tech text-[10px] uppercase tracking-[0.26em] text-[#9ba7b8]/85">
          CREATED BY SARDAR MOBEEN • MOBEEN DIGITAL SOLUTIONS
        </p>
      </footer>
    </div>
  )
}
