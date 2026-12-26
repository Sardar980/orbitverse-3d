import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { GALAXY_LANDMARKS } from '../../data/deepSpace'
import type { DeepSpaceLandmark } from '../../types/space'

interface GalaxySceneProps {
  glowSprite: THREE.CanvasTexture
  selectedLandmarkId: string | null
  onSelectLandmark: (id: string) => void
  isPaused: boolean
  showLabels: boolean
  resetTrigger: number
}

function createRng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0
    return s / 4294967296
  }
}

export function GalaxyScene({
  glowSprite,
  selectedLandmarkId,
  onSelectLandmark,
  isPaused,
  showLabels,
  resetTrigger,
}: GalaxySceneProps) {
  const galaxyGroupRef = useRef<THREE.Group>(null)
  const controlsRef = useRef<OrbitControlsImpl>(null)
  const { camera } = useThree()

  const targetVecRef = useRef(new THREE.Vector3(0, 0, 0))
  const camPosRef = useRef(new THREE.Vector3(0, 26, 46))
  const transitioningRef = useRef(true)

  // Generate 46,000-star barred spiral Milky Way + Omega Centauri halo cluster
  const { galaxyGeometry, clusterGeometry } = useMemo(() => {
    const rng = createRng(90817)
    const count = 46000
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)

    const coreColor = new THREE.Color('#FFE4B3')
    const barColor = new THREE.Color('#F2B263')
    const armInnerColor = new THREE.Color('#D4E6FF')
    const armOuterColor = new THREE.Color('#5DA4E8')
    const knotColor = new THREE.Color('#7AD7F0')

    const arms = 4
    const maxRadius = 36

    for (let i = 0; i < count; i++) {
      let x = 0
      let y = 0
      let z = 0
      const c = new THREE.Color()

      if (i < 7500) {
        // Luminous Galactic Bar & Central Bulge
        const t = (rng() - 0.5) * 2
        const barLen = 8.5
        const spread = Math.pow(rng(), 1.8) * 3.1
        const angle = 0.45 // ~26 deg galactic bar tilt
        const bx = t * barLen + (rng() - 0.5) * spread
        const bz = (rng() - 0.5) * (2.6 + (1 - Math.abs(t)) * 2.2)
        x = bx * Math.cos(angle) - bz * Math.sin(angle)
        z = bx * Math.sin(angle) + bz * Math.cos(angle)
        y = (rng() - 0.5) * 3.4 * Math.exp(-(x * x + z * z) / 28)

        const distCore = Math.sqrt(x * x + z * z) / 9
        c.copy(coreColor).lerp(barColor, Math.min(1, distCore))
      } else {
        // 4 Logarithmic Spiral Arms + Inter-arm disk stars
        const armIndex = i % arms
        const isPrimary = armIndex % 2 === 0
        const rNorm = Math.pow(rng(), 0.78)
        const r = 2.6 + rNorm * (maxRadius - 2.6)
        const spin = r * 0.22
        const armAngle = (armIndex / arms) * Math.PI * 2
        const scatterScale = (isPrimary ? 1.05 : 1.55) * (0.45 + rNorm * 1.9)

        // Box-Muller-like centralized scatter
        const rx = (rng() + rng() - 1) * scatterScale
        const rz = (rng() + rng() - 1) * scatterScale
        const ry = (rng() + rng() - 1) * (1.25 * Math.exp(-rNorm * 1.4) + 0.35)

        x = Math.cos(armAngle + spin) * r + rx
        z = Math.sin(armAngle + spin) * r + rz
        y = ry

        c.copy(barColor).lerp(armInnerColor, Math.min(1, rNorm * 1.35))
        if (rNorm > 0.35) {
          c.lerp(armOuterColor, (rNorm - 0.35) / 0.65)
        }
        // Bright young OB star-forming knots along spiral edges
        if (rng() > 0.93 && rNorm > 0.25 && rNorm < 0.85) {
          c.copy(knotColor)
        }
      }

      const lum = 0.52 + rng() * 0.48
      positions[i * 3] = x
      positions[i * 3 + 1] = y
      positions[i * 3 + 2] = z
      colors[i * 3] = c.r * lum
      colors[i * 3 + 1] = c.g * lum
      colors[i * 3 + 2] = c.b * lum
    }

    const gGeo = new THREE.BufferGeometry()
    gGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    gGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3))

    // Omega Centauri Globular Cluster in the halo
    const clusterCount = 1600
    const cPos = new Float32Array(clusterCount * 3)
    const cCol = new Float32Array(clusterCount * 3)
    const ocCenter = new THREE.Vector3(-21.0, 9.2, -9.5)

    for (let i = 0; i < clusterCount; i++) {
      const rr = Math.pow(rng(), 2.2) * 3.1
      const theta = rng() * Math.PI * 2
      const phi = Math.acos(2 * rng() - 1)
      cPos[i * 3] = ocCenter.x + rr * Math.sin(phi) * Math.cos(theta)
      cPos[i * 3 + 1] = ocCenter.y + rr * Math.cos(phi)
      cPos[i * 3 + 2] = ocCenter.z + rr * Math.sin(phi) * Math.sin(theta)

      const warm = rng()
      cCol[i * 3] = 0.95
      cCol[i * 3 + 1] = 0.88 + warm * 0.1
      cCol[i * 3 + 2] = 0.72 + warm * 0.25
    }

    const clGeo = new THREE.BufferGeometry()
    clGeo.setAttribute('position', new THREE.BufferAttribute(cPos, 3))
    clGeo.setAttribute('color', new THREE.BufferAttribute(cCol, 3))

    return { galaxyGeometry: gGeo, clusterGeometry: clGeo }
  }, [])

  useEffect(() => {
    return () => {
      galaxyGeometry.dispose()
      clusterGeometry.dispose()
    }
  }, [galaxyGeometry, clusterGeometry])

  useEffect(() => {
    const ctrl = controlsRef.current
    if (!ctrl) return
    const onStart = () => {
      transitioningRef.current = false
    }
    ctrl.addEventListener('start', onStart)
    return () => ctrl.removeEventListener('start', onStart)
  }, [])

  useEffect(() => {
    transitioningRef.current = true
    const lm = GALAXY_LANDMARKS.find((l) => l.id === selectedLandmarkId)
    if (!lm) {
      targetVecRef.current.set(0, 0, 0)
      camPosRef.current.set(0, 26, 46)
    } else {
      const worldPos = new THREE.Vector3(...lm.position)
      if (galaxyGroupRef.current) {
        worldPos.applyAxisAngle(new THREE.Vector3(0, 1, 0), galaxyGroupRef.current.rotation.y)
      }
      targetVecRef.current.copy(worldPos)
      camPosRef.current.copy(worldPos).add(new THREE.Vector3(...lm.cameraOffset))
    }
  }, [selectedLandmarkId, resetTrigger])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    if (galaxyGroupRef.current && !isPaused && !selectedLandmarkId) {
      galaxyGroupRef.current.rotation.y += dt * 0.025
    }
    if (controlsRef.current) {
      const alpha = 1 - Math.exp(-3.2 * dt)
      if (transitioningRef.current) {
        controlsRef.current.target.lerp(targetVecRef.current, alpha)
        camera.position.lerp(camPosRef.current, alpha)
        if (camera.position.distanceTo(camPosRef.current) < 0.25) {
          transitioningRef.current = false
        }
      }
      controlsRef.current.update()
    }
  })

  return (
    <group>
      <group ref={galaxyGroupRef}>
        {/* Main Milky Way Stellar Disk */}
        <points geometry={galaxyGeometry} frustumCulled={false}>
          <pointsMaterial
            map={glowSprite}
            size={0.58}
            sizeAttenuation
            vertexColors
            transparent
            opacity={0.92}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>

        {/* Omega Centauri Halo Cluster */}
        <points geometry={clusterGeometry} frustumCulled={false}>
          <pointsMaterial
            map={glowSprite}
            size={0.52}
            sizeAttenuation
            vertexColors
            transparent
            opacity={0.95}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>

        {/* Galactic Core Luminosity Sprites */}
        <sprite scale={[18, 12, 1]}>
          <spriteMaterial
            map={glowSprite}
            color="#FFCC7A"
            transparent
            opacity={0.52}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
        <sprite scale={[38, 18, 1]}>
          <spriteMaterial
            map={glowSprite}
            color="#D98B45"
            transparent
            opacity={0.18}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>

        {/* Clickable Galactic Landmarks */}
        {GALAXY_LANDMARKS.map((lm: DeepSpaceLandmark) => {
          const active = selectedLandmarkId === lm.id
          return (
            <group key={lm.id} position={lm.position}>
              <mesh
                onClick={(e) => {
                  e.stopPropagation()
                  onSelectLandmark(lm.id)
                }}
              >
                <sphereGeometry args={[active ? 0.55 : 0.36, 20, 20]} />
                <meshBasicMaterial color={lm.accentColor} />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
                <ringGeometry args={[0.85, 1.05, 40]} />
                <meshBasicMaterial
                  color={lm.accentColor}
                  transparent
                  opacity={active ? 0.88 : 0.42}
                  side={THREE.DoubleSide}
                />
              </mesh>
              {showLabels && (
                <Html position={[0, 1.5, 0]} center zIndexRange={[5, 0]}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onSelectLandmark(lm.id)
                    }}
                    className={`px-2.5 py-1 rounded text-[10px] font-mono-tech uppercase tracking-[0.13em] transition-all whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#e5a94c]/28 text-[#f3f6fa] border border-[#e5a94c]/70'
                        : 'bg-[#080c14]/76 text-[#cbd6e4] border border-white/15 hover:border-white/40 hover:text-white'
                    }`}
                  >
                    {lm.name}
                  </button>
                </Html>
              )}
            </group>
          )
        })}
      </group>

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.06}
        enablePan={false}
        minDistance={7}
        maxDistance={95}
      />
    </group>
  )
}
