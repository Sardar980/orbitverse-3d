import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

interface StarfieldBackgroundProps {
  glowSprite: THREE.CanvasTexture
  count?: number
  radius?: number
}

// Deterministic LCG for consistent star positions
function createRng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0
    return s / 4294967296
  }
}

export function StarfieldBackground({
  glowSprite,
  count = 4200,
  radius = 290,
}: StarfieldBackgroundProps) {
  const pointsRef = useRef<THREE.Points>(null)

  const geometry = useMemo(() => {
    const rng = createRng(42019)
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)

    // Realistic blackbody star tints (O/B cyan-white, A pure white, G warm cream, K amber, M pale ochre)
    const palette = [
      new THREE.Color('#B9D9FF'),
      new THREE.Color('#D8E8FF'),
      new THREE.Color('#F5F7FA'),
      new THREE.Color('#FFF1D6'),
      new THREE.Color('#FFD8A8'),
      new THREE.Color('#F2B888'),
    ]

    for (let i = 0; i < count; i++) {
      // Slight concentration along a tilted galactic band
      const inBand = rng() < 0.32
      const u = rng()
      const v = rng()
      const theta = u * Math.PI * 2
      const phi = inBand
        ? Math.PI * 0.5 + (rng() - 0.5) * 0.42
        : Math.acos(2 * v - 1)

      const r = radius * (0.72 + rng() * 0.55)
      let x = r * Math.sin(phi) * Math.cos(theta)
      let y = r * Math.cos(phi)
      let z = r * Math.sin(phi) * Math.sin(theta)

      // Tilt galactic band ~28 deg
      const tilt = 0.49
      const ny = y * Math.cos(tilt) - z * Math.sin(tilt)
      const nz = y * Math.sin(tilt) + z * Math.cos(tilt)
      y = ny
      z = nz

      positions[i * 3] = x
      positions[i * 3 + 1] = y
      positions[i * 3 + 2] = z

      const c = palette[Math.floor(rng() * palette.length)]
      const brightness = 0.48 + Math.pow(rng(), 2.2) * 0.52
      colors[i * 3] = c.r * brightness
      colors[i * 3 + 1] = c.g * brightness
      colors[i * 3 + 2] = c.b * brightness
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return geo
  }, [count, radius])

  useFrame((_, delta) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * 0.0022
    }
  })

  return (
    <points ref={pointsRef} geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        map={glowSprite}
        size={1.65}
        sizeAttenuation
        vertexColors
        transparent
        opacity={0.9}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}
