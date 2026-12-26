export type SectorId = 'solar-system' | 'galaxy' | 'nebula' | 'black-hole'

export type NebulaBand = 'visible' | 'infrared' | 'xray'

export interface AtmosphereGas {
  name: string
  symbol: string
  percentage: number
  color: string
}

export interface CelestialBodyData {
  id: string
  name: string
  subtitle: string
  category: 'Star' | 'Terrestrial Planet' | 'Gas Giant' | 'Ice Giant'
  accentColor: string
  /** Visual radius in 3D scene units */
  radius: number
  /** Orbital distance from Sun in 3D scene units (0 for Sun) */
  orbitRadius: number
  /** Base angular orbital speed in radians/sec at 1x speed */
  orbitSpeed: number
  /** Initial orbital phase in radians */
  initialAngle: number
  /** Axial tilt in degrees */
  axialTiltDeg: number
  /** Spin rotation speed in radians/sec */
  rotationSpeed: number
  /** Optional orbital inclination in degrees for realism */
  inclinationDeg: number
  /** Optional atmosphere Fresnel glow color */
  atmosphereColor?: string
  atmosphereIntensity?: number
  hasRings?: boolean
  ringInner?: number
  ringOuter?: number
  hasClouds?: boolean
  hasMoon?: boolean
  /** Detailed astrophysical telemetry */
  telemetry: {
    diameterKm: string
    mass: string
    distanceFromSun: string
    orbitalPeriod: string
    rotationPeriod: string
    surfaceTemp: string
    surfaceGravity: string
    moonsCount: string
    escapeVelocity: string
  }
  /** Relative comparison metrics to Earth (Earth = 1.0) */
  earthComparison: {
    diameterRatio: number
    gravityRatio: number
    yearRatio: number
  }
  summary: string
  atmosphere: AtmosphereGas[]
  notableMissions: string[]
  highlights: string[]
}

export interface DeepSpaceLandmark {
  id: string
  sector: Exclude<SectorId, 'solar-system'>
  name: string
  designation: string
  category: string
  accentColor: string
  position: [number, number, number]
  cameraOffset: [number, number, number]
  distanceLabel: string
  scaleLabel: string
  temperatureOrEnergy: string
  summary: string
  metrics: { label: string; value: string }[]
  highlights: string[]
}

export interface BlackHoleParams {
  /** Mass in millions of solar masses (4.3 = Sgr A*, up to 6500 = M87*) */
  massMillionSuns: number
  /** Dimensionless Kerr spin parameter a* (0.0 to 0.998) */
  spin: number
  /** Normalized accretion luminosity (0.3 to 1.6) */
  accretionRate: number
}
