// Custom GLSL shaders for Orbitverse 3D (Solar Photosphere, Atmospheres, Accretion Disk, Volumetric Nebula)

export const SOLAR_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const SOLAR_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec2 vUv;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.52;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = p * 2.07 + vec3(0.13, -0.09, 0.07);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 p = normalize(vPosition) * 3.4;
    float t = uTime * 0.18;
    float q = fbm(p + vec3(t, -t * 0.6, t * 0.4));
    float f = fbm(p * 1.9 + vec3(q * 2.2 - t * 0.5, q * 1.8 + t * 0.3, -q * 1.5));

    // Limb darkening + fiery solar corona rim
    float ndotv = clamp(abs(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0))), 0.0, 1.0);
    float limb = pow(1.0 - ndotv, 2.2);

    vec3 deepOrange = vec3(0.86, 0.26, 0.04);
    vec3 solarGold = vec3(1.0, 0.66, 0.16);
    vec3 hotCore = vec3(1.0, 0.96, 0.78);

    vec3 col = mix(deepOrange, solarGold, smoothstep(0.24, 0.62, f));
    col = mix(col, hotCore, smoothstep(0.62, 0.9, f));

    // Sunspot dark filaments
    float spot = smoothstep(0.18, 0.32, q);
    col *= mix(0.45, 1.18, spot);

    // Bright photospheric edge
    col += vec3(1.0, 0.52, 0.14) * limb * 0.75;

    gl_FragColor = vec4(col, 1.0);
  }
`

export const ATMOSPHERE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`

export const ATMOSPHERE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    float fresnel = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0), 3.1);
    float alpha = fresnel * uIntensity;
    gl_FragColor = vec4(uColor * (1.0 + fresnel * 0.45), alpha);
  }
`

export const ACCRETION_DISK_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;

  void main() {
    vUv = uv;
    vLocalPos = position;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

export const ACCRETION_DISK_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uSpin;
  uniform float uAccretion;
  uniform float uInnerRadius;
  uniform float uOuterRadius;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise2(p);
      p = p * 2.08 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float r = length(vLocalPos.xy);
    float normR = clamp((r - uInnerRadius) / max(0.001, (uOuterRadius - uInnerRadius)), 0.0, 1.0);

    if (r < uInnerRadius || r > uOuterRadius) discard;

    float angle = atan(vLocalPos.y, vLocalPos.x);
    float angularVel = (1.6 + uSpin * 2.4) / pow(max(0.28, normR + 0.22), 1.25);
    float swirlAngle = angle + uTime * 0.42 * angularVel - normR * 7.2;

    // Seamless polar noise sampling
    vec2 p1 = vec2(cos(swirlAngle) * (2.5 + normR * 5.5), sin(swirlAngle) * (2.5 + normR * 5.5));
    vec2 p2 = vec2(cos(swirlAngle * 2.0 + 1.5) * (5.0 + normR * 8.0), sin(swirlAngle * 2.0 + 1.5) * (5.0 + normR * 8.0));
    float streaks = fbm(p1) * 0.65 + fbm(p2) * 0.35;
    float rings = sin(normR * 44.0 - uTime * 1.8 + streaks * 4.5) * 0.5 + 0.5;
    float plasma = mix(streaks, rings, 0.35);

    // Relativistic Doppler beaming (left approaching limb brighter & hotter, right receding limb dimmer & redder)
    float doppler = clamp(0.62 - 0.52 * cos(angle) * (0.55 + uSpin * 0.6), 0.22, 1.48);

    // Radial blackbody temperature profile
    vec3 innerHot = vec3(1.0, 0.97, 0.92);
    vec3 midGold = vec3(0.98, 0.66, 0.24);
    vec3 outerCrimson = vec3(0.62, 0.16, 0.05);

    vec3 col = mix(innerHot, midGold, smoothstep(0.02, 0.34, normR));
    col = mix(col, outerCrimson, smoothstep(0.32, 0.92, normR));

    // Blueshift boost on approaching inner edge
    col = mix(col, vec3(0.76, 0.9, 1.0), clamp((doppler - 1.05) * 0.75 * (1.0 - normR), 0.0, 0.55));

    // Soft inner ISCO ramp & smooth outer fade
    float innerEdge = smoothstep(0.0, 0.075, normR);
    float outerEdge = pow(1.0 - smoothstep(0.18, 1.0, normR), 1.45);
    float iscoFlash = exp(-normR * 13.0) * 1.25;

    float intensity = (0.35 + plasma * 1.15 + iscoFlash) * doppler * uAccretion;
    float alpha = clamp(innerEdge * outerEdge * (0.28 + plasma * 0.85) * uAccretion, 0.0, 0.96);

    gl_FragColor = vec4(col * intensity, alpha);
  }
`

export const NEBULA_CLOUD_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const NEBULA_CLOUD_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform float uSeed;
  uniform float uDensity;

  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = p * 2.04 + vec2(1.3, -2.1);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 centered = vUv - 0.5;
    float dist = length(centered);
    float radialMask = smoothstep(0.5, 0.06, dist);

    vec2 p = vUv * 3.6 + vec2(uSeed * 3.1, -uSeed * 1.9);
    float q = fbm(p + vec2(uTime * 0.025, -uTime * 0.018));
    float f = fbm(p * 1.5 + vec2(q * 1.8, -q * 1.4));

    float cloud = smoothstep(0.28, 0.84, f) * radialMask;
    vec3 col = mix(uColorA, uColorB, smoothstep(0.25, 0.65, q));
    col = mix(col, uColorC, smoothstep(0.62, 0.92, f));

    float alpha = cloud * uDensity;
    if (alpha < 0.008) discard;
    gl_FragColor = vec4(col * (0.95 + f * 0.55), alpha);
  }
`
