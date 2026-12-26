import { Component, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import type { OrbitverseTextureAtlas } from '../../engine/proceduralTextures'
import type { BlackHoleParams, NebulaBand, SectorId } from '../../types/space'
import { BlackHoleScene } from './BlackHoleScene'
import { GalaxyScene } from './GalaxyScene'
import { NebulaScene } from './NebulaScene'
import { SolarSystemScene } from './SolarSystemScene'
import { StarfieldBackground } from './StarfieldBackground'

interface SpaceCanvasProps {
  sector: SectorId
  atlas: OrbitverseTextureAtlas
  selectedBodyId: string | null
  onSelectBody: (id: string) => void
  selectedLandmarkId: string | null
  onSelectLandmark: (id: string) => void
  isPaused: boolean
  timeScale: number
  showOrbits: boolean
  showLabels: boolean
  nebulaBand: NebulaBand
  blackHoleParams: BlackHoleParams
  resetTrigger: number
}

interface ErrorBoundaryState {
  hasError: boolean
}

class WebGLErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#03050a] p-6 text-center">
          <div className="hud-panel max-w-md rounded-2xl p-6">
            <h2 className="font-display text-lg font-semibold text-[#f3f6fa]">WebGL Viewport Unavailable</h2>
            <p className="mt-2 text-sm text-[#9ba7b8]">
              Hardware-accelerated 3D rendering could not initialize in this browser context. Please enable WebGL or reload the page.
            </p>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

export function SpaceCanvas({
  sector,
  atlas,
  selectedBodyId,
  onSelectBody,
  selectedLandmarkId,
  onSelectLandmark,
  isPaused,
  timeScale,
  showOrbits,
  showLabels,
  nebulaBand,
  blackHoleParams,
  resetTrigger,
}: SpaceCanvasProps) {
  return (
    <WebGLErrorBoundary>
      <div className="fixed inset-0 z-0 h-full w-full bg-[#03050a]" id="orbitverse-viewport">
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 34, 68], fov: 46, near: 0.1, far: 900 }}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
          }}
        >
          <color attach="background" args={['#03050a']} />

          <StarfieldBackground glowSprite={atlas.glowSprite} />

          {sector === 'solar-system' && (
            <SolarSystemScene
              atlas={atlas}
              selectedBodyId={selectedBodyId}
              onSelectBody={onSelectBody}
              isPaused={isPaused}
              timeScale={timeScale}
              showOrbits={showOrbits}
              showLabels={showLabels}
              resetTrigger={resetTrigger}
            />
          )}

          {sector === 'galaxy' && (
            <GalaxyScene
              glowSprite={atlas.glowSprite}
              selectedLandmarkId={selectedLandmarkId}
              onSelectLandmark={onSelectLandmark}
              isPaused={isPaused}
              showLabels={showLabels}
              resetTrigger={resetTrigger}
            />
          )}

          {sector === 'nebula' && (
            <NebulaScene
              glowSprite={atlas.glowSprite}
              band={nebulaBand}
              selectedLandmarkId={selectedLandmarkId}
              onSelectLandmark={onSelectLandmark}
              isPaused={isPaused}
              showLabels={showLabels}
              resetTrigger={resetTrigger}
            />
          )}

          {sector === 'black-hole' && (
            <BlackHoleScene
              glowSprite={atlas.glowSprite}
              params={blackHoleParams}
              selectedLandmarkId={selectedLandmarkId}
              onSelectLandmark={onSelectLandmark}
              isPaused={isPaused}
              showLabels={showLabels}
              resetTrigger={resetTrigger}
            />
          )}
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  )
}
