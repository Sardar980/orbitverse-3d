import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { BLACK_HOLE_LANDMARKS } from '../../data/deepSpace'
import {
  ACCRETION_DISK_FRAGMENT_SHADER,
  ACCRETION_DISK_VERTEX_SHADER,
  ATMOSPHERE_FRAGMENT_SHADER,
  ATMOSPHERE_VERTEX_SHADER,
} from '../../engine/shaders'
import type { BlackHoleParams, DeepSpaceLandmark } from '../../types/space'

interface BlackHoleSceneProps {
  glowSprite: THREE.CanvasTexture
  params: BlackHoleParams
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

export function BlackHoleScene({
  glowSprite,
  params,
  selectedLandmarkId,
  onSelectLandmark,
  isPaused,
  showLabels,
  resetTrigger,
}: BlackHoleSceneProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null)
  const lensedHaloGroupRef = useRef<THREE.Group>(null)
  const infallingPointsRef = useRef<THREE.Points>(null)
  const { camera } = useThree()

  const targetVecRef = useRef(new THREE.Vector3(0, 0, 0))
  const camPosRef = useRef(new THREE.Vector3(0, 4.4, 19.5))
  const transitioningRef = useRef(true)

  // Event horizon visual radius scales gently with log(mass) so UI stays well-framed
  const horizonRadius = useMemo(() => {
    const logFactor = Math.log10(Math.max(4, params.massMillionSuns))
    return 2.0 + (logFactor - 0.6) * 0.24
  }, [params.massMillionSuns])

  // Innermost Stable Circular Orbit (ISCO) shrinks tightly toward horizon as Kerr spin a* -> 1
  const iscoRadius = horizonRadius * (1.58 - params.spin * 0.42)
  const outerDiskRadius = horizonRadius * 5.2

  const diskMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: ACCRETION_DISK_VERTEX_SHADER,
        fragmentShader: ACCRETION_DISK_FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uSpin: { value: params.spin },
          uAccretion: { value: params.accretionRate },
          uInnerRadius: { value: iscoRadius },
          uOuterRadius: { value: outerDiskRadius },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const lensedDiskMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: ACCRETION_DISK_VERTEX_SHADER,
        fragmentShader: ACCRETION_DISK_FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uSpin: { value: params.spin },
          uAccretion: { value: params.accretionRate * 0.78 },
          uInnerRadius: { value: horizonRadius * 1.07 },
          uOuterRadius: { value: horizonRadius * 2.45 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const photonRingMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: ATMOSPHERE_VERTEX_SHADER,
        fragmentShader: ATMOSPHERE_FRAGMENT_SHADER,
        uniforms: {
          uColor: { value: new THREE.Color('#FFE0A6') },
          uIntensity: { value: 1.45 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
      }),
    []
  )

  // Spiraling infalling plasma & hot matter particles
  const infallingGeometry = useMemo(() => {
    const rng = createRng(88421)
    const count = 2400
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const hot = new THREE.Color('#FFF0CF')
    const mid = new THREE.Color('#E88F3E')
    const cool = new THREE.Color('#7AC8EC')

    for (let i = 0; i < count; i++) {
      const t = rng()
      const r = 3.2 + Math.pow(t, 1.35) * 11.5
      const angle = rng() * Math.PI * 2
      const thickness = (rng() - 0.5) * (0.25 + t * 0.9)
      pos[i * 3] = Math.cos(angle) * r
      pos[i * 3 + 1] = thickness
      pos[i * 3 + 2] = Math.sin(angle) * r

      const c = new THREE.Color().copy(hot).lerp(mid, Math.min(1, t * 1.25))
      if (rng() > 0.92 && t < 0.35) c.copy(cool)
      col[i * 3] = c.r
      col[i * 3 + 1] = c.g
      col[i * 3 + 2] = c.b
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    return geo
  }, [])

  const diskMatRef = useRef<THREE.ShaderMaterial | null>(null)
  const lensedDiskMatRef = useRef<THREE.ShaderMaterial | null>(null)

  useEffect(() => {
    diskMatRef.current = diskMaterial
    lensedDiskMatRef.current = lensedDiskMaterial
    return () => {
      diskMaterial.dispose()
      lensedDiskMaterial.dispose()
      photonRingMaterial.dispose()
      infallingGeometry.dispose()
    }
  }, [diskMaterial, lensedDiskMaterial, photonRingMaterial, infallingGeometry])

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
    const lm = BLACK_HOLE_LANDMARKS.find((l) => l.id === selectedLandmarkId)
    if (!lm) {
      targetVecRef.current.set(0, 0, 0)
      camPosRef.current.set(0, 4.4, 19.5)
    } else {
      targetVecRef.current.set(...lm.position)
      camPosRef.current.set(
        lm.position[0] + lm.cameraOffset[0],
        lm.position[1] + lm.cameraOffset[1],
        lm.position[2] + lm.cameraOffset[2]
      )
    }
  }, [selectedLandmarkId, resetTrigger])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)

    // Sync shader uniforms smoothly to interactive Mass / Spin / Accretion sliders
    const dMat = diskMatRef.current
    const lMat = lensedDiskMatRef.current
    if (dMat && lMat) {
      if (!isPaused) {
        dMat.uniforms.uTime.value += dt
        lMat.uniforms.uTime.value += dt
      }
      dMat.uniforms.uSpin.value = params.spin
      dMat.uniforms.uAccretion.value = params.accretionRate
      dMat.uniforms.uInnerRadius.value = iscoRadius
      dMat.uniforms.uOuterRadius.value = outerDiskRadius

      lMat.uniforms.uSpin.value = params.spin
      lMat.uniforms.uAccretion.value = params.accretionRate * 0.78
      lMat.uniforms.uInnerRadius.value = horizonRadius * 1.07
      lMat.uniforms.uOuterRadius.value = horizonRadius * 2.45
    }

    // Keep the gravitationally lensed vertical Einstein arch always facing the camera azimuthally (authentic relativistic lensing!)
    if (lensedHaloGroupRef.current) {
      const camYaw = Math.atan2(camera.position.x, camera.position.z)
      lensedHaloGroupRef.current.rotation.y = camYaw
    }

    if (infallingPointsRef.current && !isPaused) {
      infallingPointsRef.current.rotation.y += dt * (0.24 + params.spin * 0.42)
    }

    if (controlsRef.current) {
      const alpha = 1 - Math.exp(-3.2 * dt)
      if (transitioningRef.current) {
        controlsRef.current.target.lerp(targetVecRef.current, alpha)
        camera.position.lerp(camPosRef.current, alpha)
        if (camera.position.distanceTo(camPosRef.current) < 0.2) {
          transitioningRef.current = false
        }
      }
      controlsRef.current.update()
    }
  })

  // Relativistic polar jet power scales with spin² × accretion
  const jetStrength = Math.max(0.06, Math.pow(params.spin, 1.8) * params.accretionRate)
  const jetLength = 7.5 + jetStrength * 9.5

  return (
    <group>
      {/* Event Horizon Core (pure light-trapping black sphere) */}
      <mesh>
        <sphereGeometry args={[horizonRadius, 64, 64]} />
        <meshBasicMaterial color="#000000" />
      </mesh>

      {/* Razor-Sharp Photon Sphere Ring */}
      <mesh material={photonRingMaterial} raycast={() => null}>
        <sphereGeometry args={[horizonRadius * 1.15, 64, 64]} />
      </mesh>

      {/* Subtle Ambient Relativistic Halo Sprite */}
      <sprite scale={[horizonRadius * 5.8, horizonRadius * 5.8, 1]}>
        <spriteMaterial
          map={glowSprite}
          color="#E59842"
          transparent
          opacity={0.22 * params.accretionRate}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>

      {/* Primary Equatorial Accretion Disk */}
      <mesh rotation={[-Math.PI / 2 + 0.06, 0, 0]} material={diskMaterial} raycast={() => null}>
        <planeGeometry args={[outerDiskRadius * 2.1, outerDiskRadius * 2.1, 1, 1]} />
      </mesh>

      {/* Gravitationally Lensed Upper & Lower Warped Halo Arch (Gargantua Einstein Ring effect) */}
      <group ref={lensedHaloGroupRef}>
        <mesh material={lensedDiskMaterial} raycast={() => null}>
          <planeGeometry args={[horizonRadius * 5.2, horizonRadius * 5.2, 1, 1]} />
        </mesh>
      </group>

      {/* Infalling Spiraling Matter Particles */}
      <points ref={infallingPointsRef} geometry={infallingGeometry} frustumCulled={false}>
        <pointsMaterial
          map={glowSprite}
          size={0.24}
          sizeAttenuation
          vertexColors
          transparent
          opacity={Math.min(0.9, 0.35 + params.accretionRate * 0.42)}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Polar Relativistic Blandford–Znajek Jets (North & South) */}
      <group>
        <mesh position={[0, horizonRadius + jetLength / 2, 0]} raycast={() => null}>
          <cylinderGeometry args={[0.92, 0.14, jetLength, 28, 1, true]} />
          <meshBasicMaterial
            color="#6EC5E9"
            transparent
            opacity={Math.min(0.68, jetStrength * 0.48)}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, -(horizonRadius + jetLength / 2), 0]} rotation={[Math.PI, 0, 0]} raycast={() => null}>
          <cylinderGeometry args={[0.92, 0.14, jetLength, 28, 1, true]} />
          <meshBasicMaterial
            color="#6EC5E9"
            transparent
            opacity={Math.min(0.68, jetStrength * 0.48)}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        {/* Inner high-energy white-cyan jet core */}
        <mesh position={[0, horizonRadius + jetLength * 0.42, 0]} raycast={() => null}>
          <cylinderGeometry args={[0.28, 0.06, jetLength * 0.84, 18, 1, true]} />
          <meshBasicMaterial
            color="#DFF6FF"
            transparent
            opacity={Math.min(0.72, jetStrength * 0.55)}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, -(horizonRadius + jetLength * 0.42), 0]} rotation={[Math.PI, 0, 0]} raycast={() => null}>
          <cylinderGeometry args={[0.28, 0.06, jetLength * 0.84, 18, 1, true]} />
          <meshBasicMaterial
            color="#DFF6FF"
            transparent
            opacity={Math.min(0.72, jetStrength * 0.55)}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Clickable Relativistic Anatomy Landmarks */}
      {BLACK_HOLE_LANDMARKS.map((lm: DeepSpaceLandmark) => {
        const active = selectedLandmarkId === lm.id
        return (
          <group key={lm.id} position={lm.position}>
            <mesh
              onClick={(e) => {
                e.stopPropagation()
                onSelectLandmark(lm.id)
              }}
            >
              <sphereGeometry args={[active ? 0.34 : 0.22, 16, 16]} />
              <meshBasicMaterial color={lm.accentColor} />
            </mesh>
            {showLabels && (
              <Html position={[0, 0.9, 0]} center zIndexRange={[5, 0]}>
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

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.06}
        enablePan={false}
        minDistance={6.5}
        maxDistance={46}
      />
    </group>
  )
}
