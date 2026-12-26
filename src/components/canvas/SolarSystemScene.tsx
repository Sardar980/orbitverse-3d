import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html, Line, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { SOLAR_SYSTEM_BODIES } from '../../data/solarSystem'
import type { OrbitverseTextureAtlas } from '../../engine/proceduralTextures'
import {
  ATMOSPHERE_FRAGMENT_SHADER,
  ATMOSPHERE_VERTEX_SHADER,
  SOLAR_FRAGMENT_SHADER,
  SOLAR_VERTEX_SHADER,
} from '../../engine/shaders'
import type { CelestialBodyData } from '../../types/space'

interface SolarSystemSceneProps {
  atlas: OrbitverseTextureAtlas
  selectedBodyId: string | null
  onSelectBody: (id: string) => void
  isPaused: boolean
  timeScale: number
  showOrbits: boolean
  showLabels: boolean
  resetTrigger: number
}

// Build a RingGeometry whose U coordinate runs radially from 0 (inner) to 1 (outer)
function createRadialRingGeometry(innerRadius: number, outerRadius: number, segments = 128): THREE.RingGeometry {
  const geo = new THREE.RingGeometry(innerRadius, outerRadius, segments, 1)
  const pos = geo.attributes.position
  const uv = geo.attributes.uv
  const v3 = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i)
    const r = v3.length()
    const u = (r - innerRadius) / Math.max(0.0001, outerRadius - innerRadius)
    uv.setXY(i, u, 0.5)
  }
  uv.needsUpdate = true
  return geo
}

function AsteroidBelt({ isPaused, timeScale }: { isPaused: boolean; timeScale: number }) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const count = 820

  const data = useMemo(() => {
    let seed = 7731
    const rand = () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      return seed / 4294967296
    }

    return Array.from({ length: count }, () => {
      const r = 25.4 + rand() * 3.8
      const angle = rand() * Math.PI * 2
      const y = (rand() - 0.5) * 1.4
      const scale = 0.045 + Math.pow(rand(), 2.3) * 0.13
      const speed = 0.03 + rand() * 0.025
      const rotX = rand() * Math.PI
      const rotY = rand() * Math.PI
      return { r, angle, y, scale, speed, rotX, rotY }
    })
  }, [])

  const dummy = useMemo(() => new THREE.Object3D(), [])

  useEffect(() => {
    if (!meshRef.current) return
    data.forEach((a, i) => {
      dummy.position.set(Math.cos(a.angle) * a.r, a.y, Math.sin(a.angle) * a.r)
      dummy.rotation.set(a.rotX, a.rotY, 0)
      dummy.scale.set(a.scale * 1.25, a.scale * 0.85, a.scale)
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  }, [data, dummy])

  useFrame((_, delta) => {
    if (!meshRef.current || isPaused) return
    meshRef.current.rotation.y += delta * 0.022 * timeScale
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#8c837a" roughness={0.92} metalness={0.08} />
    </instancedMesh>
  )
}

function SunMesh({
  body,
  glowSprite,
  isSelected,
  onSelect,
  showLabels,
}: {
  body: CelestialBodyData
  glowSprite: THREE.CanvasTexture
  isSelected: boolean
  onSelect: () => void
  showLabels: boolean
}) {
  const [hovered, setHovered] = useState(false)
  const matRef = useRef<THREE.ShaderMaterial>(null)

  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), [])

  useFrame((_, delta) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value += delta
    }
  })

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto'
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [hovered])

  return (
    <group>
      <mesh
        onClick={(e) => {
          e.stopPropagation()
          onSelect()
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
      >
        <sphereGeometry args={[body.radius, 64, 64]} />
        <shaderMaterial
          ref={matRef}
          vertexShader={SOLAR_VERTEX_SHADER}
          fragmentShader={SOLAR_FRAGMENT_SHADER}
          uniforms={uniforms}
        />
      </mesh>

      {/* Inner & Outer Volumetric Solar Corona Sprites */}
      <sprite scale={[body.radius * 3.4, body.radius * 3.4, 1]}>
        <spriteMaterial
          map={glowSprite}
          color="#FFB64D"
          transparent
          opacity={0.72}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
      <sprite scale={[body.radius * 6.4, body.radius * 6.4, 1]}>
        <spriteMaterial
          map={glowSprite}
          color="#E57B26"
          transparent
          opacity={0.28}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>

      {showLabels && !isSelected && (
        <Html position={[0, body.radius + 1.5, 0]} center zIndexRange={[5, 0]}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onSelect()
            }}
            className={`px-2 py-0.5 rounded text-[10px] font-mono-tech uppercase tracking-[0.14em] transition-all whitespace-nowrap cursor-pointer ${
              hovered
                ? 'bg-[#e5a94c]/25 text-[#f3f6fa] border border-[#e5a94c]/60'
                : 'bg-[#080c14]/75 text-[#d5deea] border border-white/15 hover:border-white/35'
            }`}
          >
            Sun
          </button>
        </Html>
      )}
    </group>
  )
}

function PlanetNode({
  body,
  atlas,
  isSelected,
  onSelect,
  isPaused,
  timeScale,
  showOrbits,
  showLabels,
  registerPosition,
}: {
  body: CelestialBodyData
  atlas: OrbitverseTextureAtlas
  isSelected: boolean
  onSelect: () => void
  isPaused: boolean
  timeScale: number
  showOrbits: boolean
  showLabels: boolean
  registerPosition: (id: string, pos: THREE.Vector3) => void
}) {
  const [hovered, setHovered] = useState(false)
  const groupRef = useRef<THREE.Group>(null)
  const planetMeshRef = useRef<THREE.Mesh>(null)
  const cloudsRef = useRef<THREE.Mesh>(null)
  const moonPivotRef = useRef<THREE.Group>(null)
  const angleRef = useRef(body.initialAngle)

  const textures = atlas.planets[body.id]
  const inclinationRad = THREE.MathUtils.degToRad(body.inclinationDeg)
  const axialTiltRad = THREE.MathUtils.degToRad(body.axialTiltDeg)

  const orbitPoints = useMemo(() => {
    const pts: [number, number, number][] = []
    const steps = 160
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2
      const x = Math.cos(a) * body.orbitRadius
      const z = Math.sin(a) * body.orbitRadius
      const y = Math.sin(a) * body.orbitRadius * Math.sin(inclinationRad)
      pts.push([x, y, z])
    }
    return pts
  }, [body.orbitRadius, inclinationRad])

  const ringGeometry = useMemo(() => {
    if (!body.hasRings || !body.ringInner || !body.ringOuter) return null
    return createRadialRingGeometry(body.ringInner, body.ringOuter, 128)
  }, [body.hasRings, body.ringInner, body.ringOuter])

  const atmosphereUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(body.atmosphereColor ?? '#6EC5E9') },
      uIntensity: { value: body.atmosphereIntensity ?? 0.45 },
    }),
    [body.atmosphereColor, body.atmosphereIntensity]
  )

  useEffect(() => {
    return () => {
      ringGeometry?.dispose()
    }
  }, [ringGeometry])

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto'
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [hovered])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    if (!isPaused) {
      angleRef.current += dt * body.orbitSpeed * timeScale * 0.45
    }
    const a = angleRef.current
    const x = Math.cos(a) * body.orbitRadius
    const z = Math.sin(a) * body.orbitRadius
    const y = Math.sin(a) * body.orbitRadius * Math.sin(inclinationRad)

    if (groupRef.current) {
      groupRef.current.position.set(x, y, z)
      registerPosition(body.id, groupRef.current.position)
    }

    if (planetMeshRef.current && !isPaused) {
      planetMeshRef.current.rotation.y += dt * body.rotationSpeed * Math.min(timeScale, 4)
    }
    if (cloudsRef.current && !isPaused) {
      cloudsRef.current.rotation.y += dt * body.rotationSpeed * 1.18 * Math.min(timeScale, 4)
    }
    if (moonPivotRef.current && !isPaused) {
      moonPivotRef.current.rotation.y += dt * 0.9 * Math.min(timeScale, 4)
    }
  })

  return (
    <group>
      {showOrbits && (
        <Line
          points={orbitPoints}
          color={isSelected ? body.accentColor : hovered ? '#9fb5cc' : '#3a4a60'}
          lineWidth={isSelected ? 1.8 : hovered ? 1.3 : 0.85}
          transparent
          opacity={isSelected ? 0.82 : hovered ? 0.58 : 0.34}
        />
      )}

      <group ref={groupRef}>
        {/* Axial Tilt Wrapper */}
        <group rotation={[0, 0, axialTiltRad]}>
          <mesh
            ref={planetMeshRef}
            onClick={(e) => {
              e.stopPropagation()
              onSelect()
            }}
            onPointerOver={(e) => {
              e.stopPropagation()
              setHovered(true)
            }}
            onPointerOut={() => setHovered(false)}
          >
            <sphereGeometry args={[body.radius, 52, 52]} />
            <meshStandardMaterial
              map={textures.map}
              bumpMap={textures.bumpMap}
              bumpScale={body.id === 'mercury' || body.id === 'mars' ? 0.05 : 0.025}
              roughness={body.id === 'earth' ? 0.65 : 0.86}
              metalness={0.04}
            />
          </mesh>

          {/* Earth Cloud Layer */}
          {body.hasClouds && textures.cloudsMap && (
            <mesh ref={cloudsRef} raycast={() => null}>
              <sphereGeometry args={[body.radius * 1.016, 48, 48]} />
              <meshStandardMaterial
                map={textures.cloudsMap}
                transparent
                opacity={0.78}
                depthWrite={false}
                roughness={0.9}
              />
            </mesh>
          )}

          {/* Atmospheric Scattering Rim */}
          {body.atmosphereColor && (
            <mesh raycast={() => null}>
              <sphereGeometry args={[body.radius * 1.06, 40, 40]} />
              <shaderMaterial
                vertexShader={ATMOSPHERE_VERTEX_SHADER}
                fragmentShader={ATMOSPHERE_FRAGMENT_SHADER}
                uniforms={atmosphereUniforms}
                transparent
                depthWrite={false}
                blending={THREE.AdditiveBlending}
                side={THREE.FrontSide}
              />
            </mesh>
          )}

          {/* Planetary Ring System (Saturn & Uranus) */}
          {body.hasRings && ringGeometry && textures.ringMap && (
            <mesh geometry={ringGeometry} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
              <meshStandardMaterial
                map={textures.ringMap}
                transparent
                opacity={body.id === 'saturn' ? 0.94 : 0.55}
                side={THREE.DoubleSide}
                depthWrite={false}
                roughness={0.78}
              />
            </mesh>
          )}
        </group>

        {/* Earth's Moon */}
        {body.hasMoon && (
          <group ref={moonPivotRef} rotation={[0.09, 0, 0.08]}>
            <mesh position={[body.radius * 2.35, 0, 0]} raycast={() => null}>
              <sphereGeometry args={[0.3, 28, 28]} />
              <meshStandardMaterial
                map={atlas.moon.map}
                bumpMap={atlas.moon.bumpMap}
                bumpScale={0.03}
                roughness={0.94}
              />
            </mesh>
          </group>
        )}

        {/* Subtle Selection Reticle */}
        {(isSelected || hovered) && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
            <ringGeometry args={[body.radius * 1.48, body.radius * 1.56, 64]} />
            <meshBasicMaterial
              color={body.accentColor}
              transparent
              opacity={isSelected ? 0.72 : 0.35}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}

        {/* Floating Minimal Telemetry Label */}
        {showLabels && !isSelected && (
          <Html position={[0, body.radius + 0.95, 0]} center zIndexRange={[5, 0]}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onSelect()
              }}
              className={`px-2 py-0.5 rounded text-[10px] font-mono-tech uppercase tracking-[0.14em] transition-all whitespace-nowrap cursor-pointer ${
                hovered
                  ? 'bg-[#e5a94c]/25 text-[#f3f6fa] border border-[#e5a94c]/60'
                  : 'bg-[#080c14]/75 text-[#b8c4d4] border border-white/12 hover:border-white/35 hover:text-white'
              }`}
            >
              {body.name}
            </button>
          </Html>
        )}
      </group>
    </group>
  )
}

export function SolarSystemScene({
  atlas,
  selectedBodyId,
  onSelectBody,
  isPaused,
  timeScale,
  showOrbits,
  showLabels,
  resetTrigger,
}: SolarSystemSceneProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null)
  const { camera } = useThree()
  const positionsRef = useRef<Record<string, THREE.Vector3>>({
    sun: new THREE.Vector3(0, 0, 0),
  })

  // Track camera transition vs free orbiting around a moving planet
  const prevTargetPosRef = useRef(new THREE.Vector3(0, 0, 0))
  const desiredCamPosRef = useRef(new THREE.Vector3(0, 34, 68))
  const isTransitioningRef = useRef(true)
  const activeIdRef = useRef<string | null>(null)

  const registerPosition = (id: string, pos: THREE.Vector3) => {
    if (!positionsRef.current[id]) {
      positionsRef.current[id] = pos.clone()
    } else {
      positionsRef.current[id].copy(pos)
    }
  }

  // Trigger smooth fly-to whenever selected body or reset changes
  useEffect(() => {
    activeIdRef.current = selectedBodyId
    isTransitioningRef.current = true
    if (!selectedBodyId) {
      desiredCamPosRef.current.set(0, 34, 68)
    } else {
      const body = SOLAR_SYSTEM_BODIES.find((b) => b.id === selectedBodyId)
      const pos = positionsRef.current[selectedBodyId] ?? new THREE.Vector3()
      const dist = body ? Math.max(body.radius * 4.2, body.hasRings ? body.radius * 5.6 : body.radius * 4.0) : 14
      // Compute an illuminated 3/4 view angle relative to the Sun
      const radialDir = pos.lengthSq() > 0.1 ? pos.clone().normalize() : new THREE.Vector3(0.4, 0, 1).normalize()
      const tangent = new THREE.Vector3(-radialDir.z, 0, radialDir.x)
      const offset = radialDir
        .multiplyScalar(dist * 0.62)
        .add(tangent.multiplyScalar(dist * 0.85))
        .add(new THREE.Vector3(0, dist * 0.42, 0))
      desiredCamPosRef.current.copy(pos).add(offset)
      prevTargetPosRef.current.copy(pos)
    }
  }, [selectedBodyId, resetTrigger])

  // Stop auto-fly as soon as user starts manually dragging/zooming
  useEffect(() => {
    const ctrl = controlsRef.current
    if (!ctrl) return
    const onStart = () => {
      isTransitioningRef.current = false
    }
    ctrl.addEventListener('start', onStart)
    return () => {
      ctrl.removeEventListener('start', onStart)
    }
  }, [])

  useFrame((_, delta) => {
    const ctrl = controlsRef.current
    if (!ctrl) return
    const dt = Math.min(delta, 0.05)
    const lerpAlpha = 1 - Math.exp(-3.4 * dt)

    const id = activeIdRef.current
    const targetPos = id ? positionsRef.current[id] ?? new THREE.Vector3() : new THREE.Vector3(0, 0, 0)

    if (id) {
      // Carry camera along with the orbiting planet's frame displacement so user rotation stays rock-steady!
      const displacement = new THREE.Vector3().subVectors(targetPos, prevTargetPosRef.current)
      if (displacement.lengthSq() < 25) {
        camera.position.add(displacement)
        desiredCamPosRef.current.add(displacement)
      }
      prevTargetPosRef.current.copy(targetPos)
    }

    ctrl.target.lerp(targetPos, isTransitioningRef.current ? lerpAlpha : 0.25)

    if (isTransitioningRef.current) {
      camera.position.lerp(desiredCamPosRef.current, lerpAlpha)
      if (camera.position.distanceTo(desiredCamPosRef.current) < 0.18) {
        isTransitioningRef.current = false
      }
    }

    ctrl.update()
  })

  const sunBody = SOLAR_SYSTEM_BODIES[0]
  const planets = SOLAR_SYSTEM_BODIES.slice(1)

  return (
    <group>
      {/* Cinematic Space Illumination */}
      <ambientLight intensity={0.22} color="#8ba6cc" />
      <hemisphereLight args={['#a9c4e8', '#151c2b', 0.22]} />
      <pointLight position={[0, 0, 0]} intensity={3.2} distance={240} decay={0.32} color="#fff2d9" />

      <SunMesh
        body={sunBody}
        glowSprite={atlas.glowSprite}
        isSelected={selectedBodyId === sunBody.id}
        onSelect={() => onSelectBody(sunBody.id)}
        showLabels={showLabels}
      />

      {planets.map((body) => (
        <PlanetNode
          key={body.id}
          body={body}
          atlas={atlas}
          isSelected={selectedBodyId === body.id}
          onSelect={() => onSelectBody(body.id)}
          isPaused={isPaused}
          timeScale={timeScale}
          showOrbits={showOrbits}
          showLabels={showLabels}
          registerPosition={registerPosition}
        />
      ))}

      <AsteroidBelt isPaused={isPaused} timeScale={timeScale} />

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.06}
        enablePan={false}
        minDistance={2.2}
        maxDistance={155}
        rotateSpeed={0.65}
        zoomSpeed={0.85}
      />
    </group>
  )
}
