import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import type { Photo } from '../data';
import { getLenis } from '../lib/motion';

const DEG = Math.PI / 180;
const STIFFNESS = 5.4;

const mod = (n: number, m: number) => ((n % m) + m) % m;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Critically damped spring matching codrops/DepthScrollEffects js/spring.js.
 * Keeps existing velocity when goals update mid-flight.
 */
type Spring<T extends Record<string, number>> = {
  to: (values: Partial<T>, opts?: { lag?: number }) => void;
  jump: (values: Partial<T>) => void;
  config: (opts: { lag: number }) => void;
  getVelocity: (key: keyof T) => number;
  isActive: () => boolean;
  step: (dt: number) => void;
};

function createSpring<T extends Record<string, number>>(
  target: T,
  movingSet: Set<Spring<Record<string, number>>>,
  { lag = 0.5, restDelta = 0.001 } = {},
): Spring<T> {
  const frequency = (l: number) => STIFFNESS / Math.max(l, 0.001);
  const goals: Partial<Record<keyof T, number>> = {};
  const speeds: Partial<Record<keyof T, number>> = {};
  let own = frequency(lag);
  let omega = own;

  const spring: Spring<T> = {
    to(values, opts) {
      omega = opts?.lag === undefined ? own : frequency(opts.lag);
      for (const key in values) {
        const k = key as keyof T;
        goals[k] = values[k];
        if (speeds[k] === undefined) speeds[k] = 0;
      }
      movingSet.add(spring as unknown as Spring<Record<string, number>>);
    },
    jump(values) {
      for (const key in values) {
        const k = key as keyof T;
        const v = values[k]!;
        target[k] = v as T[keyof T];
        goals[k] = v;
        speeds[k] = 0;
      }
      const atRest = (Object.keys(goals) as (keyof T)[]).every(
        (k) => target[k] === goals[k] && speeds[k] === 0,
      );
      if (atRest) movingSet.delete(spring as unknown as Spring<Record<string, number>>);
    },
    config({ lag: nextLag }) {
      own = omega = frequency(nextLag);
    },
    getVelocity: (key) => speeds[key] ?? 0,
    isActive: () => movingSet.has(spring as unknown as Spring<Record<string, number>>),
    step(dt) {
      const decay = Math.exp(-omega * dt);
      let still = true;
      for (const key in goals) {
        const k = key as keyof T;
        const goal = goals[k]!;
        const x = target[k] - goal;
        const v = speeds[k] ?? 0;
        const pull = v + omega * x;
        const nextX = (x + pull * dt) * decay;
        const nextV = (v - omega * pull * dt) * decay;
        if (Math.abs(nextX) < restDelta && Math.abs(nextV) / 60 < restDelta) {
          target[k] = goal as T[keyof T];
          speeds[k] = 0;
        } else {
          target[k] = (goal + nextX) as T[keyof T];
          speeds[k] = nextV;
          still = false;
        }
      }
      if (still) movingSet.delete(spring as unknown as Spring<Record<string, number>>);
    },
  };
  return spring;
}

const VERTEX_SHADER = /* glsl */ `
  uniform float uWidth;
  uniform float uHeight;
  uniform float uWall;
  uniform float uCurve;
  uniform float uLead;
  uniform float uRise;

  uniform float uS;
  uniform float uTurn;
  uniform float uSide;

  varying vec2 vUv;

  void main() {
    vUv = uv;

    float across = position.x * uWidth;
    float along = uLead + uS + across * sin(uTurn);
    float outDist = uSide * uWall + across * cos(uTurn);
    float ring = uSide * uWall * uCurve + 1.0;

    float pathAlong = along / ring;
    float angle = pathAlong * uCurve;

    float bendX;
    float bendZ;
    if (abs(angle) < 1e-4) {
      float a2 = angle * angle;
      bendX = -0.5 * pathAlong * angle * (1.0 - a2 / 12.0);
      bendZ = pathAlong * (1.0 - a2 / 6.0);
    } else {
      float halfSin = sin(angle * 0.5);
      bendX = (halfSin * halfSin * -2.0) / uCurve;
      bendZ = sin(angle) / uCurve;
    }

    float x = bendX + outDist * cos(angle);
    float z = uLead - bendZ - outDist * sin(angle);
    float y = (pathAlong - uLead) * uRise + position.y * uHeight;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(x, y, z, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uImageAspect;
  uniform float uPlaneAspect;
  uniform float uShown;

  varying vec2 vUv;

  void main() {
    float fit = uPlaneAspect / max(0.01, uImageAspect);
    vec2 crop = vec2(min(fit, 1.0), min(1.0 / fit, 1.0));
    vec2 sampleUv = (vUv - 0.5) * crop + 0.5;

    vec4 texel = texture2D(uMap, sampleUv);
    gl_FragColor = vec4(texel.rgb * uShown, 1.0);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/* ============================================================================
   Anemolo/GridToFullscreenAnimations shaders (mouse activation + simplex warp)
   ============================================================================ */
const FULLSCREEN_VERTEX_SHADER = /* glsl */ `
  uniform float uProgress;
  uniform vec2 uScaleToViewSize;
  uniform vec2 uPlaneCenter;
  uniform vec2 uMeshScale;
  uniform vec2 uMouse;
  uniform float uSeed;
  uniform float uSyncLatestStart;

  varying vec2 vUv;
  varying vec2 vScale;
  varying float vProgress;

  vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }

  float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 i  = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod(i, 289.0);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x  = a0.x  * x0.x  + h.x  * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  float getActivation(vec2 uvCoord) {
    float maxDistance = distance(uMouse, 1.0 - floor(uMouse + 0.5));
    return smoothstep(0.0, max(0.001, maxDistance), distance(uMouse, uvCoord));
  }

  void main() {
    vec3 pos = position.xyz;
    float activation = getActivation(uv);

    float startAt = activation * uSyncLatestStart;
    float vertexProgress = smoothstep(startAt, 1.0, uProgress);

    // Simplex wave transformation from GridToFullscreenEffect
    float progressLimit = 0.5;
    float simplexProgress = min(
      clamp(vertexProgress / progressLimit, 0.0, 1.0),
      clamp((1.0 - vertexProgress) / (1.0 - progressLimit), 0.0, 1.0)
    );
    simplexProgress = smoothstep(0.0, 1.0, simplexProgress);
    float noiseX = snoise(vec2(pos.x + uSeed, pos.y + uSeed + simplexProgress) * 1.0);
    float noiseY = snoise(vec2(pos.y + uSeed, pos.x + uSeed + simplexProgress) * 0.75);
    pos.x += 0.35 * noiseX * simplexProgress;
    pos.y += 0.35 * noiseY * simplexProgress;

    vec2 scale = vec2(1.0 + uScaleToViewSize * vertexProgress);
    pos.xy *= scale;

    pos.y += -uPlaneCenter.y * vertexProgress;
    pos.x += -uPlaneCenter.x * vertexProgress;
    pos.z += vertexProgress;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    vProgress = vertexProgress;
    vScale = scale;
    vUv = uv;
  }
`;

const FULLSCREEN_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uImage;
  uniform vec2 uImageRes;
  uniform vec2 uMeshScale;
  uniform float uShown;
  uniform float uProgress;
  uniform float uTime;

  varying vec2 vUv;
  varying float vProgress;
  varying vec2 vScale;

  vec2 preserveAspectRatioSlice(vec2 uvCoord, vec2 planeSize, vec2 imageSize) {
    vec2 ratio = vec2(
      min((planeSize.x / planeSize.y) / (imageSize.x / imageSize.y), 1.0),
      min((planeSize.y / planeSize.x) / (imageSize.y / imageSize.x), 1.0)
    );
    return vec2(
      uvCoord.x * ratio.x + (1.0 - ratio.x) * 0.5,
      uvCoord.y * ratio.y + (1.0 - ratio.y) * 0.5
    );
  }

  void main() {
    vec2 scaledPlane = uMeshScale * vScale;
    vec2 sampleUv = preserveAspectRatioSlice(vUv, scaledPlane, uImageRes);

    // Chromatic RGB laser dispersion during the transition
    float activeFlight = sin(clamp(vProgress, 0.0, 1.0) * 3.14159265);
    float disp = activeFlight * 0.014;
    float r = texture2D(uImage, sampleUv + vec2(disp, 0.0)).r;
    float g = texture2D(uImage, sampleUv).g;
    float b = texture2D(uImage, sampleUv - vec2(disp, 0.0)).b;
    vec3 color = vec3(r, g, b);

    // Sweeping laser scanline front during projection
    float scanFront = clamp(uProgress * 1.15 - 0.05, 0.0, 1.0);
    float scanDist = abs((1.0 - vUv.y) - scanFront);
    float scanBeam = exp(-scanDist * 42.0) * activeFlight;
    vec3 laserGold = vec3(1.0, 0.78, 0.34);
    vec3 laserCore = vec3(1.0, 0.96, 0.85);
    color += laserGold * scanBeam * 0.95 + laserCore * exp(-scanDist * 110.0) * activeFlight * 0.65;

    // Subtle optical raster scanlines & phosphor shimmer
    float raster = sin(vUv.y * 420.0 + uTime * 8.0) * 0.5 + 0.5;
    color *= 1.0 - (0.045 + 0.08 * activeFlight) * raster;

    // Crisp laser-projected perimeter frame & soft projector vignette
    vec2 edgeDist = min(vUv, 1.0 - vUv);
    float border = 1.0 - smoothstep(0.0, 0.0045, min(edgeDist.x, edgeDist.y));
    float settledGlow = smoothstep(0.5, 1.0, vProgress);
    color += laserGold * border * settledGlow * (0.42 + 0.12 * sin(uTime * 3.0));

    float vignette = smoothstep(0.0, 0.35, edgeDist.x) * smoothstep(0.0, 0.35, edgeDist.y);
    color *= mix(0.86, 1.0, vignette);

    float alpha = mix(uShown, 1.0, vProgress);
    gl_FragColor = vec4(color * alpha, 1.0);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const LASER_BEAM_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const LASER_BEAM_FRAGMENT_SHADER = /* glsl */ `
  uniform float uProgress;
  uniform float uTime;
  uniform vec2 uOrigin;

  varying vec2 vUv;

  void main() {
    float flight = sin(clamp(uProgress, 0.0, 1.0) * 3.14159265);
    float settled = smoothstep(0.35, 1.0, uProgress) * 0.28;
    float intensity = flight * 0.85 + settled;
    if (intensity <= 0.002) discard;

    vec2 delta = vUv - uOrigin;
    float dist = length(delta);
    float angle = atan(delta.y, delta.x);

    // Volumetric laser rays fanning from the clicked origin
    float rays = pow(sin(angle * 14.0 + uTime * 1.8) * 0.5 + 0.5, 3.0) * 0.55
               + pow(sin(angle * 27.0 - uTime * 2.4) * 0.5 + 0.5, 5.0) * 0.45;
    float radialFalloff = exp(-dist * 1.9);
    float coreHotspot = exp(-dist * 12.0) * flight;

    vec3 laserGold = vec3(0.96, 0.68, 0.24);
    vec3 laserHot = vec3(1.0, 0.94, 0.78);
    vec3 col = laserGold * rays * radialFalloff * intensity + laserHot * coreHotspot;

    gl_FragColor = vec4(col, clamp((rays * radialFalloff * intensity + coreHotspot) * 0.75, 0.0, 1.0));
  }
`;

const PORTAL_VERTEX_SHADER = /* glsl */ `
  uniform float uWidth;
  uniform float uHeight;
  uniform float uCurve;
  uniform float uLead;
  uniform float uRise;
  uniform float uPortalS;
  uniform float uPortalExpand;

  varying vec2 vUv;

  void main() {
    vUv = uv;

    float across = position.x * uWidth * uPortalExpand;
    float along = uLead + uPortalS;
    float pathAlong = along;
    float angle = pathAlong * uCurve;

    float bendX;
    float bendZ;
    if (abs(angle) < 1e-4) {
      float a2 = angle * angle;
      bendX = -0.5 * pathAlong * angle * (1.0 - a2 / 12.0);
      bendZ = pathAlong * (1.0 - a2 / 6.0);
    } else {
      float halfSin = sin(angle * 0.5);
      bendX = (halfSin * halfSin * -2.0) / uCurve;
      bendZ = sin(angle) / uCurve;
    }

    float x = bendX + across * cos(angle);
    float z = uLead - bendZ - across * sin(angle);
    float y = (pathAlong - uLead) * uRise + position.y * uHeight * uPortalExpand;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(x, y, z, 1.0);
  }
`;

const PORTAL_FRAGMENT_SHADER = /* glsl */ `
  uniform float uPortalAlpha;
  uniform float uPortalExpand;

  varying vec2 vUv;

  void main() {
    vec3 papyrus = vec3(0.949, 0.902, 0.800); // #F2E6CC
    vec3 gold = vec3(0.910, 0.698, 0.263);    // #E8B243

    vec2 edge = min(vUv, 1.0 - vUv);
    float frame = 1.0 - smoothstep(0.0, 0.08, min(edge.x, edge.y));
    float expandFade = 1.0 - smoothstep(1.0, 1.8, uPortalExpand);

    vec3 col = mix(papyrus, gold, frame * 0.55 * expandFade);
    float distCenter = length(vUv - 0.5);
    col += vec3(0.06, 0.04, 0.01) * (1.0 - smoothstep(0.0, 0.7, distCenter)) * expandFade;

    gl_FragColor = vec4(col, uPortalAlpha);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// Variation 08 (Spiral Museum Ramp) defaults from codrops/DepthScrollEffects js/index8.js
const SETTINGS = {
  perspective: 720,
  originX: 50,
  originY: 63,
  width: 100,
  angle: 90,
  steer: 0.5,
  climb: 0,
  lift: 180,
  ratio: 3 / 4,
  height: 75,
  gap: 20,
  offset: 0,
  depth: 16,
  smooth: 0.35,
  trail: 30,
  follow: 0,
  speedClimb: 0,
};

type Props = {
  photos: Photo[];
  progressRef: React.MutableRefObject<number>;
  exitProgressRef: React.MutableRefObject<number>;
  activeRef: React.MutableRefObject<boolean>;
  travelRows: number;
  onUnsupported: () => void;
};

type WallItem = {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  follow: { progress: number };
  spring: Spring<{ progress: number }>;
  n: number | null;
  shown: boolean;
  frame: number;
  drawn: number;
  lastU: number;
  lastTurn: number;
  lastSide: number;
  lastOpacity: number;
};

type ScreenRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

type ActivePhotoOverlay = {
  photo: Photo;
  settled: boolean;
};

export default function SpiralCorridorCanvas({
  photos,
  progressRef,
  exitProgressRef,
  activeRef,
  travelRows,
  onUnsupported,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const closeFnRef = useRef<(() => void) | null>(null);
  const [activeOverlay, setActiveOverlay] = useState<ActivePhotoOverlay | null>(null);

  const handleClose = useCallback(() => {
    closeFnRef.current?.();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !photos.length) return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      onUnsupported();
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.autoClear = false;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();
    camera.near = 1;

    // Fullscreen GridToFullscreenAnimations overlay scene
    const fsScene = new THREE.Scene();
    const fsCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 10000);
    fsCamera.position.z = 50;

    const fsUniforms = {
      uProgress: { value: 0 },
      uTime: { value: 0 },
      uImage: { value: null as THREE.Texture | null },
      uImageRes: { value: new THREE.Vector2(1, 1) },
      uMeshScale: { value: new THREE.Vector2(1, 1) },
      uPlaneCenter: { value: new THREE.Vector2(0, 0) },
      uScaleToViewSize: { value: new THREE.Vector2(1, 1) },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uSeed: { value: 13.0 },
      uSyncLatestStart: { value: 0.45 },
      uShown: { value: 1 },
    };

    const beamUniforms = {
      uProgress: fsUniforms.uProgress,
      uTime: fsUniforms.uTime,
      uOrigin: { value: new THREE.Vector2(0.5, 0.5) },
    };

    const beamGeometry = new THREE.PlaneGeometry(1, 1, 1, 1);
    const beamMaterial = new THREE.ShaderMaterial({
      uniforms: beamUniforms,
      vertexShader: LASER_BEAM_VERTEX_SHADER,
      fragmentShader: LASER_BEAM_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const fsBeamMesh = new THREE.Mesh(beamGeometry, beamMaterial);
    fsBeamMesh.position.z = -1;
    fsBeamMesh.visible = false;
    fsScene.add(fsBeamMesh);

    const fsGeometry = new THREE.PlaneGeometry(1, 1, 128, 128);
    const fsMaterial = new THREE.ShaderMaterial({
      uniforms: fsUniforms,
      vertexShader: FULLSCREEN_VERTEX_SHADER,
      fragmentShader: FULLSCREEN_FRAGMENT_SHADER,
      side: THREE.DoubleSide,
    });
    const fsMesh = new THREE.Mesh(fsGeometry, fsMaterial);
    fsMesh.visible = false;
    fsScene.add(fsMesh);

    const geometry = new THREE.PlaneGeometry(1, 1, 32, 1);
    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const shared = {
      uWidth: { value: 1 },
      uHeight: { value: 1 },
      uWall: { value: 0 },
      uCurve: { value: 1e-6 },
      uLead: { value: SETTINGS.perspective },
      uRise: { value: 0 },
    };

    // 3D Exit Portal mesh placed inside the tunnel at the far end
    const portalUniforms = {
      uWidth: shared.uWidth,
      uHeight: shared.uHeight,
      uCurve: shared.uCurve,
      uLead: shared.uLead,
      uRise: shared.uRise,
      uPortalS: { value: 0 },
      uPortalExpand: { value: 1 },
      uPortalAlpha: { value: 0 },
    };
    const portalGeometry = new THREE.PlaneGeometry(1, 1, 16, 1);
    const portalMaterial = new THREE.ShaderMaterial({
      uniforms: portalUniforms,
      vertexShader: PORTAL_VERTEX_SHADER,
      fragmentShader: PORTAL_FRAGMENT_SHADER,
      transparent: true,
      depthTest: true,
      depthWrite: true,
      side: THREE.DoubleSide,
    });
    const portalMesh = new THREE.Mesh(portalGeometry, portalMaterial);
    portalMesh.frustumCulled = false;
    portalMesh.matrixAutoUpdate = false;
    portalMesh.visible = false;
    scene.add(portalMesh);

    const textures: { map: THREE.Texture; aspect: number; width: number; height: number }[] = photos.map(() => {
      const data = new Uint8Array([18, 12, 8, 255]);
      const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      return { map: tex, aspect: 4 / 3, width: 1200, height: 900 };
    });

    const loadedTextures: THREE.Texture[] = [];
    photos.forEach((photo, idx) => {
      const src = photo.src || '/assets/prophecy-crowd.jpg';
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (disposed) return;
        const map = new THREE.Texture(img);
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = maxAnisotropy;
        map.needsUpdate = true;
        loadedTextures.push(map);
        textures[idx].map.dispose();
        textures[idx].map = map;
        textures[idx].width = img.naturalWidth || 1200;
        textures[idx].height = img.naturalHeight || 900;
        textures[idx].aspect = textures[idx].width / Math.max(1, textures[idx].height);
        for (const items of walls) {
          for (const item of items) {
            if (item.mesh.userData.photoIdx === idx) {
              item.mesh.material.uniforms.uMap.value = map;
              item.mesh.material.uniforms.uImageAspect.value = textures[idx].aspect;
            }
          }
        }
        needsRender = true;
      };
      img.onerror = () => {
        if (!src.endsWith('/assets/prophecy-crowd.jpg')) {
          img.src = '/assets/prophecy-crowd.jpg';
        }
      };
      img.src = src;
    });

    const movingSprings = new Set<Spring<Record<string, number>>>();
    const count = photos.length;
    const halfCount = Math.max(1, Math.ceil(count / 2));
    const size = Math.ceil(22 / halfCount) * halfCount;

    const walls: WallItem[][] = [0, 1].map((side) =>
      Array.from({ length: size }, (_, n) => {
        const photoIdx = (2 * n + side) % count;
        const texEntry = textures[photoIdx];
        const material = new THREE.ShaderMaterial({
          vertexShader: VERTEX_SHADER,
          fragmentShader: FRAGMENT_SHADER,
          side: THREE.DoubleSide,
          uniforms: {
            ...shared,
            uS: { value: 0 },
            uTurn: { value: 0 },
            uSide: { value: side ? 1 : -1 },
            uMap: { value: texEntry.map },
            uImageAspect: { value: texEntry.aspect },
            uPlaneAspect: { value: SETTINGS.ratio },
            uShown: { value: 1 },
          },
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.frustumCulled = false;
        mesh.matrixAutoUpdate = false;
        mesh.visible = false;
        mesh.userData.photoIdx = photoIdx;
        scene.add(mesh);

        const follow = { progress: 0 };
        const spring = createSpring(follow, movingSprings, { lag: 0.001, restDelta: 0.0001 });
        return {
          mesh,
          follow,
          spring,
          n: null,
          shown: false,
          frame: -1,
          drawn: -1,
          lastU: 0,
          lastTurn: 0,
          lastSide: side ? 1 : -1,
          lastOpacity: 1,
        };
      }),
    );

    const viewState = { progress: progressRef.current * travelRows };
    const glide = createSpring(viewState, movingSprings, { lag: SETTINGS.smooth, restDelta: 0.0001 });

    const pointer = { x: 0, y: 0 };
    const followPointer = createSpring(pointer, movingSprings, { lag: 1, restDelta: 0.0001 });

    let vw = 1;
    let vh = 1;
    let frameCount = 0;
    let lastProgress: number | undefined;
    let back = 0;
    let backTarget = 0;
    let lastTime = performance.now() / 1000;
    let lastStateKey = '';
    let needsRender = true;
    let curStep = 1;
    let curWidth = 1;
    let curHeight = 1;

    // Fullscreen transition state
    let isFullscreen = false;
    let isAnimatingFs = false;
    let activeTween: gsap.core.Tween | null = null;
    let hoveredCursor = false;

    const getFsViewSize = () => {
      const fovRad = (fsCamera.fov * Math.PI) / 180;
      const height = Math.abs(fsCamera.position.z * Math.tan(fovRad / 2) * 2);
      return { width: height * fsCamera.aspect, height };
    };

    const resize = () => {
      const parent = canvas.parentElement;
      vw = parent?.clientWidth || window.innerWidth;
      vh = parent?.clientHeight || window.innerHeight;
      renderer.setSize(vw, vh, false);
      fsCamera.aspect = vw / Math.max(1, vh);
      fsCamera.updateProjectionMatrix();
      const fsView = getFsViewSize();
      fsBeamMesh.scale.set(fsView.width * 1.05, fsView.height * 1.05, 1);
      lastStateKey = '';
      needsRender = true;
    };
    resize();

    const aimCamera = (perspective: number, originX: number, originY: number, far: number, turn: number) => {
      const cx = (originX / 100 - 0.5) * vw;
      const cy = -(originY / 100 - 0.5) * vh;
      camera.position.set(cx, cy, perspective);
      camera.rotation.set(0, turn, 0);
      camera.updateMatrixWorld();
      const scale = camera.near / perspective;
      camera.far = far;
      camera.projectionMatrix.makePerspective(
        (-vw / 2 - cx) * scale,
        (vw / 2 - cx) * scale,
        (vh / 2 - cy) * scale,
        (-vh / 2 - cy) * scale,
        camera.near,
        camera.far,
      );
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    };

    // Project a curved tunnel picture's sample points to screen coordinates (matching the vertex shader)
    const projectPictureScreenRect = (item: WallItem): ScreenRect | null => {
      if (!item.shown || item.lastOpacity <= 0.08) return null;
      const uS = item.lastU * curStep;
      const uTurn = item.lastTurn;
      const uSide = item.lastSide;
      const uWall = shared.uWall.value;
      const uCurve = shared.uCurve.value;
      const uLead = shared.uLead.value;
      const uRise = shared.uRise.value;

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      let anyInFront = false;

      const pt = new THREE.Vector3();
      const xs = [-0.5, 0, 0.5];
      const ys = [-0.5, 0.5];

      for (const px of xs) {
        const across = px * curWidth;
        const along = uLead + uS + across * Math.sin(uTurn);
        const outDist = uSide * uWall + across * Math.cos(uTurn);
        const ring = uSide * uWall * uCurve + 1.0;
        const pathAlong = along / ring;
        const angle = pathAlong * uCurve;

        let bendX: number;
        let bendZ: number;
        if (Math.abs(angle) < 1e-4) {
          const a2 = angle * angle;
          bendX = -0.5 * pathAlong * angle * (1.0 - a2 / 12.0);
          bendZ = pathAlong * (1.0 - a2 / 6.0);
        } else {
          const halfSin = Math.sin(angle * 0.5);
          bendX = (halfSin * halfSin * -2.0) / uCurve;
          bendZ = Math.sin(angle) / uCurve;
        }

        const wx = bendX + outDist * Math.cos(angle);
        const wz = uLead - bendZ - outDist * Math.sin(angle);

        for (const py of ys) {
          const wy = (pathAlong - uLead) * uRise + py * curHeight;
          pt.set(wx, wy, wz);
          pt.project(camera);
          if (pt.z < 1.0) anyInFront = true;
          const sx = (pt.x * 0.5 + 0.5) * vw;
          const sy = (-pt.y * 0.5 + 0.5) * vh;
          if (sx < minX) minX = sx;
          if (sx > maxX) maxX = sx;
          if (sy < minY) minY = sy;
          if (sy > maxY) maxY = sy;
        }
      }

      if (!anyInFront) return null;
      const width = maxX - minX;
      const height = maxY - minY;
      if (width < 12 || height < 12) return null;
      if (maxX < 0 || minX > vw || maxY < 0 || minY > vh) return null;
      return { left: minX, top: minY, width, height };
    };

    const pickPictureAt = (clientX: number, clientY: number) => {
      const canvasRect = canvas.getBoundingClientRect();
      const x = clientX - canvasRect.left;
      const y = clientY - canvasRect.top;

      let best: { item: WallItem; rect: ScreenRect; u: number } | null = null;
      for (const items of walls) {
        for (const item of items) {
          const rect = projectPictureScreenRect(item);
          if (!rect) continue;
          if (x >= rect.left && x <= rect.left + rect.width && y >= rect.top && y <= rect.top + rect.height) {
            if (!best || item.lastU < best.u) {
              best = { item, rect, u: item.lastU };
            }
          }
        }
      }
      return best ? { ...best, localX: x, localY: y } : null;
    };

    const closeFullscreen = () => {
      if (!isFullscreen || isAnimatingFs) return;
      isAnimatingFs = true;
      setActiveOverlay((prev) => (prev ? { ...prev, settled: false } : null));
      activeTween?.kill();
      activeTween = gsap.to(fsUniforms.uProgress, {
        value: 0,
        duration: 0.75,
        ease: 'power3.inOut',
        onUpdate: () => {
          needsRender = true;
        },
        onComplete: () => {
          isAnimatingFs = false;
          isFullscreen = false;
          fsMesh.visible = false;
          fsBeamMesh.visible = false;
          setActiveOverlay(null);
          getLenis()?.start();
          needsRender = true;
        },
      });
    };
    closeFnRef.current = closeFullscreen;

    const openFullscreen = (hit: NonNullable<ReturnType<typeof pickPictureAt>>) => {
      if (isFullscreen || isAnimatingFs) return;
      isAnimatingFs = true;

      const photoIdx = hit.item.mesh.userData.photoIdx as number;
      const texEntry = textures[photoIdx];
      const rect = hit.rect;

      fsUniforms.uImage.value = texEntry.map;
      fsUniforms.uImageRes.value.set(texEntry.width, texEntry.height);
      fsUniforms.uShown.value = hit.item.lastOpacity;
      fsUniforms.uMouse.value.set(
        Math.max(0, Math.min(1, (hit.localX - rect.left) / Math.max(1, rect.width))),
        Math.max(0, Math.min(1, 1 - (hit.localY - rect.top) / Math.max(1, rect.height))),
      );
      beamUniforms.uOrigin.value.set(
        Math.max(0, Math.min(1, hit.localX / Math.max(1, vw))),
        Math.max(0, Math.min(1, 1 - hit.localY / Math.max(1, vh))),
      );

      const viewSize = getFsViewSize();
      const widthViewUnit = (rect.width * viewSize.width) / vw;
      const heightViewUnit = (rect.height * viewSize.height) / vh;
      const xViewUnit = (rect.left * viewSize.width) / vw - viewSize.width / 2;
      const yViewUnit = (rect.top * viewSize.height) / vh - viewSize.height / 2;

      fsMesh.scale.set(widthViewUnit, heightViewUnit, 1);
      const cx = xViewUnit + widthViewUnit / 2;
      const cy = -yViewUnit - heightViewUnit / 2;
      fsMesh.position.set(cx, cy, 0);

      fsUniforms.uPlaneCenter.value.set(cx / widthViewUnit, cy / heightViewUnit);
      fsUniforms.uMeshScale.value.set(widthViewUnit, heightViewUnit);
      fsUniforms.uScaleToViewSize.value.set(
        viewSize.width / widthViewUnit - 1,
        viewSize.height / heightViewUnit - 1,
      );
      fsUniforms.uProgress.value = 0;
      fsMesh.visible = true;
      fsBeamMesh.visible = true;

      getLenis()?.stop();
      setActiveOverlay({ photo: photos[photoIdx], settled: false });

      activeTween?.kill();
      activeTween = gsap.to(fsUniforms.uProgress, {
        value: 1,
        duration: 0.9,
        ease: 'power3.inOut',
        onUpdate: () => {
          needsRender = true;
        },
        onComplete: () => {
          isAnimatingFs = false;
          isFullscreen = true;
          setActiveOverlay({ photo: photos[photoIdx], settled: true });
          needsRender = true;
        },
      });
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!isFullscreen && !isAnimatingFs) {
        followPointer.to({
          x: (event.clientX / window.innerWidth) * 2 - 1,
          y: (event.clientY / window.innerHeight) * 2 - 1,
        });
        if (activeRef.current) {
          const hit = pickPictureAt(event.clientX, event.clientY);
          const nextHover = Boolean(hit);
          if (nextHover !== hoveredCursor) {
            hoveredCursor = nextHover;
            canvas.style.cursor = nextHover ? 'pointer' : '';
          }
        }
      }
    };

    const onClick = (event: MouseEvent) => {
      if (isAnimatingFs) return;
      if (isFullscreen) {
        closeFullscreen();
        return;
      }
      const hit = pickPictureAt(event.clientX, event.clientY);
      if (hit) openFullscreen(hit);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isFullscreen) {
        closeFullscreen();
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    canvas.addEventListener('click', onClick);
    window.addEventListener('resize', resize);

    const tick = (_time: number, deltaTime: number) => {
      if (disposed || (!activeRef.current && !isFullscreen && !isAnimatingFs)) return;

      const dt = Math.min(deltaTime / 1000, 0.1);
      const targetProgress = progressRef.current * travelRows;
      glide.to({ progress: targetProgress });

      for (const spring of [...movingSprings]) {
        spring.step(dt);
      }

      const progress = viewState.progress;
      const speed = Math.max(-1, Math.min(1, glide.getVelocity('progress') / 8));
      const nowTime = performance.now() / 1000;
      const elapsed = nowTime - lastTime;
      lastTime = nowTime;

      const trailing = walls.some((items) =>
        items.some((item) => item.frame === frameCount && item.spring.isActive()),
      );

      if (lastProgress !== undefined && progress !== lastProgress) {
        const target = progress > lastProgress ? 0 : 1;
        if (target !== backTarget && !trailing) back = target;
        backTarget = target;
      }
      lastProgress = progress;
      back += (backTarget - back) * (1 - Math.exp(-elapsed / 0.3));
      if (Math.abs(backTarget - back) < 0.001) back = backTarget;

      const exitP = exitProgressRef.current;

      const stateKey = [
        progress.toFixed(5),
        exitP.toFixed(5),
        trailing ? nowTime.toFixed(3) : '0',
        back.toFixed(4),
        pointer.x.toFixed(5),
        pointer.y.toFixed(5),
        speed.toFixed(4),
        fsUniforms.uProgress.value.toFixed(5),
        vw,
        vh,
      ].join('|');

      if (!needsRender && !fsMesh.visible && stateKey === lastStateKey) return;
      lastStateKey = stateKey;
      needsRender = false;
      frameCount++;
      if (fsMesh.visible) {
        fsUniforms.uTime.value = nowTime;
      }

      const S = SETTINGS;
      const height = (S.height / 100) * vh;
      const width = height * S.ratio;
      const step = width * (1 + S.gap / 100);
      curStep = step;
      curWidth = width;
      curHeight = height;

      const perspective = S.perspective;
      const reach = (width / 2) * Math.sin(S.angle * DEG);
      const near = (perspective + reach) / step;
      const far = Math.max(1, Math.min(S.depth, size - near - 2));

      shared.uWidth.value = width;
      shared.uHeight.value = height;
      shared.uWall.value = ((S.width / 100) * vw) / 2;

      const bend = Math.max(-0.6, Math.min(0.6, -pointer.x * S.steer));
      const rawCurve = (bend * 2 * Math.PI) / ((near + far) * step);
      shared.uCurve.value = Math.abs(rawCurve) < 1e-6 ? (rawCurve < 0 ? -1e-6 : 1e-6) : rawCurve;
      shared.uLead.value = perspective;

      const climb = S.climb - pointer.y * S.lift + S.speedClimb * speed;
      shared.uRise.value = ((climb / 100) * height) / (far * step);

      const turn = (rawCurve * (perspective + far * step * 0.35)) / 2;
      aimCamera(
        perspective,
        S.originX + pointer.x * S.follow,
        S.originY + pointer.y * S.follow,
        perspective + (far + 1) * step + 1000,
        turn,
      );

      const trail = S.trail / 1000;

      for (let side = 0; side < 2; side++) {
        const items = walls[side];
        const shift = side * S.offset;
        const picTurn = (side ? -1 : 1) * S.angle * DEG;
        const first = Math.ceil(progress - shift - near);
        const last = Math.floor(progress - shift + far);
        let ahead = -Infinity;

        for (let n = first; n <= last; n++) {
          const item = items[mod(n, size)];
          const now = n + shift - progress;
          const depth = (1 - back) * Math.max(0, now) + back * Math.max(0, far - now);

          if (item.n !== n || item.frame !== frameCount - 1) {
            item.n = n;
            const before = items[mod(n - 1, size)];
            const after = items[mod(n + 1, size)];
            const from =
              before.n === n - 1 && before.frame === frameCount
                ? before.follow.progress
                : after.n === n + 1
                  ? after.follow.progress
                  : progress;
            item.spring.jump({ progress: from });
          }

          item.spring.to({ progress }, { lag: Math.max(0.001, trail * depth) });
          item.frame = frameCount;

          const u = Math.max(n + shift - item.follow.progress, ahead + 1 / (1 + S.gap / 100));
          ahead = u;
          if (u < -near) continue;

          item.drawn = frameCount;
          const opacity = 1 - smooth(far * 0.35, far, u);
          const uObj = item.mesh.material.uniforms;
          uObj.uS.value = u * step;
          uObj.uTurn.value = picTurn;
          uObj.uPlaneAspect.value = width / Math.max(1, height);
          uObj.uShown.value = opacity;
          item.lastU = u;
          item.lastTurn = picTurn;
          item.lastOpacity = opacity;
          item.mesh.visible = true;
          item.shown = true;
        }

        for (const item of items) {
          if (item.shown && item.drawn !== frameCount) {
            item.shown = false;
            item.mesh.visible = false;
          }
        }
      }

      // Update 3D exit portal at the end of the tunnel
      if (exitP > 0.001) {
        const portalEased = exitP * exitP * (3 - 2 * exitP);
        const startU = far * 0.65;
        const endU = -(perspective * 0.8) / step;
        const uPortal = startU + (endU - startU) * Math.min(1, exitP / 0.78);
        portalUniforms.uWidth.value = shared.uWall.value * 2;
        portalUniforms.uHeight.value = height * 1.15;
        portalUniforms.uPortalS.value = uPortal * step;
        const expandPhase = Math.max(0, Math.min(1, (exitP - 0.5) / 0.3));
        portalUniforms.uPortalExpand.value = 1 + expandPhase * expandPhase * 2.2;
        portalUniforms.uPortalAlpha.value = Math.min(1, portalEased / 0.18);
        portalMesh.visible = true;
      } else {
        portalMesh.visible = false;
      }

      renderer.clear();
      renderer.render(scene, camera);
      if (fsMesh.visible) {
        renderer.clearDepth();
        renderer.render(fsScene, fsCamera);
      }
    };

    gsap.ticker.add(tick);

    return () => {
      disposed = true;
      activeTween?.kill();
      getLenis()?.start();
      gsap.ticker.remove(tick);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('keydown', onKeyDown);
      canvas.removeEventListener('click', onClick);
      window.removeEventListener('resize', resize);
      movingSprings.clear();
      geometry.dispose();
      portalGeometry.dispose();
      portalMaterial.dispose();
      beamGeometry.dispose();
      beamMaterial.dispose();
      fsGeometry.dispose();
      fsMaterial.dispose();
      for (const items of walls) {
        for (const item of items) {
          item.mesh.material.dispose();
        }
      }
      for (const t of textures) t.map.dispose();
      for (const t of loadedTextures) t.dispose();
      renderer.dispose();
    };
  }, [photos, progressRef, exitProgressRef, activeRef, travelRows, onUnsupported]);

  return (
    <>
      <canvas ref={canvasRef} className="ramp-canvas" aria-hidden="true" />
      {activeOverlay && (
        <div
          className={`ramp-fullscreen-ui${activeOverlay.settled ? ' is-settled' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label={activeOverlay.photo.caption}
          onClick={handleClose}
        >
          <button
            type="button"
            className="ramp-fullscreen-close"
            onClick={(e) => {
              e.stopPropagation();
              handleClose();
            }}
            aria-label="Close fullscreen photo"
          >
            Close · Esc
          </button>
          <div className="ramp-fullscreen-meta">
            <strong>{activeOverlay.photo.caption}</strong>
            <span>{activeOverlay.photo.detail}</span>
          </div>
        </div>
      )}
    </>
  );
}
