import * as THREE from 'three'

export interface PlanetTexturePack {
  map: THREE.CanvasTexture
  bumpMap?: THREE.CanvasTexture
  cloudsMap?: THREE.CanvasTexture
  ringMap?: THREE.CanvasTexture
}

export interface OrbitverseTextureAtlas {
  planets: Record<string, PlanetTexturePack>
  moon: PlanetTexturePack
  glowSprite: THREE.CanvasTexture
}

// Fast deterministic 3D value noise + FBM so equirectangular planetary textures have ZERO UV seams!
function hash3(x: number, y: number, z: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647) + Math.imul(seed, 1597334677)
  n = (n ^ (n >>> 13)) >>> 0
  n = Math.imul(n, 1274126177) >>> 0
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295
}

function fade(t: number): number {
  return t * t * (3 - 2 * t)
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function noise3(x: number, y: number, z: number, seed: number): number {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const zi = Math.floor(z)
  const xf = fade(x - xi)
  const yf = fade(y - yi)
  const zf = fade(z - zi)

  const n000 = hash3(xi, yi, zi, seed)
  const n100 = hash3(xi + 1, yi, zi, seed)
  const n010 = hash3(xi, yi + 1, zi, seed)
  const n110 = hash3(xi + 1, yi + 1, zi, seed)
  const n001 = hash3(xi, yi, zi + 1, seed)
  const n101 = hash3(xi + 1, yi, zi + 1, seed)
  const n011 = hash3(xi, yi + 1, zi + 1, seed)
  const n111 = hash3(xi + 1, yi + 1, zi + 1, seed)

  const nx00 = lerp(n000, n100, xf)
  const nx10 = lerp(n010, n110, xf)
  const nx01 = lerp(n001, n101, xf)
  const nx11 = lerp(n011, n111, xf)
  const nxy0 = lerp(nx00, nx10, yf)
  const nxy1 = lerp(nx01, nx11, yf)
  return lerp(nxy0, nxy1, zf)
}

function fbm3(x: number, y: number, z: number, seed: number, octaves = 4): number {
  let val = 0
  let amp = 0.52
  let freq = 1.0
  for (let i = 0; i < octaves; i++) {
    val += amp * noise3(x * freq, y * freq, z * freq, seed + i * 31)
    freq *= 2.04
    amp *= 0.5
  }
  return val
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0
}

function mixRGB(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number
): [number, number, number] {
  const k = t < 0 ? 0 : t > 1 ? 1 : t
  return [lerp(c1[0], c2[0], k), lerp(c1[1], c2[1], k), lerp(c1[2], c2[2], k)]
}

function createCanvasTexture(canvas: HTMLCanvasElement, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.anisotropy = 4
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  tex.needsUpdate = true
  return tex
}

function buildSphereTexture(
  width: number,
  height: number,
  shader: (nx: number, ny: number, nz: number, u: number, v: number) => [number, number, number, number]
): { color: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const cCanvas = document.createElement('canvas')
  cCanvas.width = width
  cCanvas.height = height
  const cCtx = cCanvas.getContext('2d')!
  const cImg = cCtx.createImageData(width, height)

  const bCanvas = document.createElement('canvas')
  bCanvas.width = width
  bCanvas.height = height
  const bCtx = bCanvas.getContext('2d')!
  const bImg = bCtx.createImageData(width, height)

  const cd = cImg.data
  const bd = bImg.data

  for (let y = 0; y < height; y++) {
    const v = y / (height - 1)
    const theta = v * Math.PI
    const sinT = Math.sin(theta)
    const cosT = Math.cos(theta)

    for (let x = 0; x < width; x++) {
      const u = x / width
      const phi = u * Math.PI * 2
      const nx = Math.cos(phi) * sinT
      const ny = cosT
      const nz = Math.sin(phi) * sinT

      const [r, g, b, h] = shader(nx, ny, nz, u, v)
      const idx = (y * width + x) * 4
      cd[idx] = clampByte(r)
      cd[idx + 1] = clampByte(g)
      cd[idx + 2] = clampByte(b)
      cd[idx + 3] = 255

      const hb = clampByte(h * 255)
      bd[idx] = hb
      bd[idx + 1] = hb
      bd[idx + 2] = hb
      bd[idx + 3] = 255
    }
  }

  cCtx.putImageData(cImg, 0, 0)
  bCtx.putImageData(bImg, 0, 0)
  return {
    color: createCanvasTexture(cCanvas, true),
    bump: createCanvasTexture(bCanvas, false),
  }
}

function generateEarthClouds(width: number, height: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  const img = ctx.createImageData(width, height)
  const d = img.data

  for (let y = 0; y < height; y++) {
    const theta = (y / (height - 1)) * Math.PI
    const sinT = Math.sin(theta)
    const cosT = Math.cos(theta)
    for (let x = 0; x < width; x++) {
      const phi = (x / width) * Math.PI * 2
      const nx = Math.cos(phi) * sinT
      const ny = cosT
      const nz = Math.sin(phi) * sinT

      const swirl = fbm3(nx * 2.2, ny * 2.2, nz * 2.2, 901, 3)
      const n = fbm3(nx * 4.5 + swirl * 1.4, ny * 4.5, nz * 4.5 - swirl * 1.1, 412, 4)
      const alpha = Math.max(0, Math.min(1, (n - 0.49) * 3.4))
      const idx = (y * width + x) * 4
      d[idx] = 244
      d[idx + 1] = 248
      d[idx + 2] = 255
      d[idx + 3] = clampByte(alpha * 225)
    }
  }
  ctx.putImageData(img, 0, 0)
  return createCanvasTexture(canvas, true)
}

function generateRingTexture(type: 'saturn' | 'uranus'): THREE.CanvasTexture {
  const width = 512
  const height = 16
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  const img = ctx.createImageData(width, height)
  const d = img.data

  for (let x = 0; x < width; x++) {
    const t = x / (width - 1) // 0 = inner, 1 = outer
    let r = 215
    let g = 195
    let b = 158
    let a = 0

    if (type === 'saturn') {
      const fine =
        Math.sin(t * 145) * 0.12 +
        Math.sin(t * 310 + 1.4) * 0.08 +
        Math.cos(t * 62) * 0.14
      // C-ring (faint inner), B-ring (dense luminous), Cassini Division (0.58-0.65), A-ring, Encke gap (0.87)
      if (t > 0.04 && t < 0.22) {
        a = 0.28 + fine * 0.18
        r = 165
        g = 148
        b = 122
      } else if (t >= 0.22 && t < 0.58) {
        a = 0.86 + fine * 0.22
        r = 228 + fine * 35
        g = 207 + fine * 28
        b = 164 + fine * 22
      } else if (t >= 0.58 && t < 0.655) {
        // Cassini Division
        a = 0.05
        r = 90
        g = 82
        b = 70
      } else if (t >= 0.655 && t < 0.94) {
        const encke = Math.abs(t - 0.865) < 0.012 ? 0.08 : 1.0
        a = (0.62 + fine * 0.2) * encke
        r = 205 + fine * 25
        g = 191 + fine * 20
        b = 160 + fine * 18
      } else if (t >= 0.96 && t < 0.985) {
        // F-ring whisper
        a = 0.26
        r = 220
        g = 205
        b = 175
      }
    } else {
      // Uranus delicate icy-cyan rings
      const bands = [0.22, 0.36, 0.48, 0.62, 0.78, 0.88]
      let density = 0
      for (const center of bands) {
        const dist = Math.abs(t - center)
        if (dist < 0.025) {
          density = Math.max(density, (1 - dist / 0.025) * (center === 0.88 ? 0.55 : 0.26))
        }
      }
      r = 160
      g = 220
      b = 228
      a = density
    }

    const alphaByte = clampByte(Math.max(0, Math.min(1, a)) * 255)
    for (let y = 0; y < height; y++) {
      const idx = (y * width + x) * 4
      d[idx] = clampByte(r)
      d[idx + 1] = clampByte(g)
      d[idx + 2] = clampByte(b)
      d[idx + 3] = alphaByte
    }
  }

  ctx.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.ClampToEdgeWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

function generateGlowSprite(): THREE.CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const half = size / 2
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half)
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)')
  grad.addColorStop(0.18, 'rgba(255, 250, 240, 0.82)')
  grad.addColorStop(0.45, 'rgba(220, 232, 255, 0.24)')
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

function craterSignal(nx: number, ny: number, nz: number, seed: number): number {
  const c1 = noise3(nx * 7.5, ny * 7.5, nz * 7.5, seed)
  const c2 = noise3(nx * 16.0, ny * 16.0, nz * 16.0, seed + 17)
  let crater = 0
  if (c1 > 0.78) crater -= (c1 - 0.78) * 2.2
  else if (c1 > 0.72) crater += (0.78 - c1) * 1.4
  if (c2 > 0.82) crater -= (c2 - 0.82) * 1.5
  return crater
}

let cachedAtlas: OrbitverseTextureAtlas | null = null

export async function buildOrbitverseTextures(
  onProgress?: (percent: number, stage: string) => void
): Promise<OrbitverseTextureAtlas> {
  if (cachedAtlas) {
    onProgress?.(100, 'Telemetry Ready')
    return cachedAtlas
  }

  const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  const W = 512
  const H = 256
  const planets: Record<string, PlanetTexturePack> = {}

  const steps: { id: string; stage: string; build: () => PlanetTexturePack }[] = [
    {
      id: 'sun',
      stage: 'Synthesizing Solar Photosphere & Convection Cells',
      build: () => {
        const { color } = buildSphereTexture(W, H, (nx, ny, nz) => {
          const n = fbm3(nx * 5.2, ny * 5.2, nz * 5.2, 11, 4)
          const gran = fbm3(nx * 14, ny * 14, nz * 14, 19, 3)
          const spot = n < 0.31 ? 0.5 : 1.0
          const rgb = mixRGB([212, 92, 22], [255, 228, 138], Math.min(1, n * 0.85 + gran * 0.45))
          return [rgb[0] * spot, rgb[1] * spot, rgb[2] * spot, n]
        })
        return { map: color }
      },
    },
    {
      id: 'mercury',
      stage: 'Mapping Mercury Basaltic Basins & Craters',
      build: () => {
        const { color, bump } = buildSphereTexture(W, H, (nx, ny, nz) => {
          const base = fbm3(nx * 4.2, ny * 4.2, nz * 4.2, 101, 4)
          const cr = craterSignal(nx, ny, nz, 107)
          const h = Math.max(0, Math.min(1, base + cr * 0.4))
          const rgb = mixRGB([96, 91, 86], [176, 169, 160], h)
          return [rgb[0], rgb[1], rgb[2], h]
        })
        return { map: color, bumpMap: bump }
      },
    },
    {
      id: 'venus',
      stage: 'Rendering Venusian Sulfuric Cloud Vortices',
      build: () => {
        const { color, bump } = buildSphereTexture(W, H, (nx, ny, nz) => {
          const warp = fbm3(nx * 2.8, ny * 3.8, nz * 2.8, 202, 3)
          const band = fbm3(nx * 2.2 + warp * 1.4, ny * 7.5 + warp * 0.6, nz * 2.2 - warp * 1.2, 211, 4)
          const polar = Math.abs(ny)
          const rgb = mixRGB([178, 126, 68], [238, 206, 148], Math.min(1, band * 1.1 - polar * 0.14))
          return [rgb[0], rgb[1], rgb[2], band]
        })
        return { map: color, bumpMap: bump }
      },
    },
    {
      id: 'earth',
      stage: 'Generating Earth Continents, Oceans & Cloud Deck',
      build: () => {
        const { color, bump } = buildSphereTexture(W, H, (nx, ny, nz) => {
          const lat = Math.abs(ny)
          const cont = fbm3(nx * 2.35, ny * 2.35, nz * 2.35, 307, 5)
          const detail = fbm3(nx * 8.5, ny * 8.5, nz * 8.5, 331, 3)
          const iceMask = lat + (detail - 0.5) * 0.18
          if (iceMask > 0.85) {
            return [232, 240, 248, 0.72]
          }
          if (cont < 0.515) {
            // Deep ocean to shallow shelf
            const depth = Math.max(0, Math.min(1, (cont - 0.25) / 0.265))
            const ocean = mixRGB([11, 34, 74], [26, 98, 148], depth)
            return [ocean[0], ocean[1], ocean[2], 0.2]
          }
          // Land biomes (forest, arid desert near subtropics, alpine peaks)
          const elev = Math.min(1, (cont - 0.515) * 4.4)
          const arid = Math.max(0, 1 - Math.abs(lat - 0.34) * 3.8) * detail
          let land = mixRGB([44, 96, 58], [168, 145, 98], Math.min(1, arid * 1.65))
          if (elev > 0.58) {
            land = mixRGB(land, [132, 124, 114], (elev - 0.58) * 2.2)
          }
          if (elev > 0.82) {
            land = mixRGB(land, [226, 232, 238], (elev - 0.82) * 4.5)
          }
          return [land[0], land[1], land[2], 0.45 + elev * 0.55]
        })
        const cloudsMap = generateEarthClouds(W, H)
        return { map: color, bumpMap: bump, cloudsMap }
      },
    },
    {
      id: 'mars',
      stage: 'Sculpting Martian Regolith, Canyons & Polar Caps',
      build: () => {
        const { color, bump } = buildSphereTexture(W, H, (nx, ny, nz) => {
          const lat = Math.abs(ny)
          const base = fbm3(nx * 3.4, ny * 3.4, nz * 3.4, 409, 5)
          const cr = craterSignal(nx, ny, nz, 421)
          const h = Math.max(0, Math.min(1, base + cr * 0.25))
          if (lat + (base - 0.5) * 0.14 > 0.89) {
            return [230, 224, 218, 0.78]
          }
          // Dark basaltic Syrtis regions + ochre iron-oxide plains
          const rgb = mixRGB([118, 56, 36], [218, 126, 78], h)
          return [rgb[0], rgb[1], rgb[2], h]
        })
        return { map: color, bumpMap: bump }
      },
    },
    {
      id: 'jupiter',
      stage: 'Simulating Jovian Jet Streams & Great Red Spot',
      build: () => {
        const { color, bump } = buildSphereTexture(W, H, (nx, ny, nz, u, v) => {
          const turb = fbm3(nx * 4.0, ny * 6.5, nz * 4.0, 503, 4)
          const bandCoord = ny * 11.5 + (turb - 0.5) * 2.2
          const stripe = Math.sin(bandCoord * Math.PI) * 0.5 + 0.5
          const micro = fbm3(nx * 10, ny * 16, nz * 10, 521, 3)

          let rgb = mixRGB([154, 102, 68], [234, 214, 184], stripe * 0.78 + micro * 0.22)
          if (Math.abs(ny) > 0.65) {
            rgb = mixRGB(rgb, [138, 122, 106], (Math.abs(ny) - 0.65) * 2.2)
          }

          // Great Red Spot positioned at southern tropical belt (u ~ 0.38, v ~ 0.63)
          const du = (u - 0.38) * 1.0
          const dv = (v - 0.63) * 2.4
          const dist = Math.sqrt(du * du + dv * dv)
          if (dist < 0.085) {
            const spotFactor = Math.pow(1 - dist / 0.085, 1.4)
            const swirl = Math.sin(dist * 70 + turb * 5) * 0.15
            rgb = mixRGB(rgb, [198, 86, 52], Math.min(1, spotFactor + swirl * spotFactor))
          }
          return [rgb[0], rgb[1], rgb[2], stripe * 0.5 + 0.25]
        })
        return { map: color, bumpMap: bump }
      },
    },
    {
      id: 'saturn',
      stage: 'Weaving Saturnian Cloud Belts & Cassini Rings',
      build: () => {
        const { color, bump } = buildSphereTexture(W, H, (nx, ny, nz) => {
          const turb = fbm3(nx * 3.0, ny * 5.0, nz * 3.0, 607, 3)
          const band = Math.sin((ny * 9.5 + (turb - 0.5) * 0.9) * Math.PI) * 0.5 + 0.5
          let rgb = mixRGB([176, 152, 110], [236, 220, 178], band * 0.72 + turb * 0.28)
          if (Math.abs(ny) > 0.76) {
            rgb = mixRGB(rgb, [145, 150, 138], (Math.abs(ny) - 0.76) * 2.4)
          }
          return [rgb[0], rgb[1], rgb[2], band * 0.4 + 0.3]
        })
        const ringMap = generateRingTexture('saturn')
        return { map: color, bumpMap: bump, ringMap }
      },
    },
    {
      id: 'uranus',
      stage: 'Calibrating Uranian Methane Haze & Tilted Rings',
      build: () => {
        const { color } = buildSphereTexture(W, H, (nx, ny, nz) => {
          const haze = fbm3(nx * 2.8, ny * 5.2, nz * 2.8, 709, 3)
          const band = Math.cos(ny * 4.5) * 0.5 + 0.5
          const rgb = mixRGB([112, 198, 210], [178, 232, 238], band * 0.55 + haze * 0.45)
          return [rgb[0], rgb[1], rgb[2], 0.5]
        })
        const ringMap = generateRingTexture('uranus')
        return { map: color, ringMap }
      },
    },
    {
      id: 'neptune',
      stage: 'Synthesizing Neptunian Supersonic Azure Storms',
      build: () => {
        const { color, bump } = buildSphereTexture(W, H, (nx, ny, nz, u, v) => {
          const turb = fbm3(nx * 3.5, ny * 6.5, nz * 3.5, 809, 4)
          const band = Math.sin((ny * 8.0 + (turb - 0.5) * 1.3) * Math.PI) * 0.5 + 0.5
          let rgb = mixRGB([34, 72, 176], [96, 156, 238], band * 0.6 + turb * 0.4)
          // High-altitude white methane cirrus streaks
          if (turb > 0.67 && Math.abs(ny) < 0.55) {
            rgb = mixRGB(rgb, [215, 235, 255], (turb - 0.67) * 2.4)
          }
          // Great Dark Spot
          const du = u - 0.62
          const dv = (v - 0.58) * 2.2
          const d = Math.sqrt(du * du + dv * dv)
          if (d < 0.07) {
            rgb = mixRGB(rgb, [22, 42, 118], (1 - d / 0.07) * 0.85)
          }
          return [rgb[0], rgb[1], rgb[2], band * 0.5 + 0.25]
        })
        return { map: color, bumpMap: bump }
      },
    },
  ]

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i]
    onProgress?.(Math.round((i / (steps.length + 1)) * 100), step.stage)
    await nextFrame()
    planets[step.id] = step.build()
  }

  onProgress?.(92, 'Calibrating Lunar Regolith & Deep-Space Sprites')
  await nextFrame()

  const moonBuilt = buildSphereTexture(256, 128, (nx, ny, nz) => {
    const mare = fbm3(nx * 3.2, ny * 3.2, nz * 3.2, 955, 4)
    const cr = craterSignal(nx, ny, nz, 977)
    const h = Math.max(0, Math.min(1, mare + cr * 0.35))
    const rgb = mixRGB([112, 112, 116], [198, 198, 202], h)
    return [rgb[0], rgb[1], rgb[2], h]
  })

  const glowSprite = generateGlowSprite()

  onProgress?.(100, 'All Deep-Space Subsystems Online')
  await nextFrame()

  cachedAtlas = {
    planets,
    moon: { map: moonBuilt.color, bumpMap: moonBuilt.bump },
    glowSprite,
  }
  return cachedAtlas
}
