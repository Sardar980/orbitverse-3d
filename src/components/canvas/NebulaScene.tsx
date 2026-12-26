import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { NEBULA_LANDMARKS } from '../../data/deepSpace'
import { NEBULA_CLOUD_FRAGMENT_SHADER, NEBULA_CLOUD_VERTEX_SHADER } from '../../engine/shaders'
import type { DeepSpaceLandmark, NebulaBand } from '../../types/space'

interface NebulaSceneProps {
  glowSprite: THREE.CanvasTexture
  band: NebulaBand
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

const BAND_PALETTES: Record<
  NebulaBand,
  { colorA: string; colorB: string; colorC: string; density: number; starOpacity: number; jetColor: string }
> = {
  visible: {
    // Hubble/Carina palette: deep teal-cyan ionized oxygen + burnt sienna dust + warm solar gold rims (zero purple cliché)
    colorA: '#133A4B',
    colorB: '#B85D32',
    colorC: '#F4C57A',
    density: 0.56,
    starOpacity: 0.78,
    jetColor: '#78D8DF',
  },
  infrared: {
    // JWST NIRCam dust-penetrating palette: golden ochre filaments + transparent clouds + blazing hidden newborn stars
    colorA: '#3B2314',
    colorB: '#C77A3A',
    colorC: '#FFE0A6',
    density: 0.34,
    starOpacity: 1.0,
    jetColor: '#FFB766',
  },
  xray: {
    // Chandra high-energy palette: electric glacier blue + silver-white shocked plasma
    colorA: '#081B33',
    colorB: '#2579B8',
    colorC: '#DDF4FF',
    density: 0.44,
    starOpacity: 0.85,
    jetColor: '#A6E6FF',
  },
}

interface CloudSheetConfig {
  position: [number, number, number]
  rotation: [number, number, number]
  scale: number
  seed: number
  densityMul: number
}

export function NebulaScene({
  glowSprite,
  band,
  selectedLandmarkId,
  onSelectLandmark,
  isPaused,
  showLabels,
  resetTrigger,
}: NebulaSceneProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null)
  const nebulaGroupRef = useRef<THREE.Group>(null)
  const jetGroupRef = useRef<THREE.Group>(null)
  const { camera } = useThree()

  const targetVecRef = useRef(new THREE.Vector3(0, 0, 0))
  const camPosRef = useRef(new THREE.Vector3(0, 3.2, 18.5))
  const transitioningRef = useRef(true)

  const sheetMaterialsRef = useRef<THREE.ShaderMaterial[]>([])

  const sheets = useMemo<CloudSheetConfig[]>(() => {
    const rng = createRng(65432)
    const configs: CloudSheetConfig[] = []
    // Sculpted H-II ionization wall & molecular pillars
    for (let i = 0; i < 24; i++) {
      const isPillar = i < 8
      const x = isPillar ? -5.8 + (rng() - 0.5) * 4.5 : (rng() - 0.5) * 18
      const y = isPillar ? -2.4 + rng() * 5.2 : (rng() - 0.5) * 10
      const z = (rng() - 0.5) * 11
      configs.push({
        position: [x, y, z],
        rotation: [(rng() - 0.5) * 0.9, (rng() - 0.5) * 1.4, rng() * Math.PI],
        scale: isPillar ? 6.5 + rng() * 4.2 : 9.5 + rng() * 7.5,
        seed: i * 1.73 + 0.5,
        densityMul: isPillar ? 0.92 : 0.62,
      })
    }
    return configs
  }, [])

  const { cloudMaterials, nurseryStarsGeometry, obClusterStars } = useMemo(() => {
    const pal = BAND_PALETTES.visible
    const mats = sheets.map(
      (s) =>
        new THREE.ShaderMaterial({
          vertexShader: NEBULA_CLOUD_VERTEX_SHADER,
          fragmentShader: NEBULA_CLOUD_FRAGMENT_SHADER,
          uniforms: {
            uTime: { value: 0 },
            uColorA: { value: new THREE.Color(pal.colorA) },
            uColorB: { value: new THREE.Color(pal.colorB) },
            uColorC: { value: new THREE.Color(pal.colorC) },
            uSeed: { value: s.seed },
            uDensity: { value: pal.density * s.densityMul },
          },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        })
    )

    // Embedded newborn star cluster + protostars revealed brightly in Infrared mode
    const rng = createRng(33192)
    const count = 5200
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const starPalette = [
      new THREE.Color('#B5DCFF'),
      new THREE.Color('#F2F7FF'),
      new THREE.Color('#FFE5B4'),
      new THREE.Color('#FFBC7D'),
    ]
    for (let i = 0; i < count; i++) {
      const r = Math.pow(rng(), 0.72) * 16.5
      const theta = rng() * Math.PI * 2
      const phi = Math.acos(2 * rng() - 1)
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      pos[i * 3 + 1] = r * Math.cos(phi) * 0.72
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)
      const c = starPalette[Math.floor(rng() * starPalette.length)]
      const b = 0.45 + Math.pow(rng(), 1.8) * 0.55
      col[i * 3] = c.r * b
      col[i * 3 + 1] = c.g * b
      col[i * 3 + 2] = c.b * b
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))

    // Bright OB Supergiant Cluster nodes near [4.8, 3.2, -1.8]
    const obStars = Array.from({ length: 14 }, () => ({
      pos: [
        4.8 + (rng() - 0.5) * 3.4,
        3.2 + (rng() - 0.5) * 2.8,
        -1.8 + (rng() - 0.5) * 3.0,
      ] as [number, number, number],
      size: 0.9 + rng() * 1.9,
      color: rng() > 0.3 ? '#9CD8FF' : '#F4FAFF',
    }))

    return { cloudMaterials: mats, nurseryStarsGeometry: geo, obClusterStars: obStars }
  }, [sheets])

  useEffect(() => {
    sheetMaterialsRef.current = cloudMaterials
    return () => {
      cloudMaterials.forEach((m) => m.dispose())
      nurseryStarsGeometry.dispose()
    }
  }, [cloudMaterials, nurseryStarsGeometry])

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
    const lm = NEBULA_LANDMARKS.find((l) => l.id === selectedLandmarkId)
    if (!lm) {
      targetVecRef.current.set(0, 0, 0)
      camPosRef.current.set(0, 3.2, 18.5)
    } else {
      targetVecRef.current.set(...lm.position)
      camPosRef.current.set(
        lm.position[0] + lm.cameraOffset[0],
        lm.position[1] + lm.cameraOffset[1],
        lm.position[2] + lm.cameraOffset[2]
      )
    }
  }, [selectedLandmarkId, resetTrigger])

  const targetColors = useMemo(() => {
    const p = BAND_PALETTES[band]
    return {
      a: new THREE.Color(p.colorA),
      b: new THREE.Color(p.colorB),
      c: new THREE.Color(p.colorC),
      density: p.density,
    }
  }, [band])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const colorLerp = 1 - Math.exp(-3.5 * dt)

    sheetMaterialsRef.current.forEach((mat, i) => {
      if (!isPaused) {
        mat.uniforms.uTime.value += dt
      }
      mat.uniforms.uColorA.value.lerp(targetColors.a, colorLerp)
      mat.uniforms.uColorB.value.lerp(targetColors.b, colorLerp)
      mat.uniforms.uColorC.value.lerp(targetColors.c, colorLerp)
      mat.uniforms.uDensity.value = THREE.MathUtils.lerp(
        mat.uniforms.uDensity.value,
        targetColors.density * sheets[i].densityMul,
        colorLerp
      )
    })

    if (nebulaGroupRef.current && !isPaused && !selectedLandmarkId) {
      nebulaGroupRef.current.rotation.y += dt * 0.018
    }

    if (jetGroupRef.current && !isPaused) {
      jetGroupRef.current.rotation.z += dt * 0.45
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

  const currentPalette = BAND_PALETTES[band]

  return (
    <group>
      <group ref={nebulaGroupRef}>
        {/* Volumetric GLSL Ionized Gas & Molecular Pillar Layers */}
        {sheets.map((cfg, idx) => (
          <mesh
            key={idx}
            position={cfg.position}
            rotation={cfg.rotation}
            material={cloudMaterials[idx]}
            raycast={() => null}
          >
            <planeGeometry args={[cfg.scale, cfg.scale]} />
          </mesh>
        ))}

        {/* Embedded Newborn Starfield (brightens sharply in Infrared) */}
        <points geometry={nurseryStarsGeometry} frustumCulled={false}>
          <pointsMaterial
            map={glowSprite}
            size={band === 'infrared' ? 0.56 : 0.36}
            sizeAttenuation
            vertexColors
            transparent
            opacity={currentPalette.starOpacity}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>

        {/* Blazing OB Supergiant Star Cluster */}
        {obClusterStars.map((star, idx) => (
          <sprite key={idx} position={star.pos} scale={[star.size, star.size, 1]}>
            <spriteMaterial
              map={glowSprite}
              color={band === 'xray' ? '#C2F0FF' : star.color}
              transparent
              opacity={band === 'xray' ? 0.98 : 0.86}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </sprite>
        ))}

        {/* Herbig-Haro Bipolar Protostellar Jet at [1.5, -2.8, 4.2] */}
        <group position={[1.5, -2.8, 4.2]} rotation={[0.42, 0.25, -0.65]}>
          <group ref={jetGroupRef}>
            <mesh position={[0, 2.2, 0]} raycast={() => null}>
              <coneGeometry args={[0.38, 4.4, 24, 1, true]} />
              <meshBasicMaterial
                color={currentPalette.jetColor}
                transparent
                opacity={0.42}
                side={THREE.DoubleSide}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0, -2.2, 0]} rotation={[Math.PI, 0, 0]} raycast={() => null}>
              <coneGeometry args={[0.38, 4.4, 24, 1, true]} />
              <meshBasicMaterial
                color={currentPalette.jetColor}
                transparent
                opacity={0.42}
                side={THREE.DoubleSide}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          </group>
          {/* Circumstellar Protoplanetary Disk */}
          <mesh rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
            <ringGeometry args={[0.22, 0.95, 48]} />
            <meshBasicMaterial
              color="#F3B86A"
              transparent
              opacity={0.62}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <sprite scale={[1.6, 1.6, 1]}>
            <spriteMaterial
              map={glowSprite}
              color="#FFF0D6"
              transparent
              opacity={0.92}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </sprite>
        </group>

        {/* Interactive Nebula Landmark Beacons */}
        {NEBULA_LANDMARKS.map((lm: DeepSpaceLandmark) => {
          const active = selectedLandmarkId === lm.id
          return (
            <group key={lm.id} position={lm.position}>
              <mesh
                onClick={(e) => {
                  e.stopPropagation()
                  onSelectLandmark(lm.id)
                }}
              >
                <sphereGeometry args={[active ? 0.34 : 0.22, 18, 18]} />
                <meshBasicMaterial color={lm.accentColor} />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
                <ringGeometry args={[0.52, 0.64, 36]} />
                <meshBasicMaterial
                  color={lm.accentColor}
                  transparent
                  opacity={active ? 0.9 : 0.45}
                  side={THREE.DoubleSide}
                />
              </mesh>
              {showLabels && (
                <Html position={[0, 1.0, 0]} center zIndexRange={[5, 0]}>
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
        minDistance={5}
        maxDistance={42}
      />
    </group>
  )
}
